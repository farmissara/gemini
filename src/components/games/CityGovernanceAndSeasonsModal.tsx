import React, { useMemo, useState } from 'react';
import {
  Award,
  Bot,
  Crown,
  Eye,
  Gavel,
  GraduationCap,
  Landmark,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Vote,
  X,
} from 'lucide-react';
import { sendCityAiScamChatTurn, type CityAiScamScenarioId, type CityAiScamTurnResponse } from '../../lib/cityAiClient';
import { listLifeCitySnapshotsFromStore } from '../../lib/campusDataStore';
import {
  CITY_POLICIES,
  claimAcademicScholarship,
  claimSeasonMilestoneReward,
  computeAcademicCityPerks,
  enactMayorPolicy,
  fileP2PScamDispute,
  getActiveCompetitiveSeason,
  LAWYER_TIERS,
  loadOrCreateCityGovernance,
  playCourtTrialRound,
  placeCityAuctionBid,
  recordAiCyberLiteracyResult,
  reportCorruptClassmate,
  runCoopTeamMission,
  runForMayor,
  spyOnClassmateBusiness,
  startCourtTrial,
  voteMayorCandidate,
  type CityActionResult,
  type CityGovernanceState,
  type CityPolicyId,
  type CityTrialCaseType,
  type CourtArgumentTactic,
  type LawyerTierId,
  type LifeCityState,
  type P2PFraudDisputeRecord,
  type StudentAcademicInput,
} from '../../lib/lifeCityEngine';

export type GovernanceModalTab = 'politics' | 'court' | 'spy_coop' | 'seasons_ai';

interface CityGovernanceAndSeasonsModalProps {
  isOpen: boolean;
  initialTab?: GovernanceModalTab;
  schoolId: string;
  cityState: LifeCityState;
  playerCoins: number;
  playerName: string;
  academicInput: StudentAcademicInput;
  gradeLevelLabel?: string;
  onApplyResult: (result: CityActionResult, sfx?: 'coin' | 'gem' | 'tap' | 'gift' | 'siren') => void;
  onClose: () => void;
}

interface AiChatMessage {
  id: string;
  role: 'player' | 'npc';
  text: string;
  analysis?: CityAiScamTurnResponse;
}

const SCENARIO_OPTIONS: Array<{ id: CityAiScamScenarioId; labelTh: string; openerTh: string }> = [
  {
    id: 'call_center_police',
    labelTh: 'แก๊งคอลเซ็นเตอร์อ้างตำรวจ/DSI',
    openerTh: 'สวัสดีครับ จากศูนย์ปราบปรามอาชญากรรมทางเทคโนโลยี พบชื่อคุณพัวพันบัญชีม้า ต้องโอนเงินเข้าบัญชีกลางตรวจสอบภายใน 15 นาทีครับ!',
  },
  {
    id: 'crypto_roi',
    labelTh: 'โค้ชลงทุน AI การันตีกำไร 35%/สัปดาห์',
    openerTh: 'ทักครับน้อง! พี่มีห้องเทรดลับใช้บอท AI การันตีกำไร 35% ทุกสัปดาห์ ลงทุนขั้นต่ำแค่ 500 เหรียญ รีบโอนก่อนปิดรอบนะ!',
  },
  {
    id: 'parcel_cod_link',
    labelTh: 'SMS พัสดุตีกลับให้กดลิงก์/ส่ง OTP',
    openerTh: 'แจ้งเตือนพัสดุของท่านไม่สามารถนำจ่ายได้ กรุณากดลิงก์และกรอกเลขบัตร + รหัส OTP 6 หลัก เพื่อยืนยันค่าธรรมเนียม 15 บาทครับ',
  },
  {
    id: 'scholarship_fee',
    labelTh: 'แอบอ้างทุนการศึกษาเรียกค่ามัดจำ',
    openerTh: 'ยินดีด้วย! คุณได้รับคัดเลือกทุนการศึกษานักเรียนดีเด่น 10,000 บาท กรุณาโอนค่าธรรมเนียมเปิดบัญชีทุน 300 บาทภายในวันนี้',
  },
];

