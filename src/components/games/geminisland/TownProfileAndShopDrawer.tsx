import React, { useState } from 'react';
import {
  Award,
  Backpack,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flame,
  Gift,
  Palette,
  Plus,
  ShoppingBag,
  Trophy,
  X,
} from 'lucide-react';
import type {
  AuthUser,
  PlayerScore,
  RewardItem,
  RewardRedemptionRequest,
} from '../../../types';
import {
  DAILY_ARCADE_MISSIONS,
  type ArcadeMissionProgress,
  type DailyArcadeMission,
} from '../../../data/arcadeGamesData';
import {
  CITY_DAILY_QUESTS,
  claimCityQuestReward,
  getCityDailyQuestProgress,
  type CityActionResult,
  type CityDistrictId,
  type CityHomeDef,
  type CityLeaderboardEntry,
  type CityVehicleDef,
  type LifeCityCareerDef,
  type LifeCityState,
} from '../../../lib/lifeCityEngine';
import {
  evaluateDailyQuestProgress,
  getMergedDailyQuests,
} from '../../../lib/lifeTownTemplates';
import type { SchoolFarmState } from '../../../lib/schoolFarmEngine';
import type { IslandLandmarkId } from './islandProceduralAssets';

export type ProfileDrawerSubTab = 'overview' | 'quests' | 'leaderboard' | 'shop';

export interface TownProfileAndShopDrawerProps {
  profileSubTab: ProfileDrawerSubTab;
  onChangeSubTab: (tab: ProfileDrawerSubTab) => void;
  onClose: () => void;
  totalReadyQuests: number;
  currentUser: AuthUser | null;
  effectiveUserId: string;
  currentPlayerStats: {
    name: string;
    avatarUrl?: string;
    rankTitle?: string;
    equippedTitle?: string;
    equippedFrameId?: string;
    dailyStreak?: number;
    unlockedItemIds?: string[];
  };
  currentFrameRingClass: string;
  playerLevel: number;
  levelProgressPct: number;
  farmState: SchoolFarmState;
  cityState: LifeCityState;
  activeCareer: LifeCityCareerDef;
  careerRankTitle: string;
  netWorth: number;
  maxEnergy: number;
  currentHome: CityHomeDef;
  currentVehicle: CityVehicleDef;
  playerScores: PlayerScore[];
  cityLeaderboard: CityLeaderboardEntry[];
  rewardItems: RewardItem[];
  rewardRedemptions: RewardRedemptionRequest[];
  effectiveGems: number;
  canManageBank: boolean;
  missionProgress?: ArcadeMissionProgress;
  missionTargetTabMap: Record<
    DailyArcadeMission['id'],
    'meteor_blaster' | 'concept_match' | 'word_builder' | 'chrono_sort' | 'arena'
  >;
  onSelectLandmark: (id: IslandLandmarkId, openInspector?: boolean) => void;
  onApplyCityResult: (res: CityActionResult) => void;
  onClaimArcadeMission?: (mission: DailyArcadeMission) => void;
  onLaunchArcadeSubTab?: (
    subTab:
      | 'live_room'
      | 'meteor_blaster'
      | 'concept_match'
      | 'word_builder'
      | 'chrono_sort'
      | 'battle_royale_3d'
      | 'subject_labs'
      | 'arena'
  ) => void;
  onRedeemReward?: (itemId: string, costGems: number) => void;
  onEquipCosmetic?: (cosmetic: { frameId?: string; title?: string }) => void;
  onReviewRedemption?: (requestId: string, status: 'approved' | 'rejected') => void;
  onCreateCustomReward?: (item: RewardItem) => void;
  districtToLandmarkId: (district: CityDistrictId) => IslandLandmarkId;
}

