import React, { useState, useEffect } from 'react';
import { 
  Swords, 
  Trophy, 
  Upload, 
  Download, 
  Plus, 
  Sparkles, 
  Flame, 
  ShieldCheck, 
  Clock, 
  HelpCircle, 
  CheckCircle2, 
  XCircle, 
  ShoppingBag, 
  Coins, 
  Medal, 
  Search,
  Filter,
  Check,
  Zap,
  RotateCcw,
  BookOpen,
  Gamepad2,
  FlaskConical,
  ZoomIn,
  ZoomOut,
  ArrowLeft,
  Rocket,
  Grid2x2,
  SpellCheck2,
  GitBranch,
  LayoutGrid,
  Shield,
  Split,
  Timer,
  Award,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Bot,
  Play,
  Radio,
  Gift,
  Palette,
  ClipboardCheck,
  Compass,
  Building2,
  X,
} from 'lucide-react';
import eduArcadeHeroImg from '../assets/images/edu_arcade_hero_1795925992529.jpg';
import townMapImg from '../assets/images/life_city_town_map_1795925991544.jpg';
import spaceDioramaImg from '../assets/images/world_meteor_space_diorama_1795935055382.jpg';
import academyBoardImg from '../assets/images/world_memory_academy_table_1795935056208.jpg';
import skyLibraryImg from '../assets/images/world_word_library_sanctuary_1795935056175.jpg';
import clockworkTowerImg from '../assets/images/world_chronosort_clockwork_1795935056383.jpg';
import bossCitadelImg from '../assets/images/world_boss_citadel_arena_1795935056410.jpg';
import duelColosseumImg from '../assets/images/world_duel_colosseum_stage_1795935057569.jpg';
import featureEduArenaImg from '../assets/images/feature_eduarena_game_learning_1793951856246.jpg';
import featureSmartLmsImg from '../assets/images/feature_smart_lms_classroom_1793951856137.jpg';
import { QuizQuestion, PlayerScore, RewardItem, RewardRedemptionRequest, AuthUser, AppLanguage, SchoolFeatureFlags, GameControlId, Student } from '../types';
import { isGameEnabledByFeatureFlags } from '../lib/schoolFeatureFlags';
import { CityJobBoardAndQuestsWidget } from '../components/games/CityJobBoardAndQuestsWidget';
import type { CityDistrictId } from '../lib/lifeCityEngine';
import { BaseModal } from '../components/common/BaseModal';
import { COMPREHENSIVE_QUESTION_BANK } from '../data/examQuestionBanks';
import { EduBattleRoyale3DView } from './EduBattleRoyale3DView';
import { SubjectLabSimulationView } from './SubjectLabSimulationView';
import { LiveClassroomArenaView } from './LiveClassroomArenaView';
import { MeteorMathBlasterGame } from '../components/games/MeteorMathBlasterGame';
import { ConceptMatchBlitzGame } from '../components/games/ConceptMatchBlitzGame';
import { WordBuilderPuzzleGame } from '../components/games/WordBuilderPuzzleGame';
import { ChronoSortTowerGame } from '../components/games/ChronoSortTowerGame';
import {
  DAILY_ARCADE_MISSIONS,
  DailyArcadeMission,
  ArcadeMissionProgress,
  loadDailyArcadeMissions,
  incrementArcadeMissionProgress,
  claimArcadeMissionReward,
} from '../data/arcadeGamesData';
import { PagedList } from '../components/PagedList';
import {
  playHeavyImpactSound,
  playComboStreakSound,
  playGrandVictoryFanfare,
  playPowerupChimeSound,
} from '../lib/labSoundEffects';
import { getProfileFrame, triggerHaptic } from '../lib/arcadeStore';

export type EduGameSubTab =
  | 'hub'
  | 'live_room'
  | 'meteor_blaster'
  | 'concept_match'
  | 'word_builder'
  | 'chrono_sort'
  | 'battle_royale_3d'
  | 'subject_labs'
  | 'arena'
  | 'bank'
  | 'leaderboard'
  | 'shop';

interface EduBattleGameViewProps {
  questions: QuizQuestion[];
  playerScores: PlayerScore[];
  rewardItems: RewardItem[];
  rewardRedemptions?: RewardRedemptionRequest[];
  currentUser: AuthUser | null;
  schoolId?: string;
  students?: Student[];
  lang: AppLanguage;
  initialSubTab?: EduGameSubTab;
  isMobileMode?: boolean;
  featureFlags?: SchoolFeatureFlags;
  onGamePlayingChange?: (isPlaying: boolean) => void;
  onAddQuestion: (q: QuizQuestion) => void;
  onImportQuestions: (imported: QuizQuestion[]) => void;
  onEarnRewards: (userId: string, exp: number, gems: number, isWin: boolean) => void;
  onRedeemReward: (itemId: string, costGems: number) => void;
  onEquipCosmetic?: (payload: { frameId?: string; title?: string }) => void;
  onReviewRedemption?: (requestId: string, status: 'approved' | 'rejected', teacherNote?: string) => void;
  onCreateCustomReward?: (item: RewardItem) => void;
  onOpenCentralExamHub?: () => void;
  onOpenCareerQuest?: () => void;
  onOpenLifeCity?: (district?: CityDistrictId) => void;
  onOpenBossRaid?: () => void;
  onExit?: () => void;
}

const SUBTAB_TO_GAME_CONTROL: Partial<Record<EduGameSubTab, GameControlId>> = {
  live_room: 'live_room',
  meteor_blaster: 'meteor_blaster',
  concept_match: 'concept_match',
  word_builder: 'word_builder',
  chrono_sort: 'chrono_sort',
  arena: 'arena_1v1',
  battle_royale_3d: 'battle_royale_3d',
  subject_labs: 'subject_labs',
};

