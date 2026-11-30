import React, { useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Check,
  ChevronRight,
  Code2,
  Coins,
  HeartHandshake,
  HeartPulse,
  Landmark,
  MapPin,
  Palette,
  Shield,
  Sparkles,
  Sprout,
  Store,
  Utensils,
  Zap,
} from 'lucide-react';
import type { AppLanguage, AuthUser, Student } from '../../types';
import { emitAppToast } from '../common/ToastProvider';
import { CAMPUS_DATA_UPDATED_EVENT, hydrateCampusDataFromSupabase } from '../../lib/campusDataStore';
import { applyCityAccountAction, readCityAccountBundle } from '../../lib/cityAccountSync';
import {
  CAREER_QUEST_UPDATED_EVENT,
  getCareerGameAlignmentForUser,
} from '../../lib/careerGameBridge';
import {
  applyForCityJob,
  CAREER_DEF_MAP,
  CITY_DAILY_QUESTS,
  claimAiCareerDailyBonus,
  claimCityQuestReward,
  getCityDailyQuestProgress,
  getMaxEnergyForState,
  getWorkEnergyCost,
  LIFE_CITY_CAREERS,
  workCareerShift,
  type CityActionResult,
  type CityDistrictId,
  type LifeCityCareerDef,
  type LifeCityCareerId,
} from '../../lib/lifeCityEngine';
import { playPowerupChimeSound } from '../../lib/labSoundEffects';

interface CityJobBoardAndQuestsWidgetProps {
  schoolId: string;
  currentUser: AuthUser | null;
  students?: Student[];
  lang: AppLanguage;
  compact?: boolean;
  onEarnRewards?: (userId: string, exp: number, gems: number, isWin: boolean) => void;
  onOpenCityDistrict: (district: CityDistrictId) => void;
}

const CareerIcon: React.FC<{ careerId: LifeCityCareerId; className?: string }> = ({
  careerId,
  className = 'w-4 h-4',
}) => {
  switch (careerId) {
    case 'police_officer':
      return <Shield className={className} />;
    case 'doctor_medic':
      return <HeartPulse className={className} />;
    case 'banker_finance':
      return <Landmark className={className} />;
    case 'software_dev':
      return <Code2 className={className} />;
    case 'business_ceo':
      return <Building2 className={className} />;
    case 'smart_farmer':
      return <Sprout className={className} />;
    case 'fishery_captain':
      return <Anchor className={className} />;
    case 'chef_cafe':
      return <Utensils className={className} />;
    case 'artisan_craft':
      return <Palette className={className} />;
    case 'civic_creator':
      return <HeartHandshake className={className} />;
  }
};

const QuestLocationIcon: React.FC<{
  district: Exclude<CityDistrictId, 'overview'>;
  className?: string;
}> = ({ district, className = 'w-4 h-4' }) => {
  switch (district) {
    case 'library':
      return <BookOpen className={className} />;
    case 'hospital':
      return <HeartPulse className={className} />;
    case 'job_board':
    case 'city_hall':
      return <Briefcase className={className} />;
    case 'bank':
      return <Landmark className={className} />;
    case 'police':
      return <Shield className={className} />;
    case 'temple':
      return <Sparkles className={className} />;
    case 'market':
      return <Store className={className} />;
    case 'gardens':
      return <Sprout className={className} />;
    default:
      return <MapPin className={className} />;
  }
};

const getCareerEligibilityIssue = (
  career: LifeCityCareerDef,
  wantedLevel: number,
  creditScore: number,
  jailDaysRemaining: number,
  lang: AppLanguage
): string | null => {
  if (jailDaysRemaining > 0) {
    return lang === 'th' ? `ถูกคุมขัง ${jailDaysRemaining} วัน` : `In jail (${jailDaysRemaining}d)`;
  }
  if (career.requiresCleanRecord && wantedLevel > 0) {
    return lang === 'th' ? 'ต้องไม่มีหมายจับ' : 'Clean record required';
  }
  if (career.minCreditScore && creditScore < career.minCreditScore) {
    return lang === 'th'
      ? `เครดิต ${creditScore}/${career.minCreditScore}`
      : `Credit ${creditScore}/${career.minCreditScore}`;
  }
  return null;
};

