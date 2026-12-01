CREATE TABLE IF NOT EXISTS public.life_city_action_receipts (
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    action_id TEXT NOT NULL,
    action_type TEXT NOT NULL,
    expected_revision BIGINT NOT NULL,
    result JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (school_id, user_id, action_id)
);

CREATE INDEX IF NOT EXISTS life_city_action_receipts_school_user_idx
    ON public.life_city_action_receipts (school_id, user_id, created_at DESC);

ALTER TABLE public.life_city_action_receipts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own Life City action receipts" ON public.life_city_action_receipts;
CREATE POLICY "Users manage own Life City action receipts"
    ON public.life_city_action_receipts
    FOR ALL
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

GRANT SELECT, INSERT ON public.life_city_action_receipts TO authenticated;

CREATE OR REPLACE FUNCTION public.apply_life_city_economy_action(
    p_school_id TEXT,
    p_action_id TEXT,
    p_action_type TEXT,
    p_payload JSONB DEFAULT '{}'::jsonb,
    p_expected_revision BIGINT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_city_record public.school_campus_records%ROWTYPE;
    v_farm_record public.school_campus_records%ROWTYPE;
    v_receipt public.life_city_action_receipts%ROWTYPE;
    v_city JSONB;
    v_farm JSONB;
    v_revision BIGINT;
    v_coins BIGINT;
    v_bank BIGINT;
    v_amount BIGINT;
    v_old_coins BIGINT;
    v_home TEXT;
    v_vehicle TEXT;
    v_item TEXT;
    v_qty BIGINT;
    v_price BIGINT;
    v_total BIGINT;
    v_loans JSONB;
    v_loan_id TEXT;
    v_remaining BIGINT;
    v_updated JSONB;
    v_result JSONB;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'authentication required';
    END IF;
    IF NULLIF(BTRIM(p_action_id), '') IS NULL THEN
        RAISE EXCEPTION 'action_id required';
    END IF;
    IF NOT public.has_school_role(p_school_id, ARRAY['super_admin','admin','teacher','student','parent']) THEN
        RAISE EXCEPTION 'not a member of this school';
    END IF;

    SELECT * INTO v_receipt
    FROM public.life_city_action_receipts
    WHERE school_id = p_school_id
      AND user_id = v_user_id
      AND action_id = p_action_id
    LIMIT 1;
    IF FOUND THEN
        RETURN v_receipt.result;
    END IF;

    SELECT * INTO v_city_record
    FROM public.school_campus_records
    WHERE school_id = p_school_id
      AND record_kind = 'life_city'
      AND record_id = v_user_id::TEXT
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Life City state not found';
    END IF;

    SELECT * INTO v_farm_record
    FROM public.school_campus_records
    WHERE school_id = p_school_id
      AND record_kind = 'school_farm'
      AND record_id = v_user_id::TEXT
    FOR UPDATE;

    v_city := v_city_record.payload;
    v_farm := COALESCE(v_farm_record.payload, '{}'::jsonb);
    v_revision := GREATEST(COALESCE((v_city->>'revision')::BIGINT, 1), 1);
    IF p_expected_revision IS NOT NULL AND p_expected_revision <> v_revision THEN
        RAISE EXCEPTION 'revision conflict: expected %, current %', p_expected_revision, v_revision;
    END IF;

    v_coins := GREATEST(COALESCE((v_farm->>'coins')::BIGINT, 0), 0);
    v_old_coins := v_coins;
    v_bank := GREATEST(COALESCE((v_city->>'bankSavings')::BIGINT, 0), 0);

    IF p_action_type = 'bank_deposit' THEN
        v_amount := GREATEST(COALESCE((p_payload->>'amount')::BIGINT, 0), 0);
        IF v_amount <= 0 OR v_coins < v_amount THEN
            RAISE EXCEPTION 'insufficient coins';
        END IF;
        v_coins := v_coins - v_amount;
        v_bank := v_bank + v_amount;
        v_city := jsonb_set(v_city, '{bankSavings}', to_jsonb(v_bank), true);
    ELSIF p_action_type = 'bank_withdraw' THEN
        v_amount := GREATEST(COALESCE((p_payload->>'amount')::BIGINT, 0), 0);
        IF v_amount <= 0 OR v_bank < v_amount THEN
            RAISE EXCEPTION 'insufficient bank savings';
        END IF;
        v_bank := v_bank - v_amount;
        v_coins := v_coins + v_amount;
        v_city := jsonb_set(v_city, '{bankSavings}', to_jsonb(v_bank), true);
    ELSIF p_action_type = 'buy_home' THEN
        v_home := p_payload->>'homeId';
        v_price := CASE v_home
            WHEN 'dorm' THEN 0
            WHEN 'condo' THEN 480
            WHEN 'garden_villa' THEN 1250
            WHEN 'penthouse' THEN 3200
            ELSE -1
        END;
        IF v_price < 0 THEN RAISE EXCEPTION 'invalid home'; END IF;
        IF v_coins < v_price THEN RAISE EXCEPTION 'insufficient coins'; END IF;
        IF COALESCE(v_city->>'homeId', '') = v_home THEN RAISE EXCEPTION 'already living in this home'; END IF;
        v_coins := v_coins - v_price;
        v_city := jsonb_set(v_city, '{homeId}', to_jsonb(v_home), true);
    ELSIF p_action_type = 'buy_vehicle' THEN
        v_vehicle := p_payload->>'vehicleId';
        v_price := CASE v_vehicle
            WHEN 'walk' THEN 0
            WHEN 'ebike' THEN 260
            WHEN 'ev_scooter' THEN 680
            WHEN 'ev_sports' THEN 1450
            ELSE -1
        END;
        IF v_price < 0 THEN RAISE EXCEPTION 'invalid vehicle'; END IF;
        IF v_coins < v_price THEN RAISE EXCEPTION 'insufficient coins'; END IF;
        IF COALESCE(v_city->>'vehicleId', '') = v_vehicle THEN RAISE EXCEPTION 'already using this vehicle'; END IF;
        v_coins := v_coins - v_price;
        v_city := jsonb_set(v_city, '{vehicleId}', to_jsonb(v_vehicle), true);
    ELSIF p_action_type = 'buy_shop_item' THEN
        v_item := p_payload->>'itemId';
        v_qty := GREATEST(COALESCE((p_payload->>'qty')::BIGINT, 0), 0);
        v_price := CASE v_item
            WHEN 'herbal_coffee' THEN 24
            WHEN 'bento_meal' THEN 38
            WHEN 'pain_relief_pack' THEN 70
            WHEN 'vitamins' THEN 95
            WHEN 'luxury_watch' THEN 320
            WHEN 'flower_bouquet' THEN 55
            ELSE -1
        END;
        IF v_qty <= 0 OR v_qty > 20 OR v_price < 0 THEN RAISE EXCEPTION 'invalid shop item or quantity'; END IF;
        v_total := v_price * v_qty;
        IF v_coins < v_total THEN RAISE EXCEPTION 'insufficient coins'; END IF;
        v_coins := v_coins - v_total;
        v_city := jsonb_set(
            v_city,
            ARRAY['bag', v_item],
            to_jsonb(GREATEST(COALESCE((v_city->'bag'->>v_item)::BIGINT, 0), 0) + v_qty),
            true
        );
    ELSIF p_action_type = 'take_loan' THEN
        v_loans := COALESCE(v_city->'loans', '[]'::jsonb);
        IF jsonb_array_length(v_loans) >= 2 THEN RAISE EXCEPTION 'loan limit reached'; END IF;
        v_amount := CASE p_payload->>'tierId'
            WHEN 'micro' THEN 400
            WHEN 'business' THEN 1500
            WHEN 'enterprise' THEN 5000
            ELSE 0
        END;
        IF v_amount <= 0 THEN RAISE EXCEPTION 'invalid loan tier'; END IF;
        v_loans := v_loans || jsonb_build_object(
            'id', p_action_id,
            'tierId', p_payload->>'tierId',
            'titleTh', CASE p_payload->>'tierId'
                WHEN 'micro' THEN 'ไมโครลิสซิ่งคนรุ่นใหม่'
                WHEN 'business' THEN 'สินเชื่อขยายร้านชุมชน'
                ELSE 'สินเชื่อธุรกิจสีเขียว'
            END,
            'principal', v_amount,
            'remainingDue', v_amount,
            'interestRatePct', 3,
            'daysLeft', 30,
            'overdueDays', 0,
            'createdDay', GREATEST(COALESCE((v_city->>'day')::BIGINT, 1), 1)
        );
        v_city := jsonb_set(v_city, '{loans}', v_loans, true);
        v_coins := v_coins + v_amount;
    ELSIF p_action_type = 'repay_loan' THEN
        v_loan_id := p_payload->>'loanId';
        v_amount := GREATEST(COALESCE((p_payload->>'amount')::BIGINT, 0), 0);
        v_loans := COALESCE(v_city->'loans', '[]'::jsonb);
        v_remaining := 0;
        SELECT GREATEST(COALESCE((element->>'remainingDue')::BIGINT, 0), 0)
        INTO v_remaining
        FROM jsonb_array_elements(v_loans) element
        WHERE element->>'id' = v_loan_id
        LIMIT 1;
        IF v_remaining <= 0 THEN RAISE EXCEPTION 'loan not found'; END IF;
        v_amount := LEAST(v_amount, v_remaining);
        IF v_amount <= 0 OR v_coins < v_amount THEN RAISE EXCEPTION 'insufficient coins'; END IF;
        v_coins := v_coins - v_amount;
        IF v_amount >= v_remaining THEN
            v_loans := (
                SELECT COALESCE(jsonb_agg(element), '[]'::jsonb)
                FROM jsonb_array_elements(v_loans) element
                WHERE element->>'id' <> v_loan_id
            );
        ELSE
            v_loans := (
                SELECT COALESCE(jsonb_agg(
                    CASE WHEN element->>'id' = v_loan_id
                        THEN jsonb_set(element, '{remainingDue}', to_jsonb(v_remaining - v_amount), true)
                        ELSE element
                    END
                ), '[]'::jsonb)
                FROM jsonb_array_elements(v_loans) element
            );
        END IF;
        v_city := jsonb_set(v_city, '{loans}', v_loans, true);
    ELSE
        RAISE EXCEPTION 'unsupported Life City economy action: %', p_action_type;
    END IF;

    v_revision := v_revision + 1;
    v_city := jsonb_set(v_city, '{revision}', to_jsonb(v_revision), true);
    v_city := jsonb_set(v_city, '{updatedAt}', to_jsonb(NOW()::TEXT), true);
    v_farm := jsonb_set(v_farm, '{coins}', to_jsonb(v_coins), true);
    v_farm := jsonb_set(v_farm, '{updatedAt}', to_jsonb(NOW()::TEXT), true);

    UPDATE public.school_campus_records
    SET payload = v_city, updated_at = NOW()
    WHERE school_id = v_city_record.school_id
      AND record_kind = 'life_city'
      AND record_id = v_user_id::TEXT;

    UPDATE public.school_campus_records
    SET payload = v_farm, updated_at = NOW()
    WHERE school_id = v_farm_record.school_id
      AND record_kind = 'school_farm'
      AND record_id = v_user_id::TEXT;
    IF NOT FOUND AND v_farm_record.record_id IS NULL THEN
        INSERT INTO public.school_campus_records (
            school_id, record_kind, record_id, student_id, owner_user_id, payload, updated_at
        ) VALUES (
            p_school_id, 'school_farm', v_user_id::TEXT, v_city_record.student_id,
            v_user_id, v_farm, NOW()
        );
    END IF;

    v_result := jsonb_build_object(
        'ok', true,
        'actionId', p_action_id,
        'actionType', p_action_type,
        'coinDelta', v_coins - v_old_coins,
        'cityState', v_city,
        'farmState', v_farm,
        'revision', v_revision
    );

    INSERT INTO public.life_city_action_receipts (
        school_id, user_id, action_id, action_type, expected_revision, result
    ) VALUES (
        p_school_id, v_user_id, p_action_id, p_action_type,
        COALESCE(p_expected_revision, v_revision - 1), v_result
    )
    ON CONFLICT (school_id, user_id, action_id) DO NOTHING;

    RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.apply_life_city_economy_action(TEXT, TEXT, TEXT, JSONB, BIGINT) TO authenticated;

NOTIFY pgrst, 'reload schema';