export const TownProfileAndShopDrawer: React.FC<TownProfileAndShopDrawerProps> = ({
  profileSubTab,
  onChangeSubTab,
  onClose,
  totalReadyQuests,
  currentUser,
  effectiveUserId,
  currentPlayerStats,
  currentFrameRingClass,
  playerLevel,
  levelProgressPct,
  farmState,
  cityState,
  activeCareer,
  careerRankTitle,
  netWorth,
  maxEnergy,
  currentHome,
  currentVehicle,
  playerScores,
  cityLeaderboard,
  rewardItems,
  rewardRedemptions,
  effectiveGems,
  canManageBank,
  missionProgress,
  missionTargetTabMap,
  onSelectLandmark,
  onApplyCityResult,
  onClaimArcadeMission,
  onLaunchArcadeSubTab,
  onRedeemReward,
  onEquipCosmetic,
  onReviewRedemption,
  onCreateCustomReward,
  districtToLandmarkId,
}) => {
  const [shopSection, setShopSection] = useState<'perks' | 'cosmetics' | 'history' | 'approvals'>(
    'perks'
  );
  const [showCreateRewardForm, setShowCreateRewardForm] = useState(false);
  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [newRewardCost, setNewRewardCost] = useState(50);
  const [newRewardStock, setNewRewardStock] = useState(10);
  const [newRewardDesc, setNewRewardDesc] = useState('');
  const [shopNotice, setShopNotice] = useState<string | null>(null);

  const mergedQuests = getMergedDailyQuests(CITY_DAILY_QUESTS);

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/32 backdrop-blur-[2px] flex justify-end">
      <div className="lifetown-system-surface relative w-full max-w-4xl h-full bg-slate-950/64 backdrop-blur-md border-l border-cyan-300/35 flex flex-col text-white shadow-[0_24px_70px_rgba(2,6,23,0.55)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-cyan-300/85 via-amber-300/90 to-emerald-300/80"
        />
        <header className="game-header-bar shrink-0 px-4 py-3 flex items-center justify-between gap-2">
          <div className="game-tab-tray p-1 rounded-2xl flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'overview', label: 'โปรไฟล์ & สิทธิ์ชีวิต', icon: Backpack },
                { id: 'quests', label: `ภารกิจ (${totalReadyQuests})`, icon: Award },
                { id: 'leaderboard', label: 'อันดับเมือง & EXP', icon: Trophy },
                { id: 'shop', label: 'ร้านแลกของ & กรอบ', icon: ShoppingBag },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onChangeSubTab(id)}
                className={`h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
                  profileSubTab === id ? 'game-btn-sky' : 'game-btn-cream'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="game-btn-cream h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
            <span>ปิด</span>
          </button>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5">
          {profileSubTab === 'overview' && (
            <div className="space-y-4">
              <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-cyan-400/14 via-slate-900/45 to-emerald-400/14 border border-cyan-300/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  {currentPlayerStats.avatarUrl ? (
                    <img
                      src={currentPlayerStats.avatarUrl}
                      alt={currentPlayerStats.name}
                      className={`w-16 h-16 rounded-2xl object-cover shrink-0 ${currentFrameRingClass}`}
                    />
                  ) : (
                    <div
                      className={`w-16 h-16 rounded-2xl bg-sky-400/25 border border-sky-300/45 text-white font-black text-lg flex items-center justify-center shrink-0 ${currentFrameRingClass}`}
                    >
                      Lv.{playerLevel}
                    </div>
                  )}
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center flex-wrap gap-2">
                      <h4 className="text-base sm:text-lg font-black text-white truncate">
                        {currentPlayerStats.name}
                      </h4>
                      <span className="text-xs font-mono font-black text-cyan-300 tabular-nums">
                        Lv.{playerLevel} · {farmState.farmXp.toLocaleString()} XP
                      </span>
                      {(currentPlayerStats.dailyStreak || 0) > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-black text-amber-300">
                          <Flame className="w-3.5 h-3.5" />
                          {currentPlayerStats.dailyStreak} วัน
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-slate-200">
                      {currentPlayerStats.equippedTitle || currentPlayerStats.rankTitle} ·{' '}
                      {activeCareer.nameTh} ({careerRankTitle})
                    </p>
                    <div className="w-56 max-w-full h-3 rounded-full bg-slate-900/65 border border-white/20 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 to-cyan-300 rounded-full"
                        style={{ width: `${Math.max(5, levelProgressPct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectLandmark('job_board', true)}
                    className="game-btn-sky px-3 py-2 rounded-xl text-xs font-black cursor-pointer"
                  >
                    เปลี่ยนอาชีพ
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectLandmark('lifestyle', true)}
                    className="game-btn-cream px-3 py-2 rounded-xl text-xs font-black cursor-pointer"
                  >
                    อัปเกรดบ้าน/รถ EV
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                {[
                  { label: 'เงินสด (Coins)', val: `${farmState.coins.toLocaleString()}`, tone: 'text-amber-700' },
                  { label: 'เงินฝากธนาคาร', val: `${cityState.bankSavings.toLocaleString()}`, tone: 'text-emerald-700' },
                  { label: 'มูลค่าสุทธิเมือง', val: `${netWorth.toLocaleString()}`, tone: 'text-violet-700' },
                  { label: 'เครดิตสกอร์', val: `${cityState.creditScore}`, tone: 'text-cyan-700' },
                  { label: 'พลังงาน', val: `${cityState.energy}/${maxEnergy}`, tone: 'text-sky-700' },
                  { label: 'สุขภาพ', val: `${cityState.health}%`, tone: 'text-rose-600' },
                  { label: 'ที่พักปัจจุบัน', val: currentHome.nameTh, tone: 'text-[#2C2218]' },
                  { label: 'พาหนะเดินทาง', val: currentVehicle.nameTh, tone: 'text-[#2C2218]' },
                  {
                    label: 'คะแนนความเป็นกุลสตรี',
                    val: `${cityState.ladylikeScore ?? 0} คะแนน`,
                    tone: (cityState.ladylikeScore ?? 0) < 0 ? 'text-rose-600' : 'text-emerald-700',
                  },
                  {
                    label: 'ประวัติถูกจับหมั้นหมาย',
                    val: `${cityState.forcedEngagementCount || 0} ครั้ง · -${(cityState.forcedEngagementTotalCoins || 0).toLocaleString()}🪙`,
                    tone: (cityState.forcedEngagementCount || 0) > 0 ? 'text-amber-700' : 'text-[#6E5C46]',
                  },
                ].map((card) => (
                  <div key={card.label} className="game-card p-3.5 rounded-2xl space-y-1">
                    <p className="text-[11px] font-bold text-[#6E5C46]">{card.label}</p>
                    <p className={`text-sm font-black truncate ${card.tone}`}>{card.val}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {profileSubTab === 'quests' && (
            <div className="space-y-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-[#2C2218]">ภารกิจเมืองจำลองชีวิต (LifeTown 3D) รายวัน</h4>
                  <span className="text-[11px] font-semibold text-[#6E5C46]">
                    แตะ “วาร์ปไปทำ” เพื่อเดินทางไปสถานที่เป้าหมายทันที
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {mergedQuests.map((q) => {
                    const current = evaluateDailyQuestProgress(
                      cityState,
                      q.id,
                      getCityDailyQuestProgress
                    );
                    const claimed = cityState.claimedDailyQuests.includes(q.id);
                    const ready = !claimed && current >= q.target;
                    return (
                      <div
                        key={q.id}
                        className="game-card p-4 rounded-2xl flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-black text-[#2C2218]">{q.titleTh}</p>
                            <span className="game-slot px-2 py-0.5 rounded-lg text-[11px] font-mono font-black text-sky-700 tabular-nums shrink-0">
                              {current}/{q.target}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#6E5C46]">{q.descTh}</p>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFE6D2]">
                          <span className="text-[11px] font-mono font-black text-amber-700 tabular-nums">
                            +{q.rewardCoins} เหรียญ · +{q.rewardXp} XP
                            {q.rewardGems > 0 ? ` · +${q.rewardGems} Gems` : ''}
                          </span>
                          {claimed ? (
                            <span className="text-[11px] font-black text-emerald-700 flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> รับแล้ว
                            </span>
                          ) : ready ? (
                            <button
                              type="button"
                              onClick={() =>
                                onApplyCityResult(claimCityQuestReward(cityState, q.id))
                              }
                              className="game-btn-emerald px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
                            >
                              รับรางวัล
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                onSelectLandmark(districtToLandmarkId(q.targetDistrict), true)
                              }
                              className="game-btn-sky px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
                            >
                              วาร์ปไปทำ
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {missionProgress && (
                <div className="space-y-2.5">
                  <h4 className="text-sm font-black text-[#2C2218]">ภารกิจมินิเกมส์อารีน่ารายวัน</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {DAILY_ARCADE_MISSIONS.map((m) => {
                      const cnt = missionProgress.counts[m.id] || 0;
                      const clamped = Math.min(cnt, m.target);
                      const isReady = cnt >= m.target;
                      const isClaimed = missionProgress.claimed[m.id];
                      const targetTab = missionTargetTabMap[m.id];

                      return (
                        <div
                          key={m.id}
                          className="game-card p-4 rounded-2xl flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-black text-[#2C2218]">{m.titleTh}</p>
                              <span className="game-slot px-2 py-0.5 rounded-lg text-[11px] font-mono font-black text-sky-700 tabular-nums">
                                {clamped}/{m.target}
                              </span>
                            </div>
                            <div className="h-2.5 w-full rounded-full bg-[#EFE6D2] border border-[#DEC99E] overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-sky-400 to-sky-600 rounded-full"
                                style={{ width: `${Math.round((clamped / m.target) * 100)}%` }}
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono font-black text-[#5B4935] tabular-nums">
                              +{m.rewardExp} XP · +{m.rewardGems} Gems
                            </span>
                            {isClaimed ? (
                              <span className="text-[11px] font-black text-emerald-700 flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" /> รับแล้ว
                              </span>
                            ) : isReady && onClaimArcadeMission ? (
                              <button
                                type="button"
                                onClick={() => onClaimArcadeMission(m)}
                                className="game-btn-emerald px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
                              >
                                รับรางวัล
                              </button>
                            ) : onLaunchArcadeSubTab ? (
                              <button
                                type="button"
                                onClick={() => onLaunchArcadeSubTab(targetTab)}
                                className="game-btn-cream px-3 py-1.5 rounded-xl text-sky-700 text-xs font-black cursor-pointer"
                              >
                                เล่นเลย
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {profileSubTab === 'leaderboard' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="game-card rounded-2xl overflow-hidden">
                <div className="game-header-bar px-4 py-3 flex items-center justify-between">
                  <span className="text-xs font-black text-[#2C2218]">อันดับ EXP อารีน่าโรงเรียน</span>
                  <span className="text-[11px] font-mono font-black text-sky-700">
                    {playerScores.length} คน
                  </span>
                </div>
                <div className="divide-y divide-[#EFE6D2]">
                  {playerScores.length === 0 ? (
                    <p className="p-6 text-center text-xs text-[#6E5C46]">
                      ยังไม่มีคะแนน EXP ในระบบ
                    </p>
                  ) : (
                    playerScores.slice(0, 12).map((p, idx) => (
                      <div key={p.userId} className="px-4 py-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 font-mono text-xs font-black text-[#6E5C46]">
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-black text-[#2C2218] truncate">
                              {p.name} {p.userId === currentUser?.id ? '(คุณ)' : ''}
                            </p>
                            <p className="text-[10px] text-[#6E5C46] truncate">
                              {p.equippedTitle || p.rankTitle}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-mono font-black text-sky-700 tabular-nums shrink-0">
                          {p.exp.toLocaleString()} XP
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="game-card rounded-2xl overflow-hidden">
                <div className="game-header-bar px-4 py-3 flex items-center justify-between">
                  <span className="text-xs font-black text-[#2C2218]">อันดับเศรษฐี & มูลค่าสุทธิเมือง</span>
                  <span className="text-[11px] font-mono font-black text-amber-700">
                    {cityLeaderboard.length} คน
                  </span>
                </div>
                <div className="divide-y divide-[#EFE6D2]">
                  {cityLeaderboard.slice(0, 12).map((entry, idx) => (
                    <div key={entry.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 font-mono text-xs font-black text-[#6E5C46]">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-black text-[#2C2218] truncate">
                            {entry.nameTh} {entry.isCurrentUser ? '(คุณ)' : ''}
                          </p>
                          <p className="text-[10px] text-[#6E5C46] truncate">
                            {entry.careerNameTh}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-black text-amber-700 tabular-nums shrink-0">
                        {entry.netWorth.toLocaleString()} เหรียญ
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {profileSubTab === 'shop' &&
            (() => {
              const perkItems = rewardItems.filter(
                (i) => i.category !== 'frame' && i.category !== 'title'
              );
              const cosmeticItems = rewardItems.filter(
                (i) => i.category === 'frame' || i.category === 'title'
              );
              const unlockedSet = new Set(currentPlayerStats.unlockedItemIds || []);
              const myRedemptions = rewardRedemptions.filter((r) => r.userId === effectiveUserId);
              const pendingCount = rewardRedemptions.filter((r) => r.status === 'pending').length;

              const handleCreatePerk = (e: React.FormEvent) => {
                e.preventDefault();
                if (!newRewardTitle.trim() || !onCreateCustomReward) return;
                onCreateCustomReward({
                  id: `perk-school-${Date.now()}`,
                  titleTh: newRewardTitle.trim(),
                  titleEn: newRewardTitle.trim(),
                  costGems: Math.max(10, Number(newRewardCost) || 50),
                  category: 'perk',
                  stock: Math.max(1, Number(newRewardStock) || 10),
                  iconName: 'gift',
                  descriptionTh:
                    newRewardDesc.trim() ||
                    'สิทธิพิเศษของโรงเรียน (ครูอนุมัติเมื่อนักเรียนแลก)',
                  requiresApproval: true,
                });
                setNewRewardTitle('');
                setNewRewardDesc('');
                setShowCreateRewardForm(false);
                setShopNotice('เพิ่มรางวัลสิทธิพิเศษของโรงเรียนเรียบร้อยแล้ว');
                setTimeout(() => setShopNotice(null), 3500);
              };

              return (
                <div className="space-y-4">
                  <div className="game-slot p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-black text-[#2C2218]">
                        ร้านค้าสิทธิพิเศษ & แต่งโปรไฟล์
                      </h4>
                      <p className="text-xs text-[#6E5C46]">
                        ใช้ Gems แลกสิทธิพิเศษจริงในโรงเรียน หรือกรอบโปรไฟล์ & ฉายา
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="game-card px-3 py-1.5 rounded-xl text-cyan-700 font-mono font-black text-sm tabular-nums">
                        {effectiveGems} Gems
                      </span>
                      {canManageBank && onCreateCustomReward && (
                        <button
                          type="button"
                          onClick={() => setShowCreateRewardForm((v) => !v)}
                          className="game-btn-sky h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>เพิ่มรางวัล</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {shopNotice && (
                    <div className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-300 text-emerald-800 text-xs font-black flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span>{shopNotice}</span>
                    </div>
                  )}

                  {showCreateRewardForm && canManageBank && (
                    <form
                      onSubmit={handleCreatePerk}
                      className="game-card p-4 rounded-2xl space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          required
                          placeholder="ชื่อรางวัล เช่น คูปองน้ำฟรี"
                          value={newRewardTitle}
                          onChange={(e) => setNewRewardTitle(e.target.value)}
                          className="sm:col-span-2 h-9 px-3 rounded-xl bg-white border-2 border-[#DEC99E] text-xs text-[#2C2218]"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            min={10}
                            value={newRewardCost}
                            onChange={(e) => setNewRewardCost(Number(e.target.value))}
                            className="h-9 px-3 rounded-xl bg-white border-2 border-[#DEC99E] text-xs text-[#2C2218] font-mono"
                          />
                          <input
                            type="number"
                            min={1}
                            value={newRewardStock}
                            onChange={(e) => setNewRewardStock(Number(e.target.value))}
                            className="h-9 px-3 rounded-xl bg-white border-2 border-[#DEC99E] text-xs text-[#2C2218] font-mono"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="รายละเอียดสิทธิ์..."
                          value={newRewardDesc}
                          onChange={(e) => setNewRewardDesc(e.target.value)}
                          className="flex-1 h-9 px-3 rounded-xl bg-white border-2 border-[#DEC99E] text-xs text-[#2C2218]"
                        />
                        <button
                          type="submit"
                          className="game-btn-emerald h-9 px-4 rounded-xl text-xs font-black cursor-pointer"
                        >
                          บันทึก
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="game-tab-tray p-1 rounded-2xl flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {[
                      { id: 'perks' as const, label: 'สิทธิพิเศษโรงเรียน', icon: Gift },
                      { id: 'cosmetics' as const, label: 'กรอบ & ฉายา', icon: Palette },
                      { id: 'history' as const, label: `ประวัติ (${myRedemptions.length})`, icon: Clock },
                      ...(canManageBank
                        ? [{ id: 'approvals' as const, label: `อนุมัติ (${pendingCount})`, icon: ClipboardCheck }]
                        : []),
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setShopSection(id)}
                        className={`h-8 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer ${
                          shopSection === id ? 'game-btn-sky' : 'game-btn-cream'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  {shopSection === 'perks' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {perkItems.map((item) => {
                        const canAfford = effectiveGems >= item.costGems && item.stock > 0;
                        return (
                          <div
                            key={item.id}
                            className="game-card p-4 rounded-2xl flex flex-col justify-between gap-3"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs font-mono font-black text-cyan-700">
                                <span>{item.costGems} Gems</span>
                                <span className="text-[#6E5C46]">เหลือ {item.stock}</span>
                              </div>
                              <h5 className="text-sm font-black text-[#2C2218]">{item.titleTh}</h5>
                              <p className="text-[11px] text-[#6E5C46] line-clamp-2">
                                {item.descriptionTh}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={!canAfford || !onRedeemReward}
                              onClick={() => {
                                onRedeemReward?.(item.id, item.costGems);
                                setShopNotice(`ส่งคำขอแลก "${item.titleTh}" แล้ว`);
                                setTimeout(() => setShopNotice(null), 3000);
                              }}
                              className={`h-9 rounded-xl text-xs font-black cursor-pointer ${
                                canAfford
                                  ? 'game-btn-sky'
                                  : 'bg-[#EFE6D2] border-2 border-[#DECFA9] text-[#9A8972] cursor-not-allowed'
                              }`}
                            >
                              {item.stock <= 0 ? 'หมดชั่วคราว' : canAfford ? 'ขอแลกสิทธิ์' : 'Gems ไม่พอ'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {shopSection === 'cosmetics' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {cosmeticItems.map((item) => {
                        const isOwned = unlockedSet.has(item.id);
                        const isEquipped =
                          (item.frameId && currentPlayerStats.equippedFrameId === item.frameId) ||
                          (item.titleLabel && currentPlayerStats.equippedTitle === item.titleLabel);
                        const canAfford = effectiveGems >= item.costGems;
                        return (
                          <div
                            key={item.id}
                            className="game-card p-4 rounded-2xl flex flex-col justify-between gap-3"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs font-mono font-black text-cyan-700">
                                <span>{isOwned ? 'เป็นเจ้าของแล้ว' : `${item.costGems} Gems`}</span>
                              </div>
                              <h5 className="text-sm font-black text-[#2C2218]">{item.titleTh}</h5>
                              <p className="text-[11px] text-[#6E5C46] line-clamp-2">
                                {item.descriptionTh}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={!isOwned && !canAfford}
                              onClick={() => {
                                if (isOwned) {
                                  onEquipCosmetic?.({
                                    frameId: item.frameId,
                                    title: item.titleLabel,
                                  });
                                  setShopNotice(`สวมใส่ "${item.titleTh}" แล้ว`);
                                } else {
                                  onRedeemReward?.(item.id, item.costGems);
                                  setShopNotice(`ปลดล็อก "${item.titleTh}" แล้ว!`);
                                }
                                setTimeout(() => setShopNotice(null), 2500);
                              }}
                              className={`h-9 rounded-xl text-xs font-black cursor-pointer ${
                                isEquipped
                                  ? 'game-btn-emerald'
                                  : isOwned
                                    ? 'game-btn-amber'
                                    : canAfford
                                      ? 'game-btn-sky'
                                      : 'bg-[#EFE6D2] border-2 border-[#DECFA9] text-[#9A8972] cursor-not-allowed'
                              }`}
                            >
                              {isEquipped
                                ? 'กำลังใช้งาน'
                                : isOwned
                                  ? 'สวมใส่เลย'
                                  : canAfford
                                    ? 'ปลดล็อก & ใส่เลย'
                                    : 'Gems ไม่พอ'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {shopSection === 'history' && (
                    <div className="game-card rounded-2xl divide-y divide-[#EFE6D2]">
                      {myRedemptions.length === 0 ? (
                        <p className="p-6 text-center text-xs text-[#6E5C46]">
                          ยังไม่มีประวัติการแลกสิทธิพิเศษ
                        </p>
                      ) : (
                        myRedemptions.map((req) => (
                          <div key={req.id} className="p-3.5 flex items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-black text-[#2C2218]">{req.itemTitleTh}</p>
                              <p className="text-[11px] text-[#6E5C46]">
                                {req.costGems} Gems · {new Date(req.requestedAt).toLocaleDateString('th-TH')}
                              </p>
                            </div>
                            <span
                              className={`text-xs font-black ${
                                req.status === 'approved'
                                  ? 'text-emerald-700'
                                  : req.status === 'rejected'
                                    ? 'text-rose-600'
                                    : 'text-amber-700'
                              }`}
                            >
                              {req.status === 'approved'
                                ? 'อนุมัติแล้ว'
                                : req.status === 'rejected'
                                  ? 'ไม่อนุมัติ'
                                  : 'รออนุมัติ'}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {shopSection === 'approvals' && canManageBank && (
                    <div className="game-card rounded-2xl divide-y divide-[#EFE6D2]">
                      {rewardRedemptions.length === 0 ? (
                        <p className="p-6 text-center text-xs text-[#6E5C46]">
                          ไม่มีคำขอรออนุมัติ
                        </p>
                      ) : (
                        rewardRedemptions.map((req) => (
                          <div key={req.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-black text-[#2C2218]">{req.studentName}</p>
                              <p className="text-[11px] text-sky-700 font-semibold">
                                ขอแลก {req.itemTitleTh} ({req.costGems} Gems)
                              </p>
                            </div>
                            {req.status === 'pending' && onReviewRedemption ? (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onReviewRedemption(req.id, 'approved')}
                                  className="game-btn-emerald px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
                                >
                                  อนุมัติ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onReviewRedemption(req.id, 'rejected')}
                                  className="game-btn-rose px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
                                >
                                  ปฏิเสธ
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs font-black text-[#5B4935]">
                                {req.status}
                              </span>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
        </div>
      </div>
    </div>
  );
};