export const CityGovernanceAndSeasonsModal: React.FC<CityGovernanceAndSeasonsModalProps> = ({
  isOpen,
  initialTab = 'politics',
  schoolId,
  cityState,
  playerCoins,
  playerName,
  academicInput,
  gradeLevelLabel,
  onApplyResult,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<GovernanceModalTab>(initialTab);
  const [govNonce, setGovNonce] = useState(0);

  // Politics state
  const [mayorSlogan, setMayorSlogan] = useState('ลดค่าครองชีพ สร้างเมืองปลอดภัยไร้กลโกง');
  const [mayorPolicyDraft, setMayorPolicyDraft] = useState<CityPolicyId>('welfare_boost');

  // Court & Lawyer state
  const [selectedLawyerId, setSelectedLawyerId] = useState<LawyerTierId>('public_defender');
  const [disputeSeller, setDisputeSeller] = useState('');
  const [disputeTitle, setDisputeTitle] = useState('');
  const [disputeLoss, setDisputeLoss] = useState(180);
  const [disputeReason, setDisputeReason] = useState('สินค้าไม่ตรงปก / ราคาไม่ตรงตามข้อตกลง P2P');

  // Co-op mission state
  const [coopPartnerName, setCoopPartnerName] = useState('');

  // AI Cyber Literacy state
  const [aiScenarioId, setAiScenarioId] = useState<CityAiScamScenarioId>('call_center_police');
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([
    {
      id: 'init-0',
      role: 'npc',
      text: SCENARIO_OPTIONS[0].openerTh,
    },
  ]);
  const [aiDraft, setAiDraft] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setGovNonce((n) => n + 1);
    }
  }, [isOpen, initialTab]);

  const governance: CityGovernanceState = useMemo(
    () => loadOrCreateCityGovernance(schoolId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [schoolId, govNonce, cityState.updatedAt]
  );

  const classmateSnapshots = useMemo(() => {
    const all = listLifeCitySnapshotsFromStore<LifeCityState>(schoolId);
    return all.filter((s) => s && s.userId && s.userId !== cityState.userId);
  }, [schoolId, cityState.userId, govNonce]);

  const academicPerks = useMemo(() => computeAcademicCityPerks(academicInput), [academicInput]);
  const activeSeason = useMemo(() => getActiveCompetitiveSeason(cityState.day), [cityState.day]);

  const schoolLeaderboard = useMemo(() => {
    const all = listLifeCitySnapshotsFromStore<LifeCityState>(schoolId);
    const hasCurrent = all.some((s) => s.userId === cityState.userId);
    const merged = hasCurrent ? all : [cityState, ...all];
    return [...merged]
      .map((s) => {
        const coins = s.userId === cityState.userId ? playerCoins : Number(s.lastKnownCoins || 0);
        const wealth = coins + (s.bankSavings || 0) + (s.ownedProperties?.length || 0) * 400;
        return {
          userId: s.userId,
          nameTh: s.ownerNameTh || (s.userId === cityState.userId ? playerName : 'เพื่อนร่วมโรงเรียน'),
          wealth,
          karma: s.karmaPoints || 0,
          cyberXp: s.cyberLiteracyXp || 0,
        };
      })
      .sort((a, b) => b.wealth + b.cyberXp * 10 - (a.wealth + a.cyberXp * 10))
      .slice(0, 8);
  }, [schoolId, cityState, playerCoins, playerName]);

  if (!isOpen) return null;

  const currentPolicyObj = CITY_POLICIES.find((p) => p.id === governance.activePolicy) || CITY_POLICIES[0];
  const isPlayerMayor = governance.mayorUserId === cityState.userId;

  const handleRunMayor = () => {
    const { res } = runForMayor(cityState, schoolId, playerName, mayorSlogan, mayorPolicyDraft, playerCoins);
    onApplyResult(res, res.ok ? 'gift' : 'tap');
    setGovNonce((n) => n + 1);
  };

  const handleVoteMayor = (candidateUserId: string) => {
    const { res } = voteMayorCandidate(cityState, schoolId, candidateUserId);
    onApplyResult(res, res.ok ? 'coin' : 'tap');
    setGovNonce((n) => n + 1);
  };

  const handleEnactPolicy = (policyId: CityPolicyId) => {
    const { res } = enactMayorPolicy(cityState, schoolId, policyId);
    onApplyResult(res, res.ok ? 'gift' : 'tap');
    setGovNonce((n) => n + 1);
  };

  const handleBidAuction = (auctionId: string) => {
    const { res } = placeCityAuctionBid(cityState, schoolId, auctionId, playerCoins);
    onApplyResult(res, res.ok ? 'coin' : 'tap');
    setGovNonce((n) => n + 1);
  };

  const handleStartTrial = (
    caseType: CityTrialCaseType,
    dispute?: P2PFraudDisputeRecord
  ) => {
    const res = startCourtTrial(
      cityState,
      caseType,
      selectedLawyerId,
      playerCoins,
      dispute
        ? { id: dispute.id, titleTh: dispute.listingTitleTh, amountCoins: dispute.claimedLossCoins }
        : undefined
    );
    onApplyResult(res, res.ok ? 'tap' : undefined);
    setGovNonce((n) => n + 1);
  };

  const handlePlayTrialRound = (tactic: CourtArgumentTactic) => {
    const res = playCourtTrialRound(cityState, tactic);
    onApplyResult(res, res.ok && res.coinDelta > 0 ? 'gift' : 'tap');
    setGovNonce((n) => n + 1);
  };

  const handleFileDispute = () => {
    const { res } = fileP2PScamDispute(
      cityState,
      schoolId,
      disputeSeller || 'ผู้ขายตลาด P2P',
      disputeTitle || 'สินค้าตลาด P2P',
      disputeLoss,
      disputeReason
    );
    onApplyResult(res, 'tap');
    setDisputeSeller('');
    setDisputeTitle('');
    setGovNonce((n) => n + 1);
  };

  const handleSpy = (target: LifeCityState) => {
    const res = spyOnClassmateBusiness(cityState, target, playerCoins);
    onApplyResult(res, res.ok ? 'tap' : undefined);
  };

  const handleReportSpy = (targetUserId: string) => {
    const res = reportCorruptClassmate(cityState, targetUserId);
    onApplyResult(res, res.ok ? 'siren' : undefined);
  };

  const handleCoopMission = (missionType: 'police_raid_coop' | 'civic_trade_convoy') => {
    const { res } = runCoopTeamMission(cityState, schoolId, missionType, coopPartnerName || 'เพื่อนร่วมห้อง');
    onApplyResult(res, res.ok ? (missionType === 'police_raid_coop' ? 'siren' : 'coin') : undefined);
    setGovNonce((n) => n + 1);
  };

  const handleClaimScholarship = () => {
    const { res } = claimAcademicScholarship(cityState, academicInput);
    onApplyResult(res, res.ok ? 'gift' : undefined);
  };

  const handleClaimSeason = () => {
    const res = claimSeasonMilestoneReward(cityState, playerCoins, activeSeason.id);
    onApplyResult(res, res.ok ? 'gift' : undefined);
  };

  const handleChangeScenario = (nextId: CityAiScamScenarioId) => {
    setAiScenarioId(nextId);
    setAiError(null);
    const chosen = SCENARIO_OPTIONS.find((s) => s.id === nextId) || SCENARIO_OPTIONS[0];
    setAiMessages([{ id: `init-${nextId}-${Date.now()}`, role: 'npc', text: chosen.openerTh }]);
  };

  const handleSendAiTurn = async (presetText?: string) => {
    const msg = (presetText ?? aiDraft).trim();
    if (!msg || aiLoading) return;
    setAiError(null);
    const playerMsg: AiChatMessage = { id: `p-${Date.now()}`, role: 'player', text: msg };
    const nextHistory = [...aiMessages, playerMsg];
    setAiMessages(nextHistory);
    if (!presetText) setAiDraft('');
    setAiLoading(true);
    try {
      const result = await sendCityAiScamChatTurn({
        scenarioId: aiScenarioId,
        playerMessage: msg,
        chatHistory: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        studentGradeLevel: gradeLevelLabel,
      });
      setAiMessages((prev) => [
        ...prev,
        {
          id: `n-${Date.now()}`,
          role: 'npc',
          text: result.npcReplyTh,
          analysis: result,
        },
      ]);
      const rewardRes = recordAiCyberLiteracyResult(
        cityState,
        result.playerDetectionScore,
        result.isScamExposed,
        result.scamTacticTag
      );
      onApplyResult(rewardRes, result.isScamExposed ? 'gift' : 'coin');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'เชื่อมต่อ Gemini AI ไม่สำเร็จ');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-2 sm:p-4">
      <div className="game-panel w-full max-w-4xl max-h-[92vh] rounded-3xl flex flex-col overflow-hidden text-[#2C2218]">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E7D8BE] bg-gradient-to-r from-[#FFF7E6] via-[#FFFDF7] to-[#E0F2FE] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-[#2C2218] truncate">
                สภาเมือง การเมือง ศาลจำลอง & ศูนย์ AI ต้านภัยไซเบอร์
              </h2>
              <p className="text-[11px] font-bold text-[#6E5C46] truncate">
                นายกฯ: {governance.mayorNameTh || 'ยังไม่มีนายกฯ'} · นโยบาย: {currentPolicyObj.nameTh} · Cyber XP: {cityState.cyberLiteracyXp || 0}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="game-btn-cream w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-3 sm:px-5 py-2.5 bg-[#FFF9ED] border-b border-[#E7D8BE] flex flex-wrap gap-1.5">
          {[
            { id: 'politics' as GovernanceModalTab, label: 'การเมือง & ประมูลที่ดิน', icon: Vote },
            { id: 'court' as GovernanceModalTab, label: 'ศาลหลายยก & คดี P2P', icon: Gavel },
            { id: 'spy_coop' as GovernanceModalTab, label: 'สายสืบเพื่อน & ภารกิจทีม', icon: Eye },
            { id: 'seasons_ai' as GovernanceModalTab, label: 'ฤดูกาล ผลการเรียน & AI แชท', icon: Bot },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition ${
                  active ? 'game-btn-amber' : 'game-btn-cream text-[#5B4935]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 bg-[#FFFDF9]">
          {activeTab === 'politics' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Mayor Election & Policy */}
              <div className="game-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black flex items-center gap-1.5">
                    <Vote className="w-4 h-4 text-amber-600" />
                    <span>เลือกตั้งนายกเทศมนตรีเมือง (รอบที่ {governance.electionCycle})</span>
                  </h3>
                  {isPlayerMayor && (
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-black">
                      คุณคือนายกฯ
                    </span>
                  )}
                </div>

                <div className="game-slot rounded-xl p-2.5 text-xs space-y-1">
                  <p className="font-black text-amber-900">นโยบายที่บังคับใช้อยู่: {currentPolicyObj.nameTh}</p>
                  <p className="text-[11px] text-[#6E5C46]">{currentPolicyObj.descTh}</p>
                  <div className="flex flex-wrap gap-2 pt-1 text-[10px] font-bold">
                    <span className="px-2 py-0.5 rounded bg-white border border-[#E2D3B7]">
                      {currentPolicyObj.livingBillEffectTh}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-[#E2D3B7]">
                      {currentPolicyObj.fineEffectTh}
                    </span>
                  </div>
                </div>

                {/* Enact Policy (for Mayor) */}
                {isPlayerMayor && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-black text-emerald-800">อำนาจนายกฯ — เปลี่ยนนโยบายเมืองทั้งโรงเรียน:</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CITY_POLICIES.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleEnactPolicy(p.id)}
                          className={`p-2 rounded-xl text-left text-[11px] font-bold border cursor-pointer ${
                            governance.activePolicy === p.id
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                              : 'bg-white border-[#E5D7BC] hover:bg-amber-50'
                          }`}
                        >
                          <div className="font-black">{p.nameTh}</div>
                          <div className="text-[10px] text-[#6E5C46]">{p.livingBillEffectTh}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Candidates List */}
                <div className="space-y-2">
                  <p className="text-xs font-black text-[#5B4935]">ผู้ลงสมัครทั้งหมด (กดโหวตได้):</p>
                  {governance.candidates.map((cand) => {
                    const voted = cand.voterIds.includes(cityState.userId);
                    const policyMeta = CITY_POLICIES.find((p) => p.id === cand.proposedPolicy);
                    return (
                      <div key={cand.userId} className="game-slot rounded-xl p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-black truncate">
                            {cand.nameTh}{' '}
                            <span className="text-amber-700">({cand.votes} เสียง)</span>
                          </p>
                          <p className="text-[11px] text-[#6E5C46] truncate">"{cand.sloganTh}"</p>
                          <p className="text-[10px] font-bold text-sky-700">ชูนโยบาย: {policyMeta?.nameTh}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleVoteMayor(cand.userId)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black shrink-0 cursor-pointer ${
                            voted ? 'game-btn-emerald' : 'game-btn-sky'
                          }`}
                        >
                          {voted ? 'เลือกแล้ว' : 'โหวต'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Run for Mayor Form */}
                <div className="border-t border-[#E7D8BE] pt-3 space-y-2">
                  <p className="text-xs font-black text-[#2C2218]">ลงสมัครรับเลือกตั้งนายกฯ เอง (ค่าสมัคร 150🪙)</p>
                  <input
                    type="text"
                    value={mayorSlogan}
                    onChange={(e) => setMayorSlogan(e.target.value)}
                    placeholder="สโลแกนหาเสียงของคุณ..."
                    className="w-full px-3 py-1.5 rounded-xl border border-[#DFCDAE] bg-white text-xs font-semibold"
                  />
                  <div className="flex gap-2">
                    <select
                      value={mayorPolicyDraft}
                      onChange={(e) => setMayorPolicyDraft(e.target.value as CityPolicyId)}
                      className="flex-1 px-2.5 py-1.5 rounded-xl border border-[#DFCDAE] bg-white text-xs font-bold"
                    >
                      {CITY_POLICIES.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nameTh}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleRunMayor}
                      className="game-btn-amber px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer shrink-0"
                    >
                      ลงสมัคร (-150🪙)
                    </button>
                  </div>
                </div>
              </div>

              {/* Property & Land Auctions */}
              <div className="game-card rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black flex items-center gap-1.5">
                  <Landmark className="w-4 h-4 text-sky-600" />
                  <span>ประมูลที่ดิน & อสังหาริมทรัพย์กลางของโรงเรียน</span>
                </h3>
                <p className="text-[11px] text-[#6E5C46]">
                  แข่งกันประมูลที่ดินแลนด์มาร์กทั้งห้อง ใครชนะเมื่อครบจำนวนรอบจะได้รับรายได้เข้าบริษัทอัตโนมัติทุกวัน
                </p>
                <div className="space-y-2.5">
                  {governance.auctions.map((lot) => {
                    const nextBid = lot.highestBidderId ? lot.currentBid + lot.minStep : lot.currentBid;
                    const wonByMe = lot.claimedByUserId === cityState.userId;
                    return (
                      <div key={lot.id} className="game-slot rounded-xl p-3 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-black">{lot.titleTh}</p>
                            <p className="text-[10px] font-bold text-sky-700">
                              {lot.districtTh} · รายได้ +{lot.dailyYieldCoins}🪙/วัน
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 text-[10px] font-black tabular-nums">
                            {lot.bidCount}/{lot.closesAfterBids} บิด
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6E5C46]">{lot.descTh}</p>
                        <div className="flex items-center justify-between pt-1">
                          <div className="text-[11px] font-bold">
                            ราคาปัจจุบัน: <span className="font-black text-amber-800">{lot.currentBid.toLocaleString()}🪙</span>
                            {lot.highestBidderNameTh && (
                              <span className="text-[#6E5C46]"> โดย {lot.highestBidderNameTh}</span>
                            )}
                          </div>
                          {lot.claimedByUserId ? (
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-black">
                              {wonByMe ? 'คุณครอบครองแล้ว!' : 'ปิดประมูลแล้ว'}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleBidAuction(lot.id)}
                              className="game-btn-sky px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
                            >
                              เสนอ {nextBid.toLocaleString()}🪙
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'court' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Multi-Round Trial & Lawyer Hiring */}
              <div className="game-card rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-violet-600" />
                  <span>ศาลจำลอง 3 ยก & ระบบว่าจ้างทนายความ</span>
                </h3>

                {cityState.activeTrial && !cityState.activeTrial.resolved ? (
                  <div className="game-slot rounded-2xl p-3 space-y-3 border-2 border-violet-300">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-violet-900">{cityState.activeTrial.titleTh}</span>
                      <span className="px-2 py-0.5 rounded-lg bg-violet-600 text-white text-[10px] font-black">
                        ยก {cityState.activeTrial.round}/3 · คะแนน {cityState.activeTrial.playerScore}:{cityState.activeTrial.opponentScore}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-[#6E5C46]">
                      เลือกกลยุทธ์ต่อสู้คดีในศาลรอบนี้:
                    </p>
                    <div className="grid grid-cols-1 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handlePlayTrialRound('present_evidence')}
                        className="game-btn-sky py-2 px-3 rounded-xl text-xs font-black text-left cursor-pointer"
                      >
                        1. ยื่นหลักฐานแชท/สลิปดิจิทัล (น้ำหนักหลักฐานสูง)
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlayTrialRound('cross_examine')}
                        className="game-btn-amber py-2 px-3 rounded-xl text-xs font-black text-left cursor-pointer"
                      >
                        2. ซักค้านจุดพิรุธพยานฝ่ายตรงข้าม (พลิกเกม)
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlayTrialRound('negotiate_settlement')}
                        className="game-btn-emerald py-2 px-3 rounded-xl text-xs font-black text-left cursor-pointer"
                      >
                        3. เจรจาประนีประนอม / ไกล่เกลี่ยในศาล (โอกาสสูง)
                      </button>
                    </div>
                    {cityState.activeTrial.history.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-[#E5D7BC]">
                        {cityState.activeTrial.history.map((h) => (
                          <p
                            key={h.round}
                            className={`text-[11px] font-bold ${h.wonRound ? 'text-emerald-700' : 'text-rose-700'}`}
                          >
                            {h.summaryTh}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cityState.activeTrial?.resolved && (
                      <div
                        className={`p-2.5 rounded-xl text-xs font-bold border ${
                          cityState.activeTrial.verdictWon
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                            : 'bg-amber-50 border-amber-300 text-amber-900'
                        }`}
                      >
                        คำพิพากษาล่าสุด ({cityState.activeTrial.titleTh}):{' '}
                        {cityState.activeTrial.verdictWon ? 'ชนะคดี!' : 'ศาลยกคำร้อง'}{' '}
                        ({cityState.activeTrial.playerScore}:{cityState.activeTrial.opponentScore})
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <p className="text-xs font-black text-[#5B4935]">1. เลือกทีมทนายความ:</p>
                      <div className="grid grid-cols-1 gap-1.5">
                        {LAWYER_TIERS.map((law) => (
                          <button
                            key={law.id}
                            type="button"
                            onClick={() => setSelectedLawyerId(law.id)}
                            className={`p-2.5 rounded-xl border text-left cursor-pointer transition ${
                              selectedLawyerId === law.id
                                ? 'bg-violet-50 border-violet-500'
                                : 'bg-white border-[#E5D7BC] hover:bg-amber-50'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-black">
                              <span>{law.nameTh}</span>
                              <span className="text-amber-800">{law.retainerFee}🪙</span>
                            </div>
                            <p className="text-[10px] text-[#6E5C46]">{law.descTh}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleStartTrial('criminal_defense')}
                        className="game-btn-sky py-2 px-3 rounded-xl text-xs font-black cursor-pointer"
                      >
                        ยื่นแก้ต่างคดีอาญา/ประกันตัว
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartTrial('civil_scam_sue')}
                        className="game-btn-amber py-2 px-3 rounded-xl text-xs font-black cursor-pointer"
                      >
                        ฟ้องยึดทรัพย์ Scammer ({(cityState.scamLossesTotal || 0).toLocaleString()}🪙)
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* P2P Fraud Disputes */}
              <div className="game-card rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>ฟ้องร้องกรณีถูกโกงในตลาด P2P</span>
                </h3>
                <div className="game-slot rounded-xl p-3 space-y-2">
                  <p className="text-xs font-black">ยื่นคำร้องข้อพิพาท P2P ใหม่</p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={disputeSeller}
                      onChange={(e) => setDisputeSeller(e.target.value)}
                      placeholder="ชื่อผู้ขายคู่กรณี..."
                      className="px-2.5 py-1.5 rounded-xl border border-[#DFCDAE] bg-white text-xs"
                    />
                    <input
                      type="number"
                      min={50}
                      max={2000}
                      value={disputeLoss}
                      onChange={(e) => setDisputeLoss(Number(e.target.value) || 150)}
                      placeholder="ยอดเสียหาย (🪙)"
                      className="px-2.5 py-1.5 rounded-xl border border-[#DFCDAE] bg-white text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={disputeTitle}
                    onChange={(e) => setDisputeTitle(e.target.value)}
                    placeholder="ชื่อรายการสินค้า P2P ที่มีปัญหา..."
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[#DFCDAE] bg-white text-xs"
                  />
                  <input
                    type="text"
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                    placeholder="รายละเอียดเหตุผลการฟ้องร้อง..."
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[#DFCDAE] bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleFileDispute}
                    className="game-btn-amber w-full py-1.5 rounded-xl text-xs font-black cursor-pointer"
                  >
                    บันทึกสำนวนฟ้องร้อง P2P
                  </button>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {governance.p2pDisputes.length === 0 ? (
                    <p className="text-[11px] text-[#6E5C46] text-center py-3">
                      ยังไม่มีสำนวนข้อพิพาทตลาด P2P ในโรงเรียน
                    </p>
                  ) : (
                    governance.p2pDisputes.map((d) => (
                      <div key={d.id} className="game-slot rounded-xl p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-black truncate">
                            {d.listingTitleTh} · <span className="text-rose-700">{d.claimedLossCoins}🪙</span>
                          </p>
                          <p className="text-[10px] text-[#6E5C46] truncate">
                            คู่กรณี: {d.accusedSellerNameTh} · {d.reasonTh}
                          </p>
                        </div>
                        {d.status === 'open' ? (
                          <button
                            type="button"
                            onClick={() => handleStartTrial('p2p_dispute', d)}
                            className="game-btn-sky px-2.5 py-1 rounded-xl text-[11px] font-black shrink-0 cursor-pointer"
                          >
                            ขึ้นศาลสู้คดี
                          </button>
                        ) : (
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-black shrink-0 ${
                              d.status === 'won' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {d.status === 'won' ? 'ชนะคดีคืนเงิน' : 'ปิดสำนวน'}
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'spy_coop' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Spy & Report Corrupt Classmates */}
              <div className="game-card rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-sky-600" />
                  <span>ส่งสายสืบตรวจสอบธุรกิจเพื่อน & แจ้งตำรวจนำจับ</span>
                </h3>
                <p className="text-[11px] text-[#6E5C46]">
                  ส่งสายสืบ (45🪙 / 8⚡) ตรวจดูค่าความร้อนบ่อนและเงินสีเทาของเพื่อนในโรงเรียน หากพบหลักฐานจริง แจ้งตำรวจรับรางวัลนำจับได้ทันที
                </p>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {classmateSnapshots.length === 0 ? (
                    <div className="game-slot rounded-xl p-3 text-xs text-[#6E5C46]">
                      ยังไม่มีเพื่อนร่วมโรงเรียนในห้องเข้าเล่น LifeTown 3D (เมื่อเพื่อนเข้าเมือง ข้อมูลจะซิงก์มาให้สืบสวนที่นี่อัตโนมัติ)
                    </div>
                  ) : (
                    classmateSnapshots.map((snap) => (
                      <div key={snap.userId} className="game-slot rounded-xl p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-black truncate">{snap.ownerNameTh || snap.userId}</p>
                          <p className="text-[10px] text-[#6E5C46] truncate">
                            วันที่ {snap.day} · หมายจับ ★{snap.wantedLevel} · Karma {snap.karmaPoints}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSpy(snap)}
                          className="game-btn-sky px-2.5 py-1 rounded-xl text-[11px] font-black shrink-0 cursor-pointer"
                        >
                          ส่งสายสืบ (-45🪙)
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Spy Intel Logs */}
                <div className="space-y-1.5 border-t border-[#E7D8BE] pt-2">
                  <p className="text-xs font-black text-[#5B4935]">แฟ้มข่าวกรองสายสืบ:</p>
                  {(cityState.spyLogs || []).length === 0 ? (
                    <p className="text-[11px] text-[#6E5C46]">ยังไม่มีประวัติการสืบสวน</p>
                  ) : (
                    (cityState.spyLogs || []).map((log) => (
                      <div key={log.id} className="game-slot rounded-xl p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-black truncate">{log.targetNameTh}</p>
                          <p className={`text-[10px] font-bold ${log.isCorrupt ? 'text-rose-700' : 'text-emerald-700'}`}>
                            {log.verdictTh}
                          </p>
                        </div>
                        {log.isCorrupt && !log.reported ? (
                          <button
                            type="button"
                            onClick={() => handleReportSpy(log.targetUserId)}
                            className="game-btn-amber px-2.5 py-1 rounded-xl text-[11px] font-black shrink-0 cursor-pointer"
                          >
                            แจ้งตำรวจรับรางวัล!
                          </button>
                        ) : log.reported ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black shrink-0">
                            รับรางวัลแล้ว
                          </span>
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Co-op Guild Team Missions */}
              <div className="game-card rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-600" />
                  <span>ภารกิจร่วมทีมกับเพื่อน (Co-op Guild & Patrol)</span>
                </h3>
                <input
                  type="text"
                  value={coopPartnerName}
                  onChange={(e) => setCoopPartnerName(e.target.value)}
                  placeholder="ชื่อเพื่อนร่วมทีมหรือชื่อทีมสหกรณ์..."
                  className="w-full px-3 py-1.5 rounded-xl border border-[#DFCDAE] bg-white text-xs font-semibold"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCoopMission('police_raid_coop')}
                    className="game-btn-sky p-3 rounded-xl text-left cursor-pointer space-y-1"
                  >
                    <p className="text-xs font-black">ภารกิจสายตรวจปราบแก๊ง (-20⚡)</p>
                    <p className="text-[10px] font-semibold">ลดความร้อนเมือง + แบ่งรางวัลสูงสุด 240🪙</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCoopMission('civic_trade_convoy')}
                    className="game-btn-emerald p-3 rounded-xl text-left cursor-pointer space-y-1"
                  >
                    <p className="text-xs font-black">ขบวนขนส่งสินค้าสหกรณ์ (-20⚡)</p>
                    <p className="text-[10px] font-semibold">ค้าขายร่วมทีม + รับส่วนแบ่งสูงสุด 210🪙</p>
                  </button>
                </div>

                <div className="space-y-1.5 border-t border-[#E7D8BE] pt-2 max-h-56 overflow-y-auto">
                  <p className="text-xs font-black text-[#5B4935]">บันทึกปฏิบัติการทีมล่าสุดของโรงเรียน:</p>
                  {governance.coopMissions.length === 0 ? (
                    <p className="text-[11px] text-[#6E5C46]">ยังไม่มีภารกิจร่วมทีม ลองเปิดภารกิจแรกเลย!</p>
                  ) : (
                    governance.coopMissions.map((m) => (
                      <div key={m.id} className="game-slot rounded-xl p-2 text-[11px]">
                        <span className="font-black text-[#2C2218]">{m.leaderNameTh}:</span> {m.summaryTh}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'seasons_ai' && (
            <div className="space-y-4">
              {/* Top Row: Real Academic Perks & Competitive Season */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Real Academic & Behavior Integration */}
                <div className="game-card rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-emerald-600" />
                      <span>สิทธิพิเศษจากผลการเรียน & พฤติกรรมจริง</span>
                    </h3>
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 text-[10px] font-black">
                      {academicPerks.tierLabelTh}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="game-slot rounded-xl p-2">
                      <p className="text-[10px] text-[#6E5C46]">GPAX</p>
                      <p className="text-sm font-black text-sky-800">{academicPerks.gpax.toFixed(2)}</p>
                    </div>
                    <div className="game-slot rounded-xl p-2">
                      <p className="text-[10px] text-[#6E5C46]">มาเรียน</p>
                      <p className="text-sm font-black text-emerald-800">{academicPerks.attendanceRate}%</p>
                    </div>
                    <div className="game-slot rounded-xl p-2">
                      <p className="text-[10px] text-[#6E5C46]">ลดดอกเบี้ย</p>
                      <p className="text-sm font-black text-amber-800">-{academicPerks.loanInterestDiscountPct}%</p>
                    </div>
                  </div>
                  {academicPerks.unlockedLicenseNamesTh.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {academicPerks.unlockedLicenseNamesTh.map((lic) => (
                        <span key={lic} className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 text-[10px] font-black">
                          ✓ {lic}
                        </span>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleClaimScholarship}
                    disabled={(cityState.lastScholarshipDay || 0) >= cityState.day}
                    className={`w-full py-2 rounded-xl text-xs font-black cursor-pointer ${
                      (cityState.lastScholarshipDay || 0) >= cityState.day
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : 'game-btn-emerald'
                    }`}
                  >
                    {(cityState.lastScholarshipDay || 0) >= cityState.day
                      ? `รับทุนวันนี้แล้ว (วันที่ ${cityState.day})`
                      : `รับทุนจากผลการเรียน +${academicPerks.dailyScholarshipCoins}🪙`}
                  </button>
                </div>

                {/* Competitive Seasons & Leaderboard */}
                <div className="game-card rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black flex items-center gap-1.5">
                      <Trophy className="w-4 h-4 text-amber-600" />
                      <span>{activeSeason.titleTh}</span>
                    </h3>
                    <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 text-[10px] font-black">
                      รางวัล +{activeSeason.rewardCoins}🪙
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6E5C46]">
                    เกณฑ์ปลดล็อก (ผ่านอย่างใดอย่างหนึ่ง): ทรัพย์สิน ≥ {activeSeason.targetWealthScore.toLocaleString()}🪙 · หรือ Cyber XP ≥ {activeSeason.targetCyberXp} · หรือ Karma ≥ {activeSeason.targetKarma}
                  </p>
                  <button
                    type="button"
                    onClick={handleClaimSeason}
                    disabled={(cityState.claimedSeasonMilestones || []).includes(activeSeason.id)}
                    className={`w-full py-2 rounded-xl text-xs font-black cursor-pointer ${
                      (cityState.claimedSeasonMilestones || []).includes(activeSeason.id)
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : 'game-btn-amber'
                    }`}
                  >
                    {(cityState.claimedSeasonMilestones || []).includes(activeSeason.id)
                      ? `พิชิต "${activeSeason.rewardTitleTh}" แล้ว!`
                      : `เคลมรางวัลฤดูกาล: ${activeSeason.rewardTitleTh}`}
                  </button>
                  <div className="space-y-1 max-h-28 overflow-y-auto pt-1 border-t border-[#E7D8BE]">
                    {schoolLeaderboard.slice(0, 4).map((row, idx) => (
                      <div key={row.userId} className="flex items-center justify-between text-[11px]">
                        <span className="font-black truncate">
                          #{idx + 1} {row.nameTh}
                        </span>
                        <span className="font-bold text-amber-800 tabular-nums">
                          {row.wealth.toLocaleString()}🪙 · Cyber {row.cyberXp}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Live AI Scammer Simulator Chat (Gemini) */}
              <div className="game-card rounded-2xl p-4 space-y-3 border-2 border-sky-300">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black">AI Scammer Sandbox — ฝึกจับพิรุธกลโกงออนไลน์แบบสด</h3>
                      <p className="text-[11px] text-[#6E5C46]">
                        ลองคุยโต้ตอบและจับผิด AI มิจฉาชีพเพื่อรับ Cyber Literacy XP ({cityState.cyberLiteracyXp || 0}) และเกราะป้องกันภัย
                      </p>
                    </div>
                  </div>
                  <select
                    value={aiScenarioId}
                    onChange={(e) => handleChangeScenario(e.target.value as CityAiScamScenarioId)}
                    className="px-2.5 py-1.5 rounded-xl border border-[#DFCDAE] bg-white text-xs font-black"
                  >
                    {SCENARIO_OPTIONS.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.labelTh}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2.5 max-h-60 overflow-y-auto">
                  {aiMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${msg.role === 'player' ? 'items-end' : 'items-start'} gap-1`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs font-semibold ${
                          msg.role === 'player'
                            ? 'bg-sky-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        {msg.text}
                      </div>
                      {msg.analysis && (
                        <div className="max-w-[90%] rounded-xl px-2.5 py-1.5 bg-amber-50 border border-amber-200 text-[10px] space-y-0.5 text-amber-950">
                          <div className="flex flex-wrap items-center gap-1.5 font-black">
                            <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                              กลโกง: {msg.analysis.scamTacticTag}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-900">
                              ความเท่าทัน: {msg.analysis.playerDetectionScore}/100
                            </span>
                            {msg.analysis.isScamExposed && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 flex items-center gap-0.5">
                                <ShieldCheck className="w-3 h-3" /> เปิดโปงมิจฉาชีพสำเร็จ!
                              </span>
                            )}
                          </div>
                          <p>
                            <span className="font-black">พิรุธที่ซ่อนอยู่:</span> {msg.analysis.hiddenRedFlagTh}
                          </p>
                          <p className="text-emerald-800 font-bold">
                            <Sparkles className="w-3 h-3 inline mr-0.5" />
                            คำแนะนำ Cyber Literacy: {msg.analysis.cyberTipTh}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                  {aiLoading && (
                    <div className="text-xs font-bold text-sky-700 animate-pulse">
                      AI กำลังตอบกลับและวิเคราะห์ทักษะความเท่าทัน...
                    </div>
                  )}
                </div>

                {aiError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
                    {aiError}
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {[
                    'ขอดูเลขหมายราชการ/ชื่อเต็มเพื่อโทรตรวจสอบสายด่วน 1441 ก่อน',
                    'ไม่ส่งรหัส OTP และไม่โอนเงินผ่านลิงก์แปลกปลอมเด็ดขาด ขอวางสายและบล็อก',
                    'ที่ไหนการันตีกำไร 35% ต่อสัปดาห์ไม่มีจริง เข้าข่ายแชร์ลูกโซ่',
                  ].map((quick) => (
                    <button
                      key={quick}
                      type="button"
                      disabled={aiLoading}
                      onClick={() => void handleSendAiTurn(quick)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#DFCDAE] hover:bg-amber-50 text-[10px] font-bold cursor-pointer"
                    >
                      {quick}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={aiDraft}
                    onChange={(e) => setAiDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleSendAiTurn();
                    }}
                    placeholder="พิมพ์คำตอบเพื่อจับพิรุธหรือปฏิเสธมิจฉาชีพ..."
                    className="flex-1 px-3 py-2 rounded-xl border border-[#DFCDAE] bg-white text-xs font-semibold"
                  />
                  <button
                    type="button"
                    disabled={aiLoading || !aiDraft.trim()}
                    onClick={() => void handleSendAiTurn()}
                    className="game-btn-sky px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ส่ง</span>
                  </button>
                </div>
              </div>

              {(cityState.cyberBadges || []).length > 0 && (
                <div className="game-slot rounded-xl p-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-black flex items-center gap-1 text-amber-900">
                    <Award className="w-3.5 h-3.5" /> ตราเกียรติยศไซเบอร์ & ฤดูกาล:
                  </span>
                  {(cityState.cyberBadges || []).map((b) => (
                    <span key={b} className="px-2 py-0.5 rounded-lg bg-amber-200/80 text-amber-950 text-[11px] font-black">
                      {b}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