export const CityJobBoardAndQuestsWidget: React.FC<CityJobBoardAndQuestsWidgetProps> = ({
  schoolId,
  currentUser,
  students = [],
  lang,
  compact = false,
  onEarnRewards,
  onOpenCityDistrict,
}) => {
  const userId = currentUser?.id || 'guest-farmer';
  const [bundle, setBundle] = useState(() =>
    readCityAccountBundle(schoolId, userId, currentUser, students)
  );
  const [activeTab, setActiveTab] = useState<'quests' | 'jobs'>('quests');
  const [sectorFilter, setSectorFilter] = useState<'all' | LifeCityCareerDef['jobSector']>('all');
  const [careerQuestTick, setCareerQuestTick] = useState(0);

  useEffect(() => {
    const refresh = () => {
      setBundle(readCityAccountBundle(schoolId, userId, currentUser, students));
      setCareerQuestTick((t) => t + 1);
    };
    const onCareerQuestUpdated = () => setCareerQuestTick((t) => t + 1);
    refresh();
    void hydrateCampusDataFromSupabase(schoolId);
    window.addEventListener(CAMPUS_DATA_UPDATED_EVENT, refresh);
    window.addEventListener(CAREER_QUEST_UPDATED_EVENT, onCareerQuestUpdated);
    return () => {
      window.removeEventListener(CAMPUS_DATA_UPDATED_EVENT, refresh);
      window.removeEventListener(CAREER_QUEST_UPDATED_EVENT, onCareerQuestUpdated);
    };
  }, [schoolId, userId, currentUser, students]);

  const { cityState, farmState } = bundle;
  const activeCareer = CAREER_DEF_MAP[cityState.careerId];
  const maxEnergy = getMaxEnergyForState(cityState);

  const careerAlignment = useMemo(() => {
    void careerQuestTick;
    return getCareerGameAlignmentForUser(schoolId, userId);
  }, [schoolId, userId, careerQuestTick]);

  const cityCareerAlignmentOpts = useMemo(
    () =>
      careerAlignment
        ? {
            alignedCityCareerIds: careerAlignment.cityCareerIds,
            careerTitleTh: careerAlignment.career.titleTh,
          }
        : undefined,
    [careerAlignment]
  );

  const isCurrentJobAligned = Boolean(
    careerAlignment?.cityCareerIds.includes(cityState.careerId)
  );

  const runSyncedAction = (
    runner: (state: typeof cityState, coins: number) => CityActionResult,
    toastTitle: string
  ) => {
    const outcome = applyCityAccountAction({
      schoolId,
      userId,
      currentUser,
      students,
      runAction: runner,
      onEarnRewards,
    });
    setBundle((prev) => ({
      ...prev,
      cityState: outcome.cityState,
      farmState: outcome.farmState,
    }));
    if (!outcome.result.ok) {
      emitAppToast({
        title: toastTitle,
        message: outcome.result.errorTh || (lang === 'th' ? 'ทำรายการไม่สำเร็จ' : 'Action unavailable'),
        tone: 'warning',
      });
      return;
    }
    playPowerupChimeSound();
    emitAppToast({
      title: toastTitle,
      message: outcome.result.messageTh,
      tone: 'success',
    });
  };

  const completedQuestsCount = useMemo(
    () => CITY_DAILY_QUESTS.filter((q) => cityState.claimedDailyQuests.includes(q.id)).length,
    [cityState.claimedDailyQuests]
  );

  const readyQuestsCount = useMemo(
    () =>
      CITY_DAILY_QUESTS.filter(
        (q) =>
          getCityDailyQuestProgress(cityState, q.id) >= q.target &&
          !cityState.claimedDailyQuests.includes(q.id)
      ).length,
    [cityState]
  );

  const filteredCareers = useMemo(
    () =>
      sectorFilter === 'all'
        ? LIFE_CITY_CAREERS
        : LIFE_CITY_CAREERS.filter((c) => c.jobSector === sectorFilter),
    [sectorFilter]
  );

  const shiftEnergyCost = getWorkEnergyCost(cityState, activeCareer.energyCost);

  return (
    <section
      aria-label={lang === 'th' ? 'กระดานงานเมืองจำลองและภารกิจประจำวัน' : 'City Job Board & Daily Quests'}
      className="rounded-2xl bg-[#FFFDF5] border-2 border-[#E2D4B7] p-4 sm:p-5 space-y-4 shadow-md text-[#2C2218]"
    >
      {/* Header & Account Wallet Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono font-bold text-sky-700 uppercase tracking-wider">
            <span>{lang === 'th' ? 'Life City Career & Daily Quests' : 'Life City Career & Daily Quests'}</span>
            <span className="text-[#B8A58B]" aria-hidden="true">·</span>
            <span className="text-emerald-700 normal-case">
              {activeCareer.nameTh} Lv.{cityState.careerLevel}
            </span>
          </div>
          <h3 className="text-sm sm:text-base font-black text-[#2C2218] tracking-tight">
            {lang === 'th'
              ? 'ภารกิจสำรวจเมืองประจำวัน & กระดานรับสมัครงาน'
              : 'City Daily Quests & Interactive Job Board'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-bold tabular-nums shrink-0 px-3 py-1.5 rounded-xl bg-[#FAF3E1] border border-[#E7DCC4]">
          <span className="inline-flex items-center gap-1.5 text-amber-700">
            <Coins className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              {farmState.coins.toLocaleString()} {lang === 'th' ? 'เหรียญ' : 'Coins'}
            </span>
          </span>
          <span className="text-[#CBBBA0]" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-sky-700">
            <Zap className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            <span>
              {cityState.energy}/{maxEnergy}
            </span>
          </span>
        </div>
      </div>

      {/* Segmented Switch: Daily Quests vs Job Board */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFE6D2] border border-[#DECFA9]">
          <button
            type="button"
            onClick={() => setActiveTab('quests')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition ${
              activeTab === 'quests'
                ? 'bg-emerald-500 text-white border-b-2 border-b-emerald-700 shadow-xs'
                : 'text-[#5B4935] hover:text-[#2C2218]'
            }`}
          >
            <Award className="w-3.5 h-3.5 shrink-0" />
            <span className="tabular-nums">
              {lang === 'th'
                ? `ภารกิจเมือง (${completedQuestsCount}/${CITY_DAILY_QUESTS.length})`
                : `Daily Quests (${completedQuestsCount}/${CITY_DAILY_QUESTS.length})`}
            </span>
            {readyQuestsCount > 0 && (
              <span
                className={`text-[11px] font-bold tabular-nums ${
                  activeTab === 'quests' ? 'text-amber-100' : 'text-amber-700'
                }`}
              >
                · +{readyQuestsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('jobs')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition ${
              activeTab === 'jobs'
                ? 'bg-sky-500 text-white border-b-2 border-b-sky-700 shadow-xs'
                : 'text-[#5B4935] hover:text-[#2C2218]'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            <span className="tabular-nums">
              {lang === 'th'
                ? `กระดานสมัครงาน (${LIFE_CITY_CAREERS.length})`
                : `Job Board (${LIFE_CITY_CAREERS.length})`}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenCityDistrict(activeTab === 'jobs' ? 'job_board' : 'library')}
          className="min-h-[34px] px-3 rounded-xl bg-white hover:bg-[#FAF3E1] border border-[#D9C8A6] border-b-2 border-b-[#C5B189] text-xs font-bold text-sky-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition"
        >
          <span>{lang === 'th' ? 'เปิดเมืองจำลอง' : 'Enter City'}</span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>

      {/* TAB 1: DAILY LOCATION QUESTS */}
      {activeTab === 'quests' && (
        <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
          {CITY_DAILY_QUESTS.map((quest) => {
            const progress = getCityDailyQuestProgress(cityState, quest.id);
            const claimed = cityState.claimedDailyQuests.includes(quest.id);
            const ready = progress >= quest.target && !claimed;

            return (
              <div
                key={quest.id}
                className={`p-3.5 rounded-xl border-2 flex flex-col justify-between gap-3 transition ${
                  claimed
                    ? 'bg-emerald-50 border-emerald-200'
                    : ready
                      ? 'bg-amber-50 border-amber-300 shadow-xs'
                      : 'bg-white border-[#E7DCC4]'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                        claimed
                          ? 'bg-emerald-100 border-emerald-300 text-emerald-700'
                          : ready
                            ? 'bg-amber-100 border-amber-300 text-amber-700'
                            : 'bg-[#FAF3E1] border-[#E2D4B7] text-sky-700'
                      }`}
                    >
                      <QuestLocationIcon district={quest.targetDistrict} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-[#2C2218] leading-snug">
                        {lang === 'th' ? quest.titleTh : quest.titleEn}
                      </h4>
                      <p className="text-[11px] text-[#6E5C46] mt-0.5 line-clamp-2">
                        {quest.descTh}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-[#5B4935] tabular-nums shrink-0">
                    {Math.min(progress, quest.target)}/{quest.target}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFE6D2]">
                  <span className="text-[11px] font-bold text-amber-700 tabular-nums">
                    +{quest.rewardCoins} {lang === 'th' ? 'เหรียญ' : 'Coins'} · +{quest.rewardXp} XP
                    {quest.rewardGems > 0 ? ` · +${quest.rewardGems} 💎` : ''}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenCityDistrict(quest.targetDistrict)}
                      className="min-h-[32px] px-2.5 rounded-lg border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-[#FAF3E1] hover:bg-[#F3E8CE] text-xs font-bold text-sky-700 cursor-pointer whitespace-nowrap shrink-0 transition"
                    >
                      {lang === 'th' ? 'ไปสถานที่' : 'Go'}
                    </button>
                    {claimed ? (
                      <span className="min-h-[32px] px-2.5 rounded-lg text-xs font-bold text-emerald-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        <span>{lang === 'th' ? 'รับแล้ว' : 'Claimed'}</span>
                      </span>
                    ) : ready ? (
                      <button
                        type="button"
                        onClick={() =>
                          runSyncedAction(
                            (state) => claimCityQuestReward(state, quest.id),
                            lang === 'th' ? 'รับรางวัลภารกิจเมือง' : 'City Quest Reward'
                          )
                        }
                        className="min-h-[32px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition"
                      >
                        {lang === 'th' ? 'รับรางวัล' : 'Claim'}
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold text-[#8B775E] whitespace-nowrap shrink-0">
                        {lang === 'th' ? 'ยังไม่ครบ' : 'In progress'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: INTERACTIVE CITY JOB BOARD */}
      {activeTab === 'jobs' && (
        <div className="space-y-3">
          {careerAlignment && (
            <div className="p-3 rounded-xl bg-gradient-to-r from-[#F3E8FF] to-[#ECFDF5] border border-violet-300 flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0 space-y-0.5">
                <p className="text-[11px] font-bold text-violet-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Career Quest AI · "{careerAlignment.career.titleTh}" (+20% รายได้)</span>
                </p>
                <p className="text-[11px] text-[#5B4935] truncate">
                  สายแนะนำ: {careerAlignment.cityCareerIds.map((id) => CAREER_DEF_MAP[id]?.nameTh).join(' / ')}
                </p>
              </div>
              {!isCurrentJobAligned ? (
                <button
                  type="button"
                  onClick={() =>
                    runSyncedAction(
                      (state) => applyForCityJob(state, careerAlignment.cityCareerIds[0]),
                      lang === 'th' ? 'สมัครอาชีพตรงสาย Career Quest' : 'Career Synergy Applied'
                    )
                  }
                  className="min-h-[32px] px-3 rounded-lg bg-violet-500 hover:bg-violet-400 border border-violet-600 border-b-2 border-b-violet-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  สมัครสายตรง (+20%)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    runSyncedAction(
                      (state) =>
                        claimAiCareerDailyBonus(
                          state,
                          careerAlignment.career.titleTh,
                          careerAlignment.cityCareerIds
                        ),
                      lang === 'th' ? 'โบนัสตรงสาย Career Quest AI' : 'Career Synergy Bonus'
                    )
                  }
                  className="min-h-[32px] px-3 rounded-lg bg-amber-400 hover:bg-amber-300 border border-amber-500 border-b-2 border-b-amber-600 text-[#3B2608] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  รับโบนัสรายวัน (+120🪙 · +1💎)
                </button>
              )}
            </div>
          )}

          {/* Active Role & Quick Shift Action */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#EEF7FF] to-[#FFFDF5] border-2 border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                style={{ backgroundColor: activeCareer.accentColor }}
              >
                <CareerIcon careerId={activeCareer.id} className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-sky-700">
                  {lang === 'th' ? 'ตำแหน่งปัจจุบันของคุณ' : 'Your Current City Role'} ·{' '}
                  {activeCareer.workplaceNameTh}
                </p>
                <p className="text-xs sm:text-sm font-black text-[#2C2218] truncate">
                  {activeCareer.nameTh} (Lv.{cityState.careerLevel})
                </p>
                <p className="text-[11px] text-[#6E5C46] tabular-nums">
                  +{activeCareer.baseSalary} {lang === 'th' ? 'เหรียญ/กะ' : 'coins/shift'} · -
                  {shiftEnergyCost} ⚡{isCurrentJobAligned ? ' · ✨ตรงสาย +20%' : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  runSyncedAction(
                    (state, coins) => workCareerShift(state, coins, cityCareerAlignmentOpts),
                    lang === 'th' ? 'ลงเวลาทำงานเมือง' : 'City Shift Completed'
                  )
                }
                className="min-h-[36px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition"
              >
                {lang === 'th'
                  ? `ทำงานรับเหรียญ${isCurrentJobAligned ? ' (+20%)' : ''}`
                  : 'Work Shift'}
              </button>
              <button
                type="button"
                onClick={() => onOpenCityDistrict(activeCareer.specialtyDistrict)}
                className="min-h-[36px] px-3 rounded-xl border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-white hover:bg-[#FAF3E1] text-[#2C2218] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition"
              >
                {lang === 'th' ? 'เข้าสถานที่ทำงาน' : 'Workplace'}
              </button>
            </div>
          </div>

          {/* Sector Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', labelTh: `ทั้งหมด (${LIFE_CITY_CAREERS.length})`, labelEn: 'All' },
                { id: 'public_service', labelTh: 'บริการสาธารณะ (ตำรวจ/แพทย์/ธนาคาร)', labelEn: 'Public Service' },
                { id: 'business_tech', labelTh: 'ธุรกิจ & เทค', labelEn: 'Business & Tech' },
                { id: 'craft_food', labelTh: 'เกษตร & คาเฟ่', labelEn: 'Craft & Food' },
              ] as const
            ).map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSectorFilter(sec.id)}
                className={`min-h-[32px] px-3 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition ${
                  sectorFilter === sec.id
                    ? 'bg-sky-500 text-white border border-sky-600 border-b-2 border-b-sky-700'
                    : 'bg-[#FAF3E1] border border-[#E2D4B7] text-[#5B4935] hover:text-[#2C2218]'
                }`}
              >
                {lang === 'th' ? sec.labelTh : sec.labelEn}
              </button>
            ))}
          </div>

          {/* Job Listings Grid */}
          <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
            {filteredCareers.map((career) => {
              const isCurrent = cityState.careerId === career.id;
              const isAiMatch = Boolean(careerAlignment?.cityCareerIds.includes(career.id));
              const alreadyApplied = cityState.appliedCareers.includes(career.id);
              const blockReason = getCareerEligibilityIssue(
                career,
                cityState.wantedLevel,
                cityState.creditScore,
                cityState.jailDaysRemaining,
                lang
              );

              return (
                <div
                  key={career.id}
                  className={`p-3.5 rounded-xl border-2 flex flex-col justify-between gap-2.5 ${
                    isCurrent
                      ? 'bg-[#EEF7FF] border-sky-400 shadow-xs'
                      : isAiMatch
                        ? 'bg-violet-50 border-violet-300'
                        : 'bg-white border-[#E7DCC4]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 shadow-xs"
                          style={{ backgroundColor: career.accentColor }}
                        >
                          <CareerIcon careerId={career.id} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-[#2C2218] truncate flex items-center gap-1.5">
                            <span className="truncate">{lang === 'th' ? career.nameTh : career.nameEn}</span>
                            {isAiMatch && (
                              <span className="px-1.5 py-0.5 rounded bg-violet-100 border border-violet-300 text-[9px] font-bold text-violet-800 shrink-0">
                                ตรงสาย +20%
                              </span>
                            )}
                          </h4>
                          <p className="text-[11px] text-[#6E5C46] truncate">
                            {career.workplaceNameTh} · {career.categoryTh}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-emerald-700 tabular-nums shrink-0">
                        +{career.baseSalary}/กะ
                      </span>
                    </div>

                    <p className="text-[11px] text-[#5B4935] leading-relaxed">
                      {lang === 'th' ? career.perkTh : career.perkEn}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] tabular-nums">
                      <span className={blockReason ? 'text-rose-600 font-bold' : 'text-[#6E5C46]'}>
                        {blockReason ? blockReason : career.requirementTh}
                      </span>
                      {!alreadyApplied && (
                        <>
                          <span className="text-[#B8A58B]" aria-hidden="true">·</span>
                          <span className="text-amber-700 font-bold">
                            +{career.signingBonusCoins} {lang === 'th' ? 'โบนัสแรกเข้า' : 'sign-on'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#EFE6D2]">
                    {isCurrent ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            runSyncedAction(
                              (state, coins) => workCareerShift(state, coins, cityCareerAlignmentOpts),
                              lang === 'th' ? 'ลงเวลาทำงานเมือง' : 'Shift Complete'
                            )
                          }
                          className="flex-1 min-h-[34px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap transition"
                        >
                          {lang === 'th'
                            ? `เข้ากะรับเหรียญ${isAiMatch ? ' +20%' : ''}`
                            : 'Work Shift'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenCityDistrict(career.specialtyDistrict)}
                          className="min-h-[34px] px-2.5 rounded-lg border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-[#FAF3E1] hover:bg-[#F3E8CE] text-[#2C2218] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {lang === 'th' ? 'ไปที่ทำงาน' : 'Visit'}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={Boolean(blockReason)}
                        onClick={() =>
                          runSyncedAction(
                            (state) => applyForCityJob(state, career.id),
                            lang === 'th' ? 'กระดานรับสมัครงานเมือง' : 'City Job Board'
                          )
                        }
                        className={`w-full min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition ${
                          blockReason
                            ? 'bg-[#EFE6D2] border border-[#DECFA9] text-[#9A8972] cursor-not-allowed'
                            : 'bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white'
                        }`}
                      >
                        {alreadyApplied
                          ? lang === 'th'
                            ? 'ย้ายมาทำตำแหน่งนี้'
                            : 'Switch Role'
                          : lang === 'th'
                            ? `สมัครงาน (+${career.signingBonusCoins} เหรียญ)`
                            : `Apply (+${career.signingBonusCoins} coins)`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
