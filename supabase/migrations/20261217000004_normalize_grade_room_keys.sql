BEGIN;

CREATE OR REPLACE FUNCTION public.normalize_thai_room_key(value TEXT)
RETURNS TEXT
LANGUAGE SQL
IMMUTABLE
STRICT
AS $$
    WITH clean AS (
        SELECT regexp_replace(trim(value), '^(ห้องเรียน|ห้อง|room|class)\s*', '', 'i') AS room_raw
    )
    SELECT CASE
        WHEN room_raw = '' THEN ''
        ELSE lower(
            regexp_replace(
                regexp_replace(
                    regexp_replace(
                        regexp_replace(
                            regexp_replace(room_raw,
                                '(มัธยมศึกษาปีที่|มัธยมปีที่|มัธยมศึกษา)\s*([0-9]+)', 'ม.\2', 'gi'
                            ),
                            '(ประถมศึกษาปีที่|ประถมปีที่|ประถมศึกษา)\s*([0-9]+)', 'ป.\2', 'gi'
                        ),
                        '(อนุบาลปีที่|อนุบาล)\s*([0-9]+)', 'อ.\2', 'gi'
                    ),
                    '([อปม])\s*([0-9]+)', '\1.\2', 'gi'
                ),
                '\s*/\s*', '/', 'g'
            )
        )
    END
    FROM clean
$$;

CREATE OR REPLACE FUNCTION public.normalize_thai_grade_key(value TEXT)
RETURNS TEXT
LANGUAGE SQL
IMMUTABLE
STRICT
AS $$
    WITH extracted AS (
        SELECT COALESCE(substring(value FROM '[0-9]+'), '') AS grade_number
    )
    SELECT CASE
        WHEN trim(value) = '' THEN ''
        WHEN lower(value) ~ '(อนุบาล|k\.?[0-9])' AND extracted.grade_number <> ''
            THEN 'อนุบาล ' || extracted.grade_number || ' (K.' || extracted.grade_number || ')'
        WHEN lower(value) ~ '(ประถม|p\.?[0-9])' AND extracted.grade_number <> ''
            THEN 'ประถมศึกษาปีที่ ' || extracted.grade_number || ' (P.' || extracted.grade_number || ')'
        WHEN lower(value) ~ '(มัธยม|m\.?[0-9])' AND extracted.grade_number <> ''
            THEN 'มัธยมศึกษาปีที่ ' || extracted.grade_number || ' (M.' || extracted.grade_number || ')'
        ELSE trim(value)
    END
    FROM extracted
$$;

UPDATE public.students
SET room = public.normalize_thai_room_key(room)
WHERE room IS NOT NULL
  AND public.normalize_thai_room_key(room) <> room;

UPDATE public.students
SET grade_level = public.normalize_thai_grade_key(grade_level)
WHERE grade_level IS NOT NULL
  AND public.normalize_thai_grade_key(grade_level) <> grade_level;

UPDATE public.teachers
SET homeroom_classes = COALESCE(
    (
        SELECT jsonb_agg(DISTINCT normalized_room)
        FROM jsonb_array_elements_text(
            CASE
                WHEN jsonb_typeof(homeroom_classes) = 'array' THEN homeroom_classes
                ELSE '[]'::jsonb
            END
        ) AS room_value(normalized_raw),
        LATERAL (
            SELECT public.normalize_thai_room_key(normalized_raw) AS normalized_room
        ) AS normalized
        WHERE normalized_room <> ''
    ),
    '[]'::jsonb
)
WHERE homeroom_classes IS NOT NULL;

NOTIFY pgrst, 'reload schema';

COMMIT;