export const EduBattleGameView: React.FC<EduBattleGameViewProps> = ({
  questions,
  playerScores,
  rewardItems,
  rewardRedemptions = [],
  currentUser,
  schoolId,
  students = [],
  lang,
  initialSubTab,
  isMobileMode = false,
  featureFlags,
  onAddQuestion,
  onImportQuestions,
  onEarnRewards,
  onRedeemReward,
  onEquipCosmetic,
  onReviewRedemption,
  onCreateCustomReward,
  onGamePlayingChange,
  onOpenCentralExamHub,
  onOpenCareerQuest,
  onOpenLifeCity,
  onOpenBossRaid,
  onExit
}) => {
  const effectiveUserId = currentUser?.id || 'temp';
  const canManageBank =
    currentUser?.role === 'teacher' ||
    currentUser?.role === 'admin' ||
    currentUser?.role === 'super_admin';

  const [activeSubTab, setActiveSubTab] = useState<EduGameSubTab>(
    initialSubTab || 'hub'
  );
  const [hubCategory, setHubCategory] = useState<'all' | 'arcade' | 'battle' | 'lab'>('all');
  const [showMissionsDrawer, setShowMissionsDrawer] = useState(false);
  const [shopSection, setShopSection] = useState<'perks' | 'cosmetics' | 'history' | 'approvals'>('perks');
  const [showCreateRewardForm, setShowCreateRewardForm] = useState(false);
  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [newRewardDesc, setNewRewardDesc] = useState('');
  const [newRewardCost, setNewRewardCost] = useState(80);
  const [newRewardStock, setNewRewardStock] = useState(20);
  const [shopNotice, setShopNotice] = useState<string | null>(null);

  useEffect(() => {
    if (initialSubTab) {
      const mappedId = SUBTAB_TO_GAME_CONTROL[initialSubTab];
      if (!mappedId || isGameEnabledByFeatureFlags(mappedId, featureFlags, currentUser?.role)) {
        setActiveSubTab(initialSubTab);
      } else {
        setActiveSubTab('hub');
      }
    }
  }, [initialSubTab, featureFlags, currentUser?.role]);

  useEffect(() => {
    const mappedId = SUBTAB_TO_GAME_CONTROL[activeSubTab];
    if (mappedId && !isGameEnabledByFeatureFlags(mappedId, featureFlags, currentUser?.role)) {
      setBattleState('idle');
      setIs3DBattlePlaying(false);
      setActiveSubTab('hub');
    }
  }, [activeSubTab, featureFlags, currentUser?.role]);

  const handleBackFromGame = () => {
    setIs3DBattlePlaying(false);
    setBattleState('idle');
    if (isMobileMode && initialSubTab && initialSubTab !== 'hub' && onExit) {
      onExit();
      return;
    }
    setActiveSubTab('hub');
  };

  // Daily Arcade Missions Progress
  const [missionProgress, setMissionProgress] = useState<ArcadeMissionProgress>(() =>
    loadDailyArcadeMissions(effectiveUserId)
  );

  useEffect(() => {
    setMissionProgress(loadDailyArcadeMissions(effectiveUserId));
  }, [effectiveUserId]);

  const recordMissionProgress = (missionId: DailyArcadeMission['id'], delta = 1) => {
    setMissionProgress(incrementArcadeMissionProgress(effectiveUserId, missionId, delta));
  };

  const handleClaimMission = (mission: DailyArcadeMission) => {
    const count = missionProgress.counts[mission.id] || 0;
    const alreadyClaimed = missionProgress.claimed[mission.id];
    if (alreadyClaimed || count < mission.target) return;
    playPowerupChimeSound();
    setMissionProgress(claimArcadeMissionReward(effectiveUserId, mission.id));
    onEarnRewards(effectiveUserId, mission.rewardExp, mission.rewardGems, false);
  };

  const [examSource, setExamSource] = useState<'all' | 'teacher_created' | 'standard'>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [searchBankQuery, setSearchBankQuery] = useState('');

  // 1v1 Battle State & Tactical Lifelines
  const [battleState, setBattleState] = useState<'idle' | 'playing' | 'round_over' | 'finished'>('idle');
  const [lobbyStep, setLobbyStep] = useState<0 | 1>(0);
  const [is3DBattlePlaying, setIs3DBattlePlaying] = useState(false);
  const [showUtilitiesMenu, setShowUtilitiesMenu] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [playerHp, setPlayerHp] = useState(100);
  const [opponentHp, setOpponentHp] = useState(100);
  const [timer, setTimer] = useState(15);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [roundScore, setRoundScore] = useState(0);
  const [battleFeedback, setBattleFeedback] = useState<string | null>(null);
  const [arenaZoom, setArenaZoom] = useState<number>(1.0);
  const [fiftyFiftyLeft, setFiftyFiftyLeft] = useState(1);
  const [timeBoostLeft, setTimeBoostLeft] = useState(1);
  const [shieldCharges, setShieldCharges] = useState(1);
  const [shieldActive, setShieldActive] = useState(false);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);

  useEffect(() => {
    onGamePlayingChange?.(battleState === 'playing' || is3DBattlePlaying);
  }, [battleState, is3DBattlePlaying, onGamePlayingChange]);

  // New Question Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [questionFormStep, setQuestionFormStep] = useState<0 | 1>(0);
  const [newSubject, setNewSubject] = useState('คณิตศาสตร์ (Mathematics)');
  const [newGradeLevel, setNewGradeLevel] = useState('ม.6');
  const [newCategory, setNewCategory] = useState<'standard_exam' | 'onet' | 'general' | 'review' | 'exam'>('standard_exam');
  const [newQuestionTh, setNewQuestionTh] = useState('');
  const [newQuestionEn, setNewQuestionEn] = useState('');
  const [newOptions, setNewOptions] = useState(['', '', '', '']);
  const [newCorrectIndex, setNewCorrectIndex] = useState(0);
  const [newExplanationTh, setNewExplanationTh] = useState('');
  const [newPoints, setNewPoints] = useState(100);

  // Import State
  const [importNotification, setImportNotification] = useState<string | null>(null);

  // Combine real school questions + built-in curriculum bank so 1v1 Arena NEVER crashes on empty school bank
  const combinedQuestionPool: QuizQuestion[] = React.useMemo(() => {
    const seen = new Set<string>();
    const list: QuizQuestion[] = [];
    for (const q of [...questions, ...COMPREHENSIVE_QUESTION_BANK]) {
      if (q && q.id && !seen.has(q.id) && Array.isArray(q.options) && q.options.length >= 2) {
        seen.add(q.id);
        list.push(q);
      }
    }
    return list;
  }, [questions]);

  // Separate teacher-created/imported exams vs standard bank
  const teacherCreatedQuestions = questions.filter(
    q => q.id.startsWith('q-custom-') || q.id.startsWith('csv-') || q.category === 'exam'
  );

  // Active Questions for Battle (filtered by exam source & subject)
  const sourceFilteredQuestions =
    examSource === 'teacher_created'
      ? (teacherCreatedQuestions.length > 0 ? teacherCreatedQuestions : questions.length > 0 ? questions : combinedQuestionPool)
      : examSource === 'standard'
      ? combinedQuestionPool.filter(q => q.category === 'standard_exam' || q.category === 'onet')
      : combinedQuestionPool;

  const matchesSubjectFilter = (q: QuizQuestion, subjFilter: string) => {
    if (subjFilter === 'all') return true;
    if (subjFilter === 'ภาษาไทย') return q.strand === 'thai' || q.subject.includes('ไทย');
    if (subjFilter === 'คณิตศาสตร์') return q.strand === 'math' || q.subject.includes('คณิต');
    if (subjFilter === 'วิทยาศาสตร์') return q.strand === 'science_tech' || q.subject.includes('วิทย์') || q.subject.includes('คำนวณ') || q.subject.includes('ฟิสิกส์') || q.subject.includes('เคมี') || q.subject.includes('ชีว');
    if (subjFilter === 'สังคมศึกษา') return q.strand === 'social' || q.subject.includes('สังคม') || q.subject.includes('ประวัติ') || q.subject.includes('ภูมิศาสตร์');
    if (subjFilter === 'สุขศึกษา') return q.strand === 'health_pe' || q.subject.includes('สุข') || q.subject.includes('พลศึกษา') || q.subject.includes('ปฐมพยาบาล');
    if (subjFilter === 'ศิลปะ') return q.strand === 'arts' || q.subject.includes('ศิลป') || q.subject.includes('ดนตรี') || q.subject.includes('นาฏศิลป');
    if (subjFilter === 'การงานอาชีพ') return q.strand === 'career_tech' || q.subject.includes('การงาน') || q.subject.includes('อาชีพ');
    if (subjFilter === 'ภาษาอังกฤษ') return q.strand === 'foreign_lang' || q.subject.includes('อังกฤษ') || q.subject.includes('ภาษาต่างประเทศ');
    return q.subject.includes(subjFilter);
  };

  const subjectFilteredQuestions =
    selectedSubject === 'all'
      ? sourceFilteredQuestions
      : sourceFilteredQuestions.filter(q => matchesSubjectFilter(q, selectedSubject));

  const battleQuestions =
    subjectFilteredQuestions.length > 0
      ? subjectFilteredQuestions
      : sourceFilteredQuestions.length > 0
      ? sourceFilteredQuestions
      : combinedQuestionPool;
  const currentQ = battleQuestions[currentQuestionIndex % Math.max(1, battleQuestions.length)];

  // Synthesized Arcade Sound Effects
  const playArcadeSound = (freq: number, type: OscillatorType = 'sine', duration = 0.15) => {
    try {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxClass) return;
      const ctx = new AudioCtxClass();
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Audio context policy safe ignore
    }
  };

  // Battle Timer Countdown
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (battleState === 'playing' && timer > 0) {
      interval = setInterval(() => {
        setTimer(prev => {
          if (prev <= 4 && prev > 1) {
            playArcadeSound(440, 'triangle', 0.08);
          }
          return prev - 1;
        });
      }, 1000);
    } else if (battleState === 'playing' && timer === 0) {
      handleTimeOut();
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [battleState, timer]);

  const handleStartBattle = () => {
    if (battleQuestions.length === 0) return;
    playArcadeSound(523, 'triangle', 0.12);
    setTimeout(() => playArcadeSound(659, 'triangle', 0.12), 100);
    setTimeout(() => playArcadeSound(784, 'sine', 0.25), 200);
    setCurrentQuestionIndex(0);
    setPlayerHp(100);
    setOpponentHp(100);
    setTimer(15);
    setSelectedAnswer(null);
    setStreak(0);
    setRoundScore(0);
    setBattleFeedback(null);
    setFiftyFiftyLeft(1);
    setTimeBoostLeft(1);
    setShieldCharges(1);
    setShieldActive(false);
    setEliminatedIndices([]);
    setBattleState('playing');
  };

  const handleUseFiftyFifty = () => {
    if (!currentQ || battleState !== 'playing' || selectedAnswer !== null || fiftyFiftyLeft <= 0) return;
    const wrongIndices = currentQ.options
      .map((_, i) => i)
      .filter((i) => i !== currentQ.correctIndex && !eliminatedIndices.includes(i));
    const picked = wrongIndices.sort(() => Math.random() - 0.5).slice(0, 2);
    setEliminatedIndices(picked);
    setFiftyFiftyLeft((prev) => prev - 1);
    playPowerupChimeSound();
  };

  const handleUseTimeBoost = () => {
    if (battleState !== 'playing' || selectedAnswer !== null || timeBoostLeft <= 0) return;
    setTimer((prev) => prev + 7);
    setTimeBoostLeft((prev) => prev - 1);
    playPowerupChimeSound();
  };

  const handleUseShield = () => {
    if (battleState !== 'playing' || selectedAnswer !== null || shieldCharges <= 0 || shieldActive) return;
    setShieldActive(true);
    setShieldCharges((prev) => prev - 1);
    playPowerupChimeSound();
  };

  const handleTimeOut = () => {
    if (shieldActive) {
      playPowerupChimeSound();
      setShieldActive(false);
      setStreak(0);
      setBattleFeedback('🛡️ หมดเวลาแต่โล่กันดาเมจช่วยป้องกัน 25 HP ไว้ได้!');
      checkBattleEnd(playerHp, opponentHp);
      return;
    }
    playArcadeSound(180, 'sawtooth', 0.3);
    const newHp = Math.max(0, playerHp - 25);
    setPlayerHp(newHp);
    setStreak(0);
    setBattleFeedback('⏰ หมดเวลา! ได้รับดาเมจ 25 HP');
    checkBattleEnd(newHp, opponentHp);
  };

  const handleAnswer = (index: number) => {
    if (!currentQ || selectedAnswer !== null || battleState !== 'playing' || eliminatedIndices.includes(index)) return;
    setSelectedAnswer(index);

    const isCorrect = index === currentQ.correctIndex;
    if (isCorrect) {
      playHeavyImpactSound();
      playComboStreakSound(streak + 1);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([30, 40, 30]);
      }
      const timeBonus = timer * 5;
      const damage = 25 + streak * 5;
      const newOpponentHp = Math.max(0, opponentHp - damage);
      setOpponentHp(newOpponentHp);
      setStreak(prev => prev + 1);
      setRoundScore(prev => prev + currentQ.points + timeBonus);
      setBattleFeedback(`💥 คริติคอลสตริก! โจมตี +${damage} HP (โบนัสความเร็ว +${timeBonus})`);
      checkBattleEnd(playerHp, newOpponentHp);
    } else if (shieldActive) {
      playPowerupChimeSound();
      setShieldActive(false);
      setStreak(0);
      setBattleFeedback(`🛡️ โล่กันดาเมจทำงาน! ป้องกัน 20 HP สำเร็จ (เฉลยข้อ ${String.fromCharCode(65 + currentQ.correctIndex)}: ${currentQ.options[currentQ.correctIndex]})`);
      checkBattleEnd(playerHp, opponentHp);
    } else {
      playArcadeSound(200, 'sawtooth', 0.25);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(120);
      }
      const newPlayerHp = Math.max(0, playerHp - 20);
      setPlayerHp(newPlayerHp);
      setStreak(0);
      setBattleFeedback(`⚠️ ตอบผิด! เสีย 20 HP (เฉลยข้อ ${String.fromCharCode(65 + currentQ.correctIndex)}: ${currentQ.options[currentQ.correctIndex]})`);
      checkBattleEnd(newPlayerHp, opponentHp);
    }
  };

  const checkBattleEnd = (newPlayerHp: number, newOpponentHp: number) => {
    setTimeout(() => {
      if (newPlayerHp <= 0 || newOpponentHp <= 0 || currentQuestionIndex + 1 >= battleQuestions.length) {
        setBattleState('finished');
        const isWin = newOpponentHp <= 0 || (newPlayerHp > newOpponentHp);
        if (isWin) {
          playGrandVictoryFanfare();
        }
        const expGained = isWin ? 250 : 80;
        const gemsGained = isWin ? 30 : 10;
        onEarnRewards(effectiveUserId, expGained, gemsGained, isWin);
        recordMissionProgress('duel', 1);
      } else {
        setCurrentQuestionIndex(prev => prev + 1);
        setSelectedAnswer(null);
        setEliminatedIndices([]);
        setTimer(15);
        setBattleFeedback(null);
      }
    }, 1100);
  };

  // Export Question Bank as JSON
  const handleExportQuestionsJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(questions, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `EduVerse_QuestionBank_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Export Question Bank as CSV
  const handleExportQuestionsCSV = () => {
    const headers = ['id', 'subject', 'gradeLevel', 'category', 'questionTh', 'option1', 'option2', 'option3', 'option4', 'correctIndex', 'explanationTh', 'points'];
    const rows = questions.map(q => [
      q.id,
      `"${q.subject.replace(/"/g, '""')}"`,
      `"${q.gradeLevel.replace(/"/g, '""')}"`,
      q.category,
      `"${q.questionTh.replace(/"/g, '""')}"`,
      `"${(q.options[0] || '').replace(/"/g, '""')}"`,
      `"${(q.options[1] || '').replace(/"/g, '""')}"`,
      `"${(q.options[2] || '').replace(/"/g, '""')}"`,
      `"${(q.options[3] || '').replace(/"/g, '""')}"`,
      q.correctIndex,
      `"${(q.explanationTh || '').replace(/"/g, '""')}"`,
      q.points
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `EduVerse_Questions_O_NET_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  // Handle File Upload Import
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (file.name.endsWith('.json')) {
          const parsed = JSON.parse(text) as QuizQuestion[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            onImportQuestions(parsed);
            setImportNotification(`นำเข้าข้อสอบ JSON สำเร็จจำนวน ${parsed.length} ข้อ`);
          }
        } else if (file.name.endsWith('.csv')) {
          // Simple CSV parser
          const lines = text.split('\n').filter(l => l.trim().length > 0);
          if (lines.length > 1) {
            const parsedQuestions: QuizQuestion[] = [];
            for (let i = 1; i < lines.length; i++) {
              const cols = lines[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
              if (cols.length >= 8) {
                parsedQuestions.push({
                  id: `csv-${Date.now()}-${i}`,
                  subject: cols[1] || 'วิชาทั่วไป',
                  gradeLevel: cols[2] || 'ม.6',
                  category: (cols[3] as any) || 'standard_exam',
                  questionTh: cols[4] || '',
                  questionEn: cols[4] || '',
                  options: [cols[5] || 'ก', cols[6] || 'ข', cols[7] || 'ค', cols[8] || 'ง'],
                  correctIndex: parseInt(cols[9] || '0', 10) || 0,
                  explanationTh: cols[10] || 'คำอธิบายเฉลย',
                  points: 100
                });
              }
            }
            if (parsedQuestions.length > 0) {
              onImportQuestions(parsedQuestions);
              setImportNotification(`นำเข้าข้อสอบ CSV สำเร็จจำนวน ${parsedQuestions.length} ข้อ`);
            }
          }
        }
      } catch (err) {
        console.error('Import error:', err);
        setImportNotification('เกิดข้อผิดพลาดในการอ่านไฟล์ กรุณาตรวจสอบรูปแบบไฟล์ JSON/CSV');
      }
    };
    reader.readAsText(file);
    setTimeout(() => setImportNotification(null), 5000);
  };

  const handleSaveNewQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionTh.trim()) return;

    const newQ: QuizQuestion = {
      id: `q-custom-${Date.now()}`,
      subject: newSubject,
      gradeLevel: newGradeLevel,
      category: newCategory,
      questionTh: newQuestionTh,
      questionEn: newQuestionEn || newQuestionTh,
      options: newOptions,
      correctIndex: newCorrectIndex,
      explanationTh: newExplanationTh,
      points: newPoints
    };

    onAddQuestion(newQ);
    setShowAddModal(false);
    setQuestionFormStep(0);
    setNewQuestionTh('');
    setNewQuestionEn('');
    setNewOptions(['', '', '', '']);
    setNewExplanationTh('');
  };

  const filteredBank = questions.filter(q => {
    const matchesSubject = matchesSubjectFilter(q, selectedSubject);
    const matchesSearch = !searchBankQuery || 
      q.questionTh.toLowerCase().includes(searchBankQuery.toLowerCase()) || 
      q.subject.toLowerCase().includes(searchBankQuery.toLowerCase());
    return matchesSubject && matchesSearch;
  });

  // Current user's real player stats (zero fake numbers when starting fresh)
  const currentPlayerStats: PlayerScore = playerScores.find(p => p.userId === currentUser?.id) || {
    userId: currentUser?.id || 'temp',
    name: currentUser?.fullNameTh || currentUser?.fullNameEn || 'ผู้เล่น',
    role: currentUser?.role === 'teacher' ? 'teacher' : 'student',
    avatarUrl: currentUser?.avatarUrl || '',
    exp: 0,
    gems: 0,
    rankTitle: 'Rookie Explorer',
    battleWins: 0,
    streak: 0,
    dailyStreak: 0,
    equippedFrameId: 'frame-default',
    unlockedItemIds: [],
  };

  const currentFrame = getProfileFrame(currentPlayerStats.equippedFrameId);
  const pendingApprovalCount = rewardRedemptions.filter((r) => r.status === 'pending').length;
  const myRedemptions = rewardRedemptions.filter((r) => r.userId === effectiveUserId);

  const playerLevel = Math.floor(currentPlayerStats.exp / 500) + 1;
  const levelProgressPct = Math.round(((currentPlayerStats.exp % 500) / 500) * 100);

  const ARCADE_GAME_CARDS: {
    id: EduGameSubTab;
    category: 'arcade' | 'battle' | 'lab';
    titleTh: string;
    tagEn: string;
    descriptionTh: string;
    strandsTh: string;
    imageUrl: string;
    accentBg: string;
    accentText: string;
    accentBorder: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'meteor_blaster',
      category: 'arcade',
      titleTh: 'Meteor Math Blaster',
      tagEn: 'SPACE SHOOTER',
      descriptionTh: 'ยิงอุกกาบาตสมการคณิตและสูตรฟิสิกส์กลางอวกาศ พร้อมสกิล Freeze & Nova',
      strandsTh: 'คณิต · ฟิสิกส์',
      imageUrl: spaceDioramaImg,
      accentBg: 'bg-cyan-500/20 border border-cyan-400/35',
      accentText: 'text-cyan-300',
      accentBorder: 'hover:border-cyan-400/65 hover:shadow-[0_16px_36px_-12px_rgba(34,211,238,0.38)]',
      icon: Rocket,
    },
    {
      id: 'concept_match',
      category: 'arcade',
      titleTh: 'Match & Memory Blitz',
      tagEn: 'SPEED & MEMORY',
      descriptionTh: 'จับคู่ความรู้ความเร็วสูงและพลิกการ์ด 3 มิติ 12 ใบ ครบทุกกลุ่มสาระ',
      strandsTh: '8 กลุ่มสาระ',
      imageUrl: academyBoardImg,
      accentBg: 'bg-indigo-500/20 border border-indigo-400/35',
      accentText: 'text-indigo-300',
      accentBorder: 'hover:border-indigo-400/65 hover:shadow-[0_16px_36px_-12px_rgba(99,102,241,0.38)]',
      icon: Grid2x2,
    },
    {
      id: 'word_builder',
      category: 'arcade',
      titleTh: 'Word Builder Puzzle',
      tagEn: 'VOCAB TILES',
      descriptionTh: 'ต่อคำศัพท์สองภาษาบนแท่นหินวิหารลอยฟ้า พร้อมตัวช่วยเปิดตัวอักษร',
      strandsTh: 'อังกฤษ · วิทย์',
      imageUrl: skyLibraryImg,
      accentBg: 'bg-amber-500/20 border border-amber-400/35',
      accentText: 'text-amber-300',
      accentBorder: 'hover:border-amber-400/65 hover:shadow-[0_16px_36px_-12px_rgba(251,191,36,0.32)]',
      icon: SpellCheck2,
    },
    {
      id: 'chrono_sort',
      category: 'arcade',
      titleTh: 'ChronoSort Rush',
      tagEn: 'LOGIC & TIMELINE',
      descriptionTh: 'แยกหมวดสายพาน 3 มิติซ้าย-ขวา และเรียงลำดับบนหอคอยกลไกเวลา',
      strandsTh: 'ไทย · สังคม · โค้ด',
      imageUrl: clockworkTowerImg,
      accentBg: 'bg-emerald-500/20 border border-emerald-400/35',
      accentText: 'text-emerald-300',
      accentBorder: 'hover:border-emerald-400/65 hover:shadow-[0_16px_36px_-12px_rgba(16,185,129,0.38)]',
      icon: GitBranch,
    },
    {
      id: 'arena',
      category: 'battle',
      titleTh: '1v1 Speed Duel',
      tagEn: 'LIVE HP DUEL',
      descriptionTh: 'ดวลตอบคำถามบนโคลอสเซียมลอยฟ้า 15 วิ พร้อมตัวช่วย 50/50, +7s และโล่',
      strandsTh: `${combinedQuestionPool.length} ข้อสอบ`,
      imageUrl: duelColosseumImg,
      accentBg: 'bg-rose-500/20 border border-rose-400/35',
      accentText: 'text-rose-300',
      accentBorder: 'hover:border-rose-400/65 hover:shadow-[0_16px_36px_-12px_rgba(244,63,94,0.35)]',
      icon: Swords,
    },
    {
      id: 'battle_royale_3d',
      category: 'battle',
      titleTh: '3D Battle Royale',
      tagEn: '3D EXPLORE',
      descriptionTh: 'วิ่งสำรวจเกาะ 3 มิติ ล่าหีบความรู้และแอร์ดรอปคูณคะแนน 2 เท่า',
      strandsTh: '8 กลุ่มสาระ',
      imageUrl: featureEduArenaImg,
      accentBg: 'bg-violet-500/20 border border-violet-400/35',
      accentText: 'text-violet-300',
      accentBorder: 'hover:border-violet-400/65 hover:shadow-[0_16px_36px_-12px_rgba(139,92,246,0.38)]',
      icon: Gamepad2,
    },
    {
      id: 'subject_labs',
      category: 'lab',
      titleTh: 'Interactive Subject Labs',
      tagEn: '6D SIMULATION',
      descriptionTh: 'ทดลองผสมสารเคมี ยิงจรวดฟิสิกส์ ครัวไวยากรณ์ บล็อกโค้ด และแผนที่โลก',
      strandsTh: 'STEM · ภาษา · สังคม',
      imageUrl: featureSmartLmsImg,
      accentBg: 'bg-sky-500/20 border border-sky-400/35',
      accentText: 'text-sky-300',
      accentBorder: 'hover:border-sky-400/65 hover:shadow-[0_16px_36px_-12px_rgba(56,189,248,0.38)]',
      icon: FlaskConical,
    },
  ];

  const enabledArcadeGameCards = ARCADE_GAME_CARDS.filter((card) => {
    const controlId = SUBTAB_TO_GAME_CONTROL[card.id];
    return !controlId || isGameEnabledByFeatureFlags(controlId, featureFlags, currentUser?.role);
  });

  const isLiveRoomEnabled = isGameEnabledByFeatureFlags('live_room', featureFlags, currentUser?.role);

  const visibleGameCards =
    hubCategory === 'all'
      ? enabledArcadeGameCards
      : enabledArcadeGameCards.filter((c) => c.category === hubCategory);

  const missionTargetTabMap: Record<DailyArcadeMission['id'], EduGameSubTab> = {
    meteor: 'meteor_blaster',
    match: 'concept_match',
    word: 'word_builder',
    sort: 'chrono_sort',
    duel: 'arena',
  };

  const readyMissionCount = DAILY_ARCADE_MISSIONS.filter((m) => {
    const count = missionProgress.counts[m.id] || 0;
    return count >= m.target && !missionProgress.claimed[m.id];
  }).length;

  const completedMissionCount = DAILY_ARCADE_MISSIONS.filter(
    (m) => missionProgress.claimed[m.id]
  ).length;

  // Hide ALL outer chrome while inside any playable game so there is NEVER a double/triple header!
  const isInActiveGame =
    ['live_room', 'meteor_blaster', 'concept_match', 'word_builder', 'chrono_sort', 'battle_royale_3d', 'subject_labs'].includes(
      activeSubTab
    ) ||
    (activeSubTab === 'arena' && battleState === 'playing');

  return (
    <div className="w-full h-full min-h-0 flex flex-col overflow-hidden bg-[#070B14] bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.12),transparent_60%)] text-slate-100 select-none font-sans">
      {/* SINGLE CRISP SPATIAL TOP BAR (Only shown on Hub / 1v1 Lobby / Leaderboard / Shop / Bank) */}
      {!isInActiveGame && (
        <header className="shrink-0 h-14 px-3 sm:px-6 bg-[#070B14]/85 backdrop-blur-md border-b border-white/[0.08] flex items-center justify-between gap-2 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="min-h-[38px] px-3 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/[0.08] text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">ออก</span>
              </button>
            )}

            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/80 border border-white/[0.08] overflow-x-auto no-scrollbar">
              {[
                { id: 'hub' as const, label: 'เกม', icon: LayoutGrid },
                { id: 'leaderboard' as const, label: 'อันดับ', icon: Trophy },
                { id: 'shop' as const, label: 'แลกของ', icon: ShoppingBag },
                ...(canManageBank
                  ? [{ id: 'bank' as const, label: 'คลังข้อสอบ', icon: BookOpen }]
                  : []),
              ].map(({ id, label, icon: Icon }) => {
                const isActive = activeSubTab === id || (id === 'hub' && activeSubTab === 'arena');
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setBattleState('idle');
                      setActiveSubTab(id);
                    }}
                    className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 transition cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 tabular-nums">
            {(currentPlayerStats.dailyStreak || 0) > 0 && (
              <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/80 border border-white/[0.08] text-orange-400 text-xs font-semibold font-mono">
                <Flame className="w-3.5 h-3.5" />
                <span>{currentPlayerStats.dailyStreak} วัน</span>
              </div>
            )}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/80 border border-white/[0.08] text-indigo-300 text-xs font-semibold font-mono">
              <Zap className="w-3.5 h-3.5 text-indigo-400" />
              <span>{currentPlayerStats.exp.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/80 border border-white/[0.08] text-cyan-300 text-xs font-semibold font-mono">
              <Coins className="w-3.5 h-3.5 text-cyan-400" />
              <span>{currentPlayerStats.gems}</span>
            </div>
          </div>
        </header>
      )}

      {importNotification && !isInActiveGame && (
        <div className="shrink-0 mx-4 mt-2 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/12 text-emerald-300 border border-emerald-500/25 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{importNotification}</span>
        </div>
      )}

      {/* TAB: ARCADE STUDIO HUB */}
      {activeSubTab === 'hub' && (
        <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-5 sm:py-7">
          <div className="max-w-5xl mx-auto space-y-5">
            {/* Modern Illustrated Hero Showcase & Player Profile */}
            <section className="relative rounded-2xl overflow-hidden bg-slate-900 border border-white/[0.1] min-h-[180px] flex flex-col justify-end shadow-xl">
              <img
                src={eduArcadeHeroImg}
                alt={lang === 'th' ? 'ศูนย์รวมเกมการเรียนรู้สมัยใหม่' : 'EduVerse Game Studio'}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#070B14] via-[#070B14]/75 to-transparent"
              />
              <div className="relative z-10 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  {currentPlayerStats.avatarUrl ? (
                    <img
                      src={currentPlayerStats.avatarUrl}
                      alt={currentPlayerStats.name}
                      className={`w-14 h-14 rounded-2xl object-cover shrink-0 ${currentFrame.ringClass}`}
                    />
                  ) : (
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white font-bold text-base flex items-center justify-center shrink-0 ${currentFrame.ringClass}`}
                    >
                      Lv.{playerLevel}
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5">
                      <h1 className="text-base sm:text-xl font-bold tracking-tight text-white truncate">
                        {currentPlayerStats.name}
                      </h1>
                      <span className="text-xs font-mono font-semibold text-cyan-300 shrink-0 tabular-nums">
                        Lv.{playerLevel} · {currentPlayerStats.exp.toLocaleString()} XP
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-orange-400 shrink-0 tabular-nums">
                        <Flame className="w-3.5 h-3.5 shrink-0" />
                        <span>{currentPlayerStats.dailyStreak || 0} วันติด</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 max-w-xs">
                      <div className="flex-1 h-2 bg-slate-800/90 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-400 via-cyan-400 to-emerald-400 rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(4, levelProgressPct)}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-slate-300 shrink-0 tabular-nums">
                        {currentPlayerStats.equippedTitle || currentPlayerStats.rankTitle}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowMissionsDrawer((v) => !v)}
                    className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap ${
                      readyMissionCount > 0
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-400/60'
                        : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border-white/[0.12]'
                    }`}
                  >
                    <Award className="w-4 h-4" />
                    <span className="tabular-nums">
                      ภารกิจ ({completedMissionCount}/{DAILY_ARCADE_MISSIONS.length})
                    </span>
                    {showMissionsDrawer ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {onOpenCentralExamHub && canManageBank && (
                    <button
                      type="button"
                      onClick={onOpenCentralExamHub}
                      className="min-h-[38px] px-3.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-white/[0.12] text-indigo-300 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>ข้อสอบกลาง</span>
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Featured Life City & Community Sim Portal Card */}
            {onOpenLifeCity && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onOpenLifeCity();
                }}
                className="relative w-full rounded-2xl overflow-hidden bg-slate-900 border border-emerald-500/35 hover:border-emerald-400 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 transition-all active:scale-[0.99] cursor-pointer"
              >
                <img
                  src={townMapImg}
                  alt="เมืองจำลองชุมชน"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-20"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-[#071118]/95 via-[#071118]/85 to-transparent"
                />
                <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center shrink-0">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono font-semibold text-emerald-300 uppercase tracking-wider">
                      Life City Simulation · Open World
                    </p>
                    <h2 className="text-base sm:text-lg font-bold text-white tracking-tight mt-0.5">
                      เมืองจำลองชุมชน & ฟาร์มอาชีพ (ครบทุกสถานที่)
                    </h2>
                    <p className="text-xs text-slate-300 mt-0.5 line-clamp-1">
                      เลือกอาชีพที่ชอบ เยี่ยมสวน ร้านค้า บริษัท ตลาด ธนาคาร(กู้ยืม) โรงพยาบาล ตำรวจ วัด บ้าน & รถ EV
                    </p>
                  </div>
                </div>
                <span className="relative z-10 min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap">
                  <span>เข้าเมืองจำลอง</span>
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>
            )}

            {onOpenLifeCity && (
              <CityJobBoardAndQuestsWidget
                schoolId={schoolId || currentUser?.schoolId || 'default-school'}
                currentUser={currentUser}
                students={students}
                lang={lang}
                onEarnRewards={onEarnRewards}
                onOpenCityDistrict={(district) => onOpenLifeCity(district)}
              />
            )}

            {/* Collapsible Daily Missions Drawer */}
            {showMissionsDrawer && (
              <section className="rounded-2xl bg-slate-900/75 backdrop-blur-md border border-white/[0.08] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {DAILY_ARCADE_MISSIONS.map((mission) => {
                  const currentCount = missionProgress.counts[mission.id] || 0;
                  const clamped = Math.min(currentCount, mission.target);
                  const pct = Math.round((clamped / mission.target) * 100);
                  const isReady = currentCount >= mission.target;
                  const isClaimed = missionProgress.claimed[mission.id];

                  return (
                    <div
                      key={mission.id}
                      className="p-3.5 rounded-xl bg-slate-950/70 border border-white/[0.06] flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-100 leading-snug">
                            {mission.titleTh}
                          </span>
                          <span className="text-[11px] font-mono font-semibold text-indigo-300 shrink-0 tabular-nums">
                            {clamped}/{mission.target}
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isClaimed ? 'bg-emerald-400' : isReady ? 'bg-indigo-400' : 'bg-cyan-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-medium text-slate-400 tabular-nums">
                          +{mission.rewardExp} XP · +{mission.rewardGems}
                        </span>
                        {isClaimed ? (
                          <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                            <Check className="w-3 h-3" /> รับแล้ว
                          </span>
                        ) : isReady ? (
                          <button
                            type="button"
                            onClick={() => handleClaimMission(mission)}
                            className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold cursor-pointer transition"
                          >
                            รับรางวัล
                          </button>
                        ) : (() => {
                          const targetTab = missionTargetTabMap[mission.id];
                          const targetControl = SUBTAB_TO_GAME_CONTROL[targetTab];
                          const targetEnabled = !targetControl || isGameEnabledByFeatureFlags(targetControl, featureFlags, currentUser?.role);
                          return targetEnabled ? (
                            <button
                              type="button"
                              onClick={() => setActiveSubTab(targetTab)}
                              className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                            >
                              เล่นเลย
                            </button>
                          ) : (
                            <span className="text-[11px] font-medium text-slate-500">ปิดชั่วคราว</span>
                          );
                        })()}
                      </div>
                    </div>
                  );
                })}
              </section>
            )}

            {onOpenBossRaid && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onOpenBossRaid();
                }}
                className="relative w-full overflow-hidden p-4 sm:p-5 rounded-2xl bg-slate-900 border border-orange-500/35 hover:border-orange-400 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer shadow-lg"
              >
                <img
                  src={bossCitadelImg}
                  alt="ศึกปราบบอสทั้งห้องเรียน"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-30"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/80 to-orange-950/40"
                />
                <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-orange-500/20 border border-orange-400/40 text-orange-300 flex items-center justify-center shrink-0">
                    <Flame className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono font-semibold text-orange-300 uppercase tracking-wider">
                      Co-op Classroom Raid · Citadel Arena
                    </p>
                    <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                      ศึกปราบบอสทั้งห้องเรียน (Co-op Boss Raid)
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5 truncate">
                      รวมพลังเพื่อนทั้งห้องตอบคำถามทำคอมโบโจมตีบอสรับรางวัลเกียรติบัตร
                    </p>
                  </div>
                </div>
                <span className="relative z-10 min-h-[38px] px-4 rounded-xl bg-orange-600 hover:bg-orange-500 border-b-2 border-orange-800 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap">
                  <span>ลุยศึกบอส</span>
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>
            )}

            {/* Featured Real-Time 6-Digit PIN Classroom Arena Banner */}
            {isLiveRoomEnabled && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setActiveSubTab('live_room');
              }}
              className="w-full p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-indigo-950/60 via-slate-900/85 to-cyan-950/50 backdrop-blur-md border border-indigo-500/25 hover:border-cyan-400/50 hover:shadow-[0_12px_36px_-14px_rgba(34,211,238,0.28)] text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all active:scale-[0.99] cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-cyan-500/12 border border-cyan-400/25 text-cyan-400 flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-mono font-semibold text-cyan-400 uppercase tracking-wider">
                    Live Classroom · 6-Digit PIN
                  </p>
                  <h2 className="text-base sm:text-lg font-bold text-white tracking-tight mt-0.5">
                    ห้องแข่งสดทั้งห้อง (Quiz Race & Live Boss Raid)
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {canManageBank
                      ? 'เปิดห้องสร้างรหัส PIN 6 หลักขึ้นจอโปรเจกเตอร์ ให้นักเรียนแข่งตอบสดพร้อมกันทั้งห้อง'
                      : 'กรอกรหัส PIN 6 หลักจากหน้าจอคุณครู เพื่อแข่งความเร็วและร่วมตีบอสกับเพื่อนแบบเรียลไทม์'}
                  </p>
                </div>
              </div>
              <span className="min-h-[40px] px-4 rounded-xl bg-indigo-600 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 shrink-0">
                <span>{canManageBank ? 'เปิดห้อง / กรอก PIN' : 'กรอก PIN เข้าร่วม'}</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </button>
            )}

            {onOpenCareerQuest && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onOpenCareerQuest();
                }}
                className="w-full p-4 rounded-2xl bg-slate-900/75 backdrop-blur-md border border-white/[0.08] hover:border-indigo-400/50 hover:shadow-[0_12px_32px_-12px_rgba(99,102,241,0.3)] text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all active:scale-[0.99] cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-indigo-500/12 border border-indigo-400/25 text-indigo-300 flex items-center justify-center shrink-0">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono font-semibold text-indigo-300 uppercase tracking-wider">
                      Career Quest AI · RPG Path
                    </p>
                    <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                      {lang === 'th' ? 'เส้นทางสู่อาชีพในฝัน & Role-Play AI' : 'Career Quest AI & Role-Play'}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      {lang === 'th'
                        ? 'ทำควิซค้นหาตัวตน เช็กพลังความพร้อมจากเกรดจริง และเล่นภารกิจสะสม EXP'
                        : 'Discover your dream career, check real-grade readiness, and earn EXP'}
                    </p>
                  </div>
                </div>
                <span className="min-h-[38px] px-3.5 rounded-xl bg-slate-800 border border-white/[0.1] text-slate-100 font-semibold text-xs inline-flex items-center justify-center gap-1.5 shrink-0">
                  <span>{lang === 'th' ? 'เปิด Career Quest' : 'Open Career Quest'}</span>
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>
            )}

            {/* Category Filter Row */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {([
                { id: 'all', label: `ทั้งหมด (${enabledArcadeGameCards.length})` },
                { id: 'arcade', label: 'Arcade ไวๆ' },
                { id: 'battle', label: 'ดวล & 3D' },
                { id: 'lab', label: 'แล็บจำลอง' },
              ] as const).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setHubCategory(cat.id)}
                  className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold shrink-0 transition cursor-pointer ${
                    hubCategory === cat.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-900/75 border border-white/[0.08] text-slate-300 hover:text-white hover:border-white/20'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* 3D Dimensional World Portal Game Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
              {visibleGameCards.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setActiveSubTab(card.id)}
                    className={`group text-left rounded-2xl overflow-hidden bg-slate-900/90 border border-white/[0.1] border-b-4 border-b-slate-950 ${card.accentBorder} transition-all duration-200 hover:-translate-y-1 active:translate-y-0 flex flex-col justify-between cursor-pointer shadow-xl`}
                  >
                    {/* 16:9 Isometric / 3D Diorama World Preview */}
                    <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950">
                      <img
                        src={card.imageUrl}
                        alt={card.titleTh}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent"
                      />
                      <div className="absolute top-3 left-3 flex items-center gap-2">
                        <div
                          className={`w-9 h-9 rounded-xl backdrop-blur-md ${card.accentBg} ${card.accentText} flex items-center justify-center shrink-0 shadow-md`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                      </div>
                      <span className="absolute bottom-2.5 left-4 text-[10px] font-mono font-bold tracking-wider text-slate-200 uppercase">
                        {card.tagEn}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1">
                        <h3 className="text-base font-bold text-white tracking-tight group-hover:text-cyan-300 transition-colors">
                          {card.titleTh}
                        </h3>
                        <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                          {card.descriptionTh}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-slate-400">{card.strandsTh}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-100 group-hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0">
                          <span>เข้าเล่น</span>
                          <ChevronRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {visibleGameCards.length === 0 && (
              <div className="rounded-2xl border border-white/[0.08] bg-slate-900/65 p-6 text-center space-y-1.5">
                <p className="text-sm font-bold text-slate-200">
                  {enabledArcadeGameCards.length === 0
                    ? 'เกมในหมวดนี้ถูกปิดการใช้งานชั่วคราวโดยผู้ดูแลโรงเรียน'
                    : 'ไม่พบเกมในหมวดหมู่นี้ที่เปิดใช้งานอยู่'}
                </p>
                <p className="text-xs text-slate-400">
                  {enabledArcadeGameCards.length === 0
                    ? 'หากคุณเป็นผู้ดูแลระบบ สามารถเปิดใช้งานเกมได้ที่ ตั้งค่าระบบ → เปิด-ปิดเกมส์'
                    : 'ลองเลือกหมวดหมู่อื่นเพื่อเข้าเล่นเกมที่เปิดให้บริการ'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: REAL-TIME 6-DIGIT PIN LIVE CLASSROOM ARENA */}
      {activeSubTab === 'live_room' && (
        <div className="flex-1 min-h-0 w-full overflow-hidden">
          <LiveClassroomArenaView
            questions={questions}
            currentUser={currentUser}
            currentPlayerProfile={currentPlayerStats}
            lang={lang}
            onEarnRewards={onEarnRewards}
            onBack={handleBackFromGame}
          />
        </div>
      )}

      {/* TAB: METEOR EQUATION BLASTER */}
      {activeSubTab === 'meteor_blaster' && (
        <div className="flex-1 min-h-0 w-full overflow-hidden">
          <MeteorMathBlasterGame
            userId={effectiveUserId}
            onEarnRewards={onEarnRewards}
            onMissionProgress={(count) => recordMissionProgress('meteor', count)}
            onBack={handleBackFromGame}
          />
        </div>
      )}

      {/* TAB: 8-STRAND CONCEPT MATCH & MEMORY BLITZ */}
      {activeSubTab === 'concept_match' && (
        <div className="flex-1 min-h-0 w-full overflow-y-auto">
          <ConceptMatchBlitzGame
            userId={effectiveUserId}
            onEarnRewards={onEarnRewards}
            onMissionProgress={() => recordMissionProgress('match', 1)}
            onBack={handleBackFromGame}
          />
        </div>
      )}

      {/* TAB: BILINGUAL WORD BUILDER */}
      {activeSubTab === 'word_builder' && (
        <div className="flex-1 min-h-0 w-full overflow-y-auto">
          <WordBuilderPuzzleGame
            userId={effectiveUserId}
            onEarnRewards={onEarnRewards}
            onMissionProgress={(solvedCount) => recordMissionProgress('word', solvedCount)}
            onBack={handleBackFromGame}
          />
        </div>
      )}

      {/* TAB: CHRONOSORT & CONVEYOR LOGIC */}
      {activeSubTab === 'chrono_sort' && (
        <div className="flex-1 min-h-0 w-full overflow-y-auto">
          <ChronoSortTowerGame
            userId={effectiveUserId}
            onEarnRewards={onEarnRewards}
            onMissionProgress={() => recordMissionProgress('sort', 1)}
            onBack={handleBackFromGame}
          />
        </div>
      )}

      {/* TAB 0: 3D EduArena Battle Royale */}
      {activeSubTab === 'battle_royale_3d' && (
        <div className="flex-1 min-h-0 w-full overflow-hidden">
          <EduBattleRoyale3DView
            questions={questions}
            currentUser={currentUser}
            lang={lang}
            rewardItems={rewardItems}
            onEarnRewards={onEarnRewards}
            onGamePhaseChange={setIs3DBattlePlaying}
            onExit={handleBackFromGame}
          />
        </div>
      )}

      {/* TAB 0.5: Subject Labs Simulation */}
      {activeSubTab === 'subject_labs' && (
        <div className="flex-1 min-h-0 w-full overflow-hidden">
          <SubjectLabSimulationView
            currentUserRole={currentUser?.role}
            currentUserName={currentUser?.fullNameTh || currentUser?.fullNameEn || 'นักเรียน'}
            schoolId={currentUser?.schoolId}
            userId={currentUser?.id}
            studentId={currentUser?.studentRecordId}
            lang={lang}
            onEarnRewards={onEarnRewards}
            onBackToGames={handleBackFromGame}
          />
        </div>
      )}

      {/* TAB 1: 1v1 Speed Duel Sky-Colosseum Arena */}
      {activeSubTab === 'arena' && (
        <div className="relative w-full flex-1 min-h-0 flex flex-col overflow-y-auto bg-transparent">
          {/* Sky-Colosseum Diorama Backdrop */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 opacity-22">
            <img
              src={duelColosseumImg}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#070B14]/70 via-[#070B14]/85 to-[#070B14]" />
          </div>

          {/* PRE-BATTLE LOBBY */}
          {battleState === 'idle' && (
            <div className="relative z-10 w-full flex-1 min-h-0 flex flex-col p-3 sm:p-6 max-w-2xl mx-auto justify-start space-y-4">
              <div className="rounded-3xl bg-slate-950/92 backdrop-blur-md border border-amber-400/25 overflow-hidden shadow-2xl">
                {/* 3D Sky-Colosseum Diorama Stage Preview */}
                <div className="relative h-44 sm:h-48 overflow-hidden bg-gradient-to-br from-amber-900 via-slate-900 to-rose-950">
                  <img
                    src={duelColosseumImg}
                    alt="สังเวียนโคลอสเซียมลอยฟ้า 1v1"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent"
                  />
                  <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-amber-300">
                        Sky Colosseum · 1v1 Speed Duel
                      </p>
                      <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
                        {lang === 'th' ? 'ดวลตอบสด 1v1 โคลอสเซียมลอยฟ้า' : '1v1 Live Sky-Colosseum Duel'}
                      </h2>
                    </div>
                    <span className="text-xs font-mono font-semibold text-slate-200 tabular-nums shrink-0">
                      {battleQuestions.length} ข้อ
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                  {/* 3D Duel Pedestals VS Matchup */}
                  <div className="p-4 rounded-2xl bg-slate-900/90 border border-white/[0.08] flex items-center justify-between gap-2">
                    <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0 text-center">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-emerald-400/25 to-emerald-900/40 border-2 border-emerald-400/60 border-b-4 border-b-emerald-700 text-emerald-300 font-black text-sm flex items-center justify-center shadow-lg game-diorama-float">
                        YOU
                      </div>
                      <p className="text-xs font-semibold text-white truncate w-full">
                        {currentPlayerStats.name}
                      </p>
                      <span className="text-[11px] font-mono font-semibold text-emerald-400 tabular-nums">100 HP</span>
                    </div>

                    <div className="flex flex-col items-center shrink-0 px-2">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-indigo-500/35 to-slate-900 border border-indigo-400/50 border-b-2 text-indigo-200 font-black text-xs flex items-center justify-center shadow">
                        VS
                      </div>
                      <span className="text-[10px] font-mono text-slate-300 mt-1 tabular-nums">15s / ข้อ</span>
                    </div>

                    <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0 text-center">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-rose-500/25 to-rose-950/40 border-2 border-rose-400/60 border-b-4 border-b-rose-800 text-rose-300 flex items-center justify-center shadow-lg game-diorama-float">
                        <Bot className="w-6 h-6" />
                      </div>
                      <p className="text-xs font-semibold text-white truncate w-full">AI Speed Bot</p>
                      <span className="text-[11px] font-mono font-semibold text-rose-400 tabular-nums">100 HP</span>
                    </div>
                  </div>

                  {/* Exam Source (Only show toggle if school has custom questions) */}
                  {questions.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        ชุดข้อสอบ
                      </p>
                      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-900/90 border border-white/[0.08]">
                        {[
                          { id: 'all' as const, label: `ทั้งหมด (${combinedQuestionPool.length})` },
                          {
                            id: 'teacher_created' as const,
                            label: `ข้อสอบครู (${teacherCreatedQuestions.length || questions.length})`,
                          },
                          { id: 'standard' as const, label: 'ข้อสอบกลาง' },
                        ].map((src) => (
                          <button
                            key={src.id}
                            type="button"
                            onClick={() => {
                              setExamSource(src.id);
                              setCurrentQuestionIndex(0);
                            }}
                            className={`min-h-[36px] px-2 rounded-lg text-xs font-semibold transition cursor-pointer truncate ${
                              examSource === src.id
                                ? 'bg-indigo-600 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {src.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Subject Filter */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      หมวดวิชา
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'all', label: 'ทั้ง 8 สาระ' },
                        { id: 'ภาษาไทย', label: 'ไทย' },
                        { id: 'คณิตศาสตร์', label: 'คณิต' },
                        { id: 'วิทยาศาสตร์', label: 'วิทย์/AI' },
                        { id: 'สังคมศึกษา', label: 'สังคม' },
                        { id: 'สุขศึกษา', label: 'สุขศึกษา' },
                        { id: 'ศิลปะ', label: 'ศิลปะ' },
                        { id: 'การงานอาชีพ', label: 'การงาน' },
                        { id: 'ภาษาอังกฤษ', label: 'อังกฤษ' },
                      ].map((subj) => (
                        <button
                          key={subj.id}
                          type="button"
                          onClick={() => {
                            setSelectedSubject(subj.id);
                            setCurrentQuestionIndex(0);
                          }}
                          className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                            selectedSubject === subj.id
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-900/90 border border-white/[0.08] text-slate-300 hover:text-white hover:border-white/20'
                          }`}
                        >
                          {subj.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Primary Start CTA */}
                  <button
                    type="button"
                    onClick={handleStartBattle}
                    disabled={battleQuestions.length === 0}
                    className="w-full min-h-[50px] rounded-2xl bg-indigo-600 hover:bg-indigo-500 border-b-4 border-indigo-800 active:border-b-0 active:translate-y-[3px] disabled:opacity-50 text-white font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>เข้าสังเวียนดวล 1v1</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ACTIVE BATTLE PLAYING SCREEN */}
          {battleState === 'playing' && currentQ && (
            <div className="relative z-10 flex-1 min-h-0 flex flex-col max-w-3xl mx-auto w-full px-3 sm:px-5 py-4 space-y-3.5 overflow-y-auto">
              {/* Single Compact Match HUD */}
              <div className="flex items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setBattleState('idle')}
                  className="min-h-[38px] px-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/[0.1] border-b-2 text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>ออก</span>
                </button>

                <div
                  className={`min-h-[38px] px-3.5 rounded-xl border border-b-2 font-mono font-bold text-sm flex items-center gap-1.5 tabular-nums ${
                    timer <= 5
                      ? 'bg-rose-500/25 border-rose-500/70 text-rose-200'
                      : 'bg-slate-900/90 border-white/[0.1] text-cyan-300'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>00:{timer < 10 ? `0${timer}` : timer}</span>
                </div>

                <div className="min-h-[38px] px-3.5 rounded-xl bg-slate-900/90 border border-white/[0.1] border-b-2 text-xs font-mono font-bold text-indigo-300 flex items-center gap-2 tabular-nums">
                  {streak > 1 && (
                    <span className="flex items-center gap-0.5 text-orange-400">
                      <Flame className="w-3.5 h-3.5" />
                      {streak}x
                    </span>
                  )}
                  <span>{roundScore} pts</span>
                </div>
              </div>

              {/* Compact 3D Colosseum VS Diorama Stage Strip */}
              <div className="relative rounded-3xl overflow-hidden border border-amber-400/25 bg-slate-950 p-3.5 sm:p-4 shadow-xl shrink-0">
                <img
                  src={duelColosseumImg}
                  alt="สังเวียนโคลอสเซียม"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-40"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-emerald-950/75 via-slate-950/60 to-rose-950/75"
                />
                <div className="relative z-10 grid grid-cols-2 gap-3 items-center">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-10 h-10 rounded-xl bg-emerald-500/25 border-2 ${
                          shieldActive ? 'border-cyan-300 ring-2 ring-cyan-400/60' : 'border-emerald-400/70'
                        } text-emerald-200 font-black text-xs flex items-center justify-center shrink-0`}
                      >
                        YOU
                      </div>
                      <div className="min-w-0 flex-1 tabular-nums">
                        <div className="text-xs font-bold text-white truncate">{currentPlayerStats.name}</div>
                        <div className="text-[11px] font-mono font-bold text-emerald-300">{playerHp} HP</div>
                      </div>
                    </div>
                    <div className="h-2.5 w-full bg-slate-950/90 rounded-full overflow-hidden border border-white/15">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(0, playerHp)}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-end gap-2.5 text-right">
                      <div className="min-w-0 flex-1 tabular-nums">
                        <div className="text-xs font-bold text-white truncate">AI Speed Bot</div>
                        <div className="text-[11px] font-mono font-bold text-rose-300">{opponentHp} HP</div>
                      </div>
                      <div
                        className={`w-10 h-10 rounded-xl bg-rose-500/25 border-2 border-rose-400/70 text-rose-200 flex items-center justify-center shrink-0 transition-transform ${
                          selectedAnswer !== null && selectedAnswer === currentQ.correctIndex ? 'scale-90 brightness-125' : ''
                        }`}
                      >
                        <Bot className="w-5 h-5" />
                      </div>
                    </div>
                    <div className="h-2.5 w-full bg-slate-950/90 rounded-full overflow-hidden border border-white/15">
                      <div
                        className="h-full bg-gradient-to-r from-rose-500 to-orange-400 rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(0, opponentHp)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Question Card */}
              <div className="rounded-3xl bg-slate-900/90 backdrop-blur-md border border-white/[0.12] p-5 sm:p-6 space-y-2.5 text-center shrink-0 shadow-xl">
                <p className="text-[11px] font-mono font-medium text-indigo-300 tabular-nums">
                  ข้อ {currentQuestionIndex + 1}/{battleQuestions.length} · {currentQ.subject}
                </p>
                <h3 className="text-base sm:text-lg font-bold text-white leading-relaxed break-words">
                  {currentQ.questionTh}
                </h3>
                {battleFeedback && (
                  <div className="pt-2.5 border-t border-white/[0.08] space-y-1">
                    <p className="font-semibold text-xs text-cyan-300">{battleFeedback}</p>
                    {currentQ.explanationTh && (
                      <p className="text-[11px] text-slate-300 leading-snug">{currentQ.explanationTh}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Lifelines */}
              <div className="grid grid-cols-3 gap-2 shrink-0">
                <button
                  type="button"
                  disabled={fiftyFiftyLeft <= 0 || selectedAnswer !== null}
                  onClick={handleUseFiftyFifty}
                  className={`min-h-[42px] px-2 rounded-xl border border-b-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                    fiftyFiftyLeft > 0 && selectedAnswer === null
                      ? 'bg-slate-900/90 hover:bg-slate-800 border-cyan-500/40 text-cyan-300'
                      : 'bg-slate-950/60 border-white/[0.04] text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <Split className="w-3.5 h-3.5" />
                  <span className="tabular-nums">50/50 ({fiftyFiftyLeft})</span>
                </button>

                <button
                  type="button"
                  disabled={timeBoostLeft <= 0 || selectedAnswer !== null}
                  onClick={handleUseTimeBoost}
                  className={`min-h-[42px] px-2 rounded-xl border border-b-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                    timeBoostLeft > 0 && selectedAnswer === null
                      ? 'bg-slate-900/90 hover:bg-slate-800 border-indigo-500/40 text-indigo-300'
                      : 'bg-slate-950/60 border-white/[0.04] text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span className="tabular-nums">+7 วิ ({timeBoostLeft})</span>
                </button>

                <button
                  type="button"
                  disabled={shieldCharges <= 0 || shieldActive || selectedAnswer !== null}
                  onClick={handleUseShield}
                  className={`min-h-[42px] px-2 rounded-xl border border-b-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                    shieldActive
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : shieldCharges > 0 && selectedAnswer === null
                      ? 'bg-slate-900/90 hover:bg-slate-800 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-950/60 border-white/[0.04] text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span className="tabular-nums">{shieldActive ? 'โล่ทำงาน' : `โล่ (${shieldCharges})`}</span>
                </button>
              </div>

              {/* 4 Extruded 3D Tactile Answer Pads */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 shrink-0">
                {currentQ.options.map((opt, idx) => {
                  const letters = ['A', 'B', 'C', 'D'];
                  const isEliminated = eliminatedIndices.includes(idx);

                  let btnStyle =
                    'bg-slate-900/95 hover:bg-slate-800 border-white/[0.12] border-b-4 border-b-slate-950 hover:border-indigo-400/60 text-slate-100 active:border-b active:translate-y-[3px]';
                  if (isEliminated && selectedAnswer === null) {
                    btnStyle =
                      'bg-slate-950/60 border-white/[0.04] text-slate-600 line-through opacity-40 cursor-not-allowed';
                  } else if (selectedAnswer !== null) {
                    if (idx === currentQ.correctIndex) {
                      btnStyle = 'bg-emerald-600/25 border-emerald-400 border-b-4 border-b-emerald-700 text-emerald-100 font-bold';
                    } else if (idx === selectedAnswer) {
                      btnStyle = 'bg-rose-600/25 border-rose-500 border-b-4 border-b-rose-800 text-rose-100 font-semibold';
                    } else {
                      btnStyle = 'bg-slate-950/60 border-white/[0.05] text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={selectedAnswer !== null || isEliminated}
                      onClick={() => handleAnswer(idx)}
                      className={`min-h-[58px] px-3.5 py-3 rounded-2xl border text-left text-sm font-semibold transition flex items-center gap-3 cursor-pointer shadow-md ${btnStyle}`}
                    >
                      <span className="w-8 h-8 rounded-xl bg-slate-950/90 border border-white/[0.12] border-b-2 flex items-center justify-center shrink-0 text-xs font-bold font-mono text-indigo-300">
                        {letters[idx] || idx + 1}
                      </span>
                      <span className="flex-1 leading-snug break-words">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* BATTLE FINISHED SCREEN */}
          {battleState === 'finished' && (
            <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-4 max-w-sm mx-auto text-center space-y-5">
              <div
                className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center border ${
                  playerHp > opponentHp
                    ? 'bg-indigo-600/20 border-indigo-400/50 text-indigo-300'
                    : 'bg-slate-800 border-white/[0.08] text-slate-300'
                }`}
              >
                {playerHp > opponentHp ? (
                  <Trophy className="w-8 h-8" />
                ) : (
                  <RotateCcw className="w-8 h-8" />
                )}
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-bold text-white">
                  {playerHp > opponentHp ? 'ชนะการดวล 1v1!' : 'จบการดวลรอบนี้'}
                </h3>
                <p className="text-xs text-slate-400 tabular-nums">
                  คะแนนรอบนี้ {roundScore.toLocaleString()} pts
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-900/80 border border-white/[0.08] w-full tabular-nums">
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase block">EXP</span>
                  <div className="text-lg font-bold font-mono text-indigo-300">
                    +{playerHp > opponentHp ? 250 : 80}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase block">GEMS</span>
                  <div className="text-lg font-bold font-mono text-cyan-400">
                    +{playerHp > opponentHp ? 30 : 10}
                  </div>
                </div>
              </div>

              <div className="w-full space-y-2">
                <button
                  type="button"
                  onClick={handleStartBattle}
                  className="w-full min-h-[46px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition cursor-pointer active:scale-95 flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>ดวลใหม่อีกรอบ</span>
                </button>
                <button
                  type="button"
                  onClick={handleBackFromGame}
                  className="w-full min-h-[42px] rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/[0.08] text-slate-300 font-semibold text-xs transition cursor-pointer"
                >
                  กลับหน้าเกม
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Question Bank Management (คลังข้อสอบ & Import/Export) */}
      {activeSubTab === 'bank' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-6">
          <div className="max-w-7xl mx-auto space-y-5">
          {/* Controls Bar: Import / Export / Add */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/75 backdrop-blur-md border border-white/[0.08]">
            {/* Search and Subject Filter */}
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative min-w-[200px] flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={lang === 'th' ? 'ค้นหาโจทย์ หรือวิชา...' : 'Search questions or subject...'}
                  value={searchBankQuery}
                  onChange={(e) => setSearchBankQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-950/70 border border-white/[0.08] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-950/70 border border-white/[0.08] text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="all">ทุกกลุ่มสาระฯ (ทั้ง 8 สาระ)</option>
                <option value="ภาษาไทย">1. ภาษาไทย</option>
                <option value="คณิตศาสตร์">2. คณิตศาสตร์</option>
                <option value="วิทยาศาสตร์">3. วิทยาศาสตร์และเทคโนโลยี</option>
                <option value="สังคมศึกษา">4. สังคมศึกษา ศาสนา และวัฒนธรรม</option>
                <option value="สุขศึกษา">5. สุขศึกษาและพลศึกษา</option>
                <option value="ศิลปะ">6. ศิลปะ (ทัศนศิลป์ ดนตรี นาฏศิลป์)</option>
                <option value="การงานอาชีพ">7. การงานอาชีพ</option>
                <option value="ภาษาอังกฤษ">8. ภาษาต่างประเทศ (English)</option>
              </select>
            </div>

            {/* Action Buttons: Central Hub / Import / Export / Add Question */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onOpenCentralExamHub && (currentUser?.role === 'admin' || currentUser?.role === 'teacher' || currentUser?.role === 'super_admin') && (
                <button
                  type="button"
                  onClick={onOpenCentralExamHub}
                  className="px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{lang === 'th' ? 'คลังข้อสอบกลาง 8 สาระ' : 'Central Exam Hub'}</span>
                </button>
              )}
              {/* Import Button */}
              <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-slate-950/70 hover:bg-slate-800 border border-white/[0.08] text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-all">
                <Upload className="w-3.5 h-3.5 text-indigo-400" />
                <span>{lang === 'th' ? 'นำเข้า (JSON/CSV)' : 'Import'}</span>
                <input
                  type="file"
                  accept=".json,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {/* Export JSON */}
              <button
                onClick={handleExportQuestionsJSON}
                className="px-3.5 py-2 rounded-xl bg-slate-950/70 hover:bg-slate-800 border border-white/[0.08] text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-all cursor-pointer"
                title="Export Question Bank as JSON"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>JSON</span>
              </button>

              {/* Export CSV */}
              <button
                onClick={handleExportQuestionsCSV}
                className="px-3.5 py-2 rounded-xl bg-slate-950/70 hover:bg-slate-800 border border-white/[0.08] text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-all cursor-pointer"
                title="Export Question Bank as CSV (Excel)"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>CSV</span>
              </button>

              {/* Add Question Button */}
              <button
                onClick={() => {
                  setQuestionFormStep(0);
                  setShowAddModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{lang === 'th' ? 'เพิ่มข้อสอบใหม่' : 'Add Question'}</span>
              </button>
            </div>
          </div>

          {/* Question List Cards */}
          <div>
            <PagedList items={filteredBank} pageSize={6} renderItem={(q, idx) => (
              <div
                key={q.id}
                className="p-5 rounded-2xl bg-slate-900/75 backdrop-blur-md border border-white/[0.08] hover:border-indigo-400/35 transition-all space-y-3 text-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-indigo-500/15 text-indigo-300 border border-indigo-400/25">
                      {q.subject}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-950/70 border border-white/[0.06] text-slate-300">
                      {q.gradeLevel}
                    </span>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-cyan-500/12 text-cyan-300 border border-cyan-400/20 font-semibold">
                      {q.category}
                    </span>
                  </div>

                  <div className="text-xs text-emerald-400 font-semibold font-mono tabular-nums shrink-0">
                    +{q.points} แต้ม
                  </div>
                </div>

                <h4 className="text-sm sm:text-base font-semibold text-white">
                  {idx + 1}. {q.questionTh}
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {q.options.map((opt, oIdx) => (
                    <div
                      key={oIdx}
                      className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                        oIdx === q.correctIndex
                          ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-200 font-semibold'
                          : 'bg-slate-950/60 border-white/[0.06] text-slate-300'
                      }`}
                    >
                      <span className="w-5 h-5 rounded bg-slate-900 border border-white/[0.08] flex items-center justify-center text-[10px] font-mono font-bold text-slate-200 shrink-0">
                        {String.fromCharCode(65 + oIdx)}
                      </span>
                      <span>{opt}</span>
                      {oIdx === q.correctIndex && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 ml-auto shrink-0" />
                      )}
                    </div>
                  ))}
                </div>

                <div className="text-[11px] text-slate-300 pt-2 border-t border-white/[0.06] flex items-start gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                  <span><strong className="text-white font-semibold">เฉลยและเหตุผล:</strong> {q.explanationTh}</span>
                </div>
              </div>
            )} />
          </div>
          </div>
        </div>
      )}

      {/* TAB 3: Real School Leaderboard with Frames, Titles & Daily Streaks */}
      {activeSubTab === 'leaderboard' && (
        <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-5 sm:py-7">
          <div className="max-w-4xl mx-auto space-y-4">
            {playerScores.length === 0 ? (
              <div className="rounded-2xl bg-slate-900/75 backdrop-blur-md border border-white/[0.08] p-8 text-center space-y-2">
                <Trophy className="w-8 h-8 text-indigo-400 mx-auto" />
                <h3 className="text-sm font-bold text-white">ยังไม่มีคะแนนในตารางอันดับโรงเรียน</h3>
                <p className="text-xs text-slate-400">
                  เริ่มเล่นเกมหรือเข้าร่วมห้องแข่งสด 6 หลักเพื่อสะสม EXP และบันทึกสถิติจริงลงระบบ
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {playerScores.slice(0, 3).map((player, idx) => {
                    const pFrame = getProfileFrame(player.equippedFrameId);
                    return (
                      <div
                        key={player.userId}
                        className={`rounded-2xl p-4 border text-center space-y-2.5 bg-slate-900/75 backdrop-blur-md ${
                          idx === 0
                            ? 'border-indigo-400/50 shadow-[0_8px_28px_-10px_rgba(99,102,241,0.35)]'
                            : 'border-white/[0.08]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-mono font-bold">
                          <span className={idx === 0 ? 'text-cyan-400' : 'text-slate-400'}>
                            #{idx + 1}
                          </span>
                          <span className="text-indigo-300 tabular-nums">
                            {player.exp.toLocaleString()} XP
                          </span>
                        </div>
                        {player.avatarUrl ? (
                          <img
                            src={player.avatarUrl}
                            alt={player.name}
                            className={`w-14 h-14 rounded-2xl object-cover mx-auto ${pFrame.ringClass}`}
                          />
                        ) : (
                          <div
                            className={`w-14 h-14 rounded-2xl bg-slate-800 text-sm font-bold text-white flex items-center justify-center mx-auto ${pFrame.ringClass}`}
                          >
                            {player.name.slice(0, 2)}
                          </div>
                        )}
                        <div>
                          <h4 className="text-sm font-semibold text-white truncate">{player.name}</h4>
                          <p className={`text-[11px] font-medium truncate ${pFrame.badgeTextClass}`}>
                            {player.equippedTitle || player.rankTitle}
                          </p>
                          {(player.dailyStreak || 0) > 0 && (
                            <p className="text-[11px] font-mono text-orange-400 mt-1 tabular-nums inline-flex items-center justify-center gap-1">
                              <Flame className="w-3 h-3 shrink-0" />
                              <span>สตรีค {player.dailyStreak} วันติด</span>
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-2xl bg-slate-900/75 backdrop-blur-md border border-white/[0.08] overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between font-semibold text-xs text-slate-400 uppercase tracking-wider">
                    <span>ตารางอันดับจริงของโรงเรียน</span>
                    <span className="font-mono text-slate-300 tabular-nums">
                      {playerScores.length} คน
                    </span>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {playerScores.map((p, rank) => {
                      const pFrame = getProfileFrame(p.equippedFrameId);
                      const isMe = p.userId === currentUser?.id;
                      return (
                        <div
                          key={p.userId}
                          className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                            isMe ? 'bg-indigo-500/10' : 'hover:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-6 font-mono font-bold text-xs text-slate-400 shrink-0 tabular-nums">
                              #{rank + 1}
                            </span>
                            {p.avatarUrl ? (
                              <img
                                src={p.avatarUrl}
                                alt={p.name}
                                className={`w-9 h-9 rounded-xl object-cover shrink-0 ${pFrame.ringClass}`}
                              />
                            ) : (
                              <div
                                className={`w-9 h-9 rounded-xl bg-slate-800 text-xs font-bold text-white flex items-center justify-center shrink-0 ${pFrame.ringClass}`}
                              >
                                {p.name.slice(0, 2)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">
                                {p.name} {isMe ? '(คุณ)' : ''}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {p.equippedTitle || p.rankTitle}
                                {(p.dailyStreak || 0) > 0 ? ` · สตรีค ${p.dailyStreak} วัน` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0 tabular-nums">
                            <span className="font-mono font-bold text-xs text-indigo-300 block">
                              {p.exp.toLocaleString()} XP
                            </span>
                            <span className="text-[10px] font-mono text-cyan-400">{p.gems} Gems</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Upgraded Reward Shop (Real School Perks + Instant Cosmetics + Teacher Approvals) */}
      {activeSubTab === 'shop' && (() => {
        const perkItems = rewardItems.filter(
          (item) => item.category !== 'frame' && item.category !== 'title'
        );
        const cosmeticItems = rewardItems.filter(
          (item) => item.category === 'frame' || item.category === 'title'
        );
        const unlockedSet = new Set(currentPlayerStats.unlockedItemIds || []);

        const handleSubmitNewReward = (e: React.FormEvent) => {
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
            descriptionTh: newRewardDesc.trim() || 'สิทธิพิเศษของโรงเรียน (ครูอนุมัติเมื่อนักเรียนแลก)',
            requiresApproval: true,
          });
          setNewRewardTitle('');
          setNewRewardDesc('');
          setNewRewardCost(80);
          setNewRewardStock(20);
          setShowCreateRewardForm(false);
          setShopNotice('เพิ่มรางวัลสิทธิพิเศษเข้าหน้าร้านของโรงเรียนเรียบร้อยแล้ว');
          setTimeout(() => setShopNotice(null), 3500);
        };

        return (
          <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-5 sm:py-7">
            <div className="max-w-5xl mx-auto space-y-5">
              {/* Wallet Header */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/75 backdrop-blur-md border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/12 border border-cyan-400/25 text-cyan-400 flex items-center justify-center shrink-0">
                    <Coins className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-white">ร้านค้าสิทธิพิเศษ & แต่งโปรไฟล์</h4>
                    <p className="text-xs text-slate-400 truncate">
                      นำ Gems จากการเล่นเกมมาแลกสิทธิ์จริงในโรงเรียน หรือกรอบโปรไฟล์และฉายา
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="px-3.5 py-2 rounded-xl bg-slate-950/75 border border-white/[0.08] text-cyan-300 font-mono font-bold text-base tabular-nums">
                    {currentPlayerStats.gems} Gems
                  </div>
                  {canManageBank && onCreateCustomReward && (
                    <button
                      type="button"
                      onClick={() => setShowCreateRewardForm((v) => !v)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>เพิ่มรางวัล</span>
                    </button>
                  )}
                </div>
              </div>

              {shopNotice && (
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{shopNotice}</span>
                </div>
              )}

              {/* Teacher Custom School Perk Creator */}
              {showCreateRewardForm && canManageBank && (
                <form
                  onSubmit={handleSubmitNewReward}
                  className="p-4 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-indigo-400/35 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-semibold text-indigo-300">สร้างรางวัลสิทธิพิเศษของโรงเรียน</h5>
                    <button
                      type="button"
                      onClick={() => setShowCreateRewardForm(false)}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      ปิด
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      required
                      placeholder="ชื่อรางวัล เช่น คูปองน้ำฟรี 1 แก้ว"
                      value={newRewardTitle}
                      onChange={(e) => setNewRewardTitle(e.target.value)}
                      className="sm:col-span-2 min-h-[40px] px-3 rounded-xl bg-slate-950/75 border border-white/[0.08] text-xs text-white placeholder-slate-500"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={10}
                        value={newRewardCost}
                        onChange={(e) => setNewRewardCost(Number(e.target.value))}
                        placeholder="Gems"
                        className="min-h-[40px] px-3 rounded-xl bg-slate-950/75 border border-white/[0.08] text-xs text-white font-mono tabular-nums"
                      />
                      <input
                        type="number"
                        min={1}
                        value={newRewardStock}
                        onChange={(e) => setNewRewardStock(Number(e.target.value))}
                        placeholder="จำนวน"
                        className="min-h-[40px] px-3 rounded-xl bg-slate-950/75 border border-white/[0.08] text-xs text-white font-mono tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="เงื่อนไขการใช้สิทธิ์..."
                      value={newRewardDesc}
                      onChange={(e) => setNewRewardDesc(e.target.value)}
                      className="flex-1 min-h-[40px] px-3 rounded-xl bg-slate-950/75 border border-white/[0.08] text-xs text-white placeholder-slate-500"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs cursor-pointer transition"
                    >
                      บันทึกรางวัล
                    </button>
                  </div>
                </form>
              )}

              {/* Shop Section Switcher */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {[
                  { id: 'perks' as const, label: 'สิทธิพิเศษโรงเรียน', icon: Gift },
                  { id: 'cosmetics' as const, label: 'กรอบ & ฉายาโปรไฟล์', icon: Palette },
                  { id: 'history' as const, label: `ประวัติของฉัน (${myRedemptions.length})`, icon: Clock },
                  ...(canManageBank
                    ? [
                        {
                          id: 'approvals' as const,
                          label: `อนุมัติคำขอ (${pendingApprovalCount})`,
                          icon: ClipboardCheck,
                        },
                      ]
                    : []),
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setShopSection(id)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 transition cursor-pointer ${
                      shopSection === id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-900/75 border border-white/[0.08] text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {/* SECTION 1: REAL SCHOOL PERKS (Teacher Approval) */}
              {shopSection === 'perks' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {perkItems.map((item) => {
                    const canAfford = currentPlayerStats.gems >= item.costGems && item.stock > 0;
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-slate-900/75 backdrop-blur-md border border-white/[0.08] hover:border-indigo-400/40 transition-all p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="w-10 h-10 rounded-xl bg-indigo-500/12 border border-indigo-400/20 text-indigo-300 flex items-center justify-center">
                              <Gift className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-mono font-bold text-cyan-300 tabular-nums">
                              {item.costGems} Gems
                            </span>
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold text-white">{item.titleTh}</h4>
                            <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                              {item.descriptionTh}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-white/[0.06] space-y-2.5">
                          <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                            <span>คงเหลือ {item.stock} สิทธิ์</span>
                            <span className="text-indigo-300">ครูอนุมัติ</span>
                          </div>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              onRedeemReward(item.id, item.costGems);
                              setShopNotice(`ส่งคำขอแลก "${item.titleTh}" ให้คุณครูตรวจสอบแล้ว`);
                              setTimeout(() => setShopNotice(null), 3500);
                            }}
                            className={`w-full min-h-[42px] rounded-xl font-semibold text-xs transition flex items-center justify-center gap-1.5 ${
                              canAfford
                                ? 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
                                : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>
                              {item.stock <= 0
                                ? 'หมดชั่วคราว'
                                : canAfford
                                  ? 'ส่งคำขอแลกสิทธิ์'
                                  : 'Gems ไม่พอ'}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* SECTION 2: INSTANT-EQUIP PROFILE FRAMES & TITLES */}
              {shopSection === 'cosmetics' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {cosmeticItems.map((item) => {
                    const isOwned = unlockedSet.has(item.id);
                    const isEquipped =
                      (item.frameId && currentPlayerStats.equippedFrameId === item.frameId) ||
                      (item.titleLabel && currentPlayerStats.equippedTitle === item.titleLabel);
                    const canAfford = currentPlayerStats.gems >= item.costGems;
                    const previewFrame = item.frameId ? getProfileFrame(item.frameId) : null;

                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl bg-slate-900/75 backdrop-blur-md border p-5 flex flex-col justify-between gap-4 transition-all ${
                          isEquipped ? 'border-cyan-400/60 shadow-[0_8px_24px_-10px_rgba(34,211,238,0.28)]' : 'border-white/[0.08]'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            {previewFrame ? (
                              <div
                                className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${previewFrame.previewGradient} p-0.5`}
                              >
                                <div className="w-full h-full rounded-[14px] bg-slate-950 flex items-center justify-center text-xs font-bold text-white">
                                  VIP
                                </div>
                              </div>
                            ) : (
                              <div className="w-11 h-11 rounded-2xl bg-indigo-500/12 border border-indigo-400/20 text-indigo-300 flex items-center justify-center">
                                <Award className="w-5 h-5" />
                              </div>
                            )}
                            <span className="text-xs font-mono font-bold text-cyan-300 tabular-nums">
                              {isOwned ? 'เป็นเจ้าของแล้ว' : `${item.costGems} Gems`}
                            </span>
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold text-white">{item.titleTh}</h4>
                            <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                              {item.descriptionTh}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!isOwned && !canAfford}
                          onClick={() => {
                            if (isOwned && onEquipCosmetic) {
                              onEquipCosmetic({
                                frameId: item.frameId,
                                title: item.titleLabel,
                              });
                              setShopNotice(`สวมใส่ "${item.titleTh}" เรียบร้อยแล้ว`);
                              setTimeout(() => setShopNotice(null), 2500);
                            } else {
                              onRedeemReward(item.id, item.costGems);
                              setShopNotice(`ปลดล็อกและสวมใส่ "${item.titleTh}" แล้ว!`);
                              setTimeout(() => setShopNotice(null), 3000);
                            }
                          }}
                          className={`w-full min-h-[42px] rounded-xl font-semibold text-xs transition flex items-center justify-center gap-1.5 ${
                            isEquipped
                              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/40 cursor-default'
                              : isOwned
                                ? 'bg-slate-100 hover:bg-white text-slate-950 cursor-pointer'
                                : canAfford
                                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
                                  : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <span>
                            {isEquipped
                              ? 'กำลังสวมใส่อยู่'
                              : isOwned
                                ? 'สวมใส่เลย'
                                : canAfford
                                  ? 'ปลดล็อก & สวมใส่ทันที'
                                  : 'Gems ไม่พอ'}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* SECTION 3: MY REDEMPTION REQUESTS HISTORY */}
              {shopSection === 'history' && (
                <div className="rounded-2xl bg-slate-900/75 backdrop-blur-md border border-white/[0.08] divide-y divide-white/[0.06]">
                  {myRedemptions.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      ยังไม่มีประวัติการส่งคำขอแลกสิทธิพิเศษในโรงเรียน
                    </div>
                  ) : (
                    myRedemptions.map((req) => (
                      <div
                        key={req.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{req.itemTitleTh}</p>
                          <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                            ใช้ {req.costGems} Gems · {new Date(req.requestedAt).toLocaleDateString('th-TH')}
                            {req.reviewedBy ? ` · ตรวจโดย ${req.reviewedBy}` : ''}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-semibold shrink-0 ${
                            req.status === 'approved'
                              ? 'text-emerald-400'
                              : req.status === 'rejected'
                                ? 'text-rose-400'
                                : 'text-amber-300'
                          }`}
                        >
                          {req.status === 'approved'
                            ? 'อนุมัติแล้ว — ใช้สิทธิ์ได้'
                            : req.status === 'rejected'
                              ? 'ไม่อนุมัติ (คืน Gems แล้ว)'
                              : 'รอคุณครูอนุมัติ'}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* SECTION 4: TEACHER / ADMIN APPROVAL QUEUE */}
              {shopSection === 'approvals' && canManageBank && (
                <div className="rounded-2xl bg-slate-900/75 backdrop-blur-md border border-white/[0.08] divide-y divide-white/[0.06]">
                  {rewardRedemptions.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      ยังไม่มีคำขอแลกสิทธิพิเศษจากนักเรียนในโรงเรียน
                    </div>
                  ) : (
                    rewardRedemptions.map((req) => (
                      <div
                        key={req.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-sm font-semibold text-white truncate">
                            {req.studentName}{' '}
                            {req.gradeRoom ? (
                              <span className="text-xs font-normal text-slate-400">
                                ({req.gradeRoom})
                              </span>
                            ) : null}
                          </p>
                          <p className="text-xs font-medium text-indigo-300 truncate tabular-nums">
                            ขอแลก: {req.itemTitleTh} ({req.costGems} Gems)
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                            {new Date(req.requestedAt).toLocaleString('th-TH')}
                            {req.reviewedBy ? ` · โดย ${req.reviewedBy}` : ''}
                          </p>
                        </div>

                        {req.status === 'pending' && onReviewRedemption ? (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onReviewRedemption(req.id, 'approved')}
                              className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs cursor-pointer transition"
                            >
                              อนุมัติสิทธิ์
                            </button>
                            <button
                              type="button"
                              onClick={() => onReviewRedemption(req.id, 'rejected')}
                              className="min-h-[40px] px-4 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-rose-300 border border-rose-500/35 font-semibold text-xs cursor-pointer transition"
                            >
                              ปฏิเสธ & คืน Gems
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`text-xs font-semibold shrink-0 ${
                              req.status === 'approved' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {req.status === 'approved' ? 'อนุมัติแล้ว' : 'ปฏิเสธแล้ว'}
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Add New Question Modal */}
      <BaseModal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setQuestionFormStep(0);
        }}
        hideHeader
        zIndexClass="z-50"
        maxWidthClass="max-w-2xl"
        surfaceClassName="!bg-[#0C1220] !border-white/[0.12] !text-white"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-4"
        title="เพิ่มข้อสอบใหม่เข้าคลังข้อสอบโรงเรียน"
      >
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-400" />
                <span>เพิ่มข้อสอบใหม่เข้าคลังข้อสอบโรงเรียน</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setQuestionFormStep(0);
                }}
                aria-label="ปิดหน้าต่าง"
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNewQuestion} className="space-y-4">
              <p className="text-[11px] font-mono text-slate-400 tabular-nums">{questionFormStep + 1} / 2</p>
              {questionFormStep === 0 && <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">กลุ่มสาระวิชา</label>
                  <input
                    type="text"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900/90 border border-white/[0.1] text-xs text-white focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">ระดับชั้น</label>
                  <input
                    type="text"
                    value={newGradeLevel}
                    onChange={(e) => setNewGradeLevel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900/90 border border-white/[0.1] text-xs text-white focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">ประเภท</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900/90 border border-white/[0.1] text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="standard_exam">โจทย์ฝึกหัดตัวอย่าง</option>
                    <option value="review">ทบทวนบทเรียน</option>
                    <option value="exam">ข้อสอบกลางภาค/ปลายภาค</option>
                    <option value="general">ความรู้ทั่วไป</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">โจทย์คำถาม (ภาษาไทย)</label>
                <textarea
                  value={newQuestionTh}
                  onChange={(e) => setNewQuestionTh(e.target.value)}
                  rows={3}
                  placeholder="พิมพ์โจทย์ข้อสอบ..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-900/90 border border-white/[0.1] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>
              </>}
              {questionFormStep === 1 && <>
              {/* 4 Choices */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 block">
                  ตัวเลือกคำตอบ 4 ตัวเลือก (เลือกข้อที่ถูก):
                </label>
                {newOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctChoice"
                      checked={newCorrectIndex === idx}
                      onChange={() => setNewCorrectIndex(idx)}
                      className="text-emerald-500 focus:ring-emerald-500 h-4 w-4"
                    />
                    <span className="w-6 text-xs font-mono font-bold text-slate-300 text-center">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <input
                      type="text"
                      placeholder={`ตัวเลือกข้อ ${String.fromCharCode(65 + idx)}`}
                      value={opt}
                      onChange={(e) => {
                        const copy = [...newOptions];
                        copy[idx] = e.target.value;
                        setNewOptions(copy);
                      }}
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-900/90 border border-white/[0.1] text-xs text-white focus:outline-none focus:border-indigo-500"
                      required
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">คำอธิบายเฉลยและวิธีคิด</label>
                <textarea
                  value={newExplanationTh}
                  onChange={(e) => setNewExplanationTh(e.target.value)}
                  rows={2}
                  placeholder="เขียนอธิบายเหตุผลและวิธีคิดให้ผู้เรียนเข้าใจ..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-900/90 border border-white/[0.1] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>
              </>}

              <div className="pt-4 flex items-center justify-between gap-3 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    if (questionFormStep === 1) setQuestionFormStep(0);
                    else {
                      setShowAddModal(false);
                      setQuestionFormStep(0);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  {questionFormStep === 1 ? 'ย้อนกลับ' : 'ยกเลิก'}
                </button>
                {questionFormStep === 0 ? (
                  <button type="button" onClick={() => setQuestionFormStep(1)} className="px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer">
                    ถัดไป
                  </button>
                ) : <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
                >
                  บันทึกข้อสอบเข้าคลัง
                </button>}
              </div>
            </form>
      </BaseModal>
    </div>
  );
};
