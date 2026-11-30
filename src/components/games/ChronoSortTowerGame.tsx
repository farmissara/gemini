import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Coins,
  Flame,
  GitBranch,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  CHRONO_SEQUENCE_CHALLENGES,
  CONVEYOR_SORT_DECKS,
  ConveyorSortCard,
  ConveyorSortDeck,
  SequenceChallenge,
} from '../../data/arcadeGamesData';
import { getStrandMeta } from '../../lib/centralExamBank';
import {
  playCardFlipSound,
  playComboStreakSound,
  playErrorBuzzSound,
  playGrandVictoryFanfare,
} from '../../lib/labSoundEffects';
import clockworkTowerImg from '../../assets/images/world_chronosort_clockwork_1795935056383.jpg';

interface ChronoSortTowerGameProps {
  userId: string;
  onEarnRewards: (userId: string, exp: number, gems: number, isWin: boolean) => void;
  onMissionProgress: () => void;
  onBack: () => void;
}

function shuffleList<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const ChronoSortTowerGame: React.FC<ChronoSortTowerGameProps> = ({
  userId,
  onEarnRewards,
  onMissionProgress,
  onBack,
}) => {
  const [phase, setPhase] = useState<'TITLE_MENU' | 'PLAYING' | 'GAME_OVER'>('TITLE_MENU');
  const [mode, setMode] = useState<'conveyor' | 'sequence'>('conveyor');

  const [selectedConveyorDeckId, setSelectedConveyorDeckId] = useState<string>(CONVEYOR_SORT_DECKS[0].id);
  const [conveyorCards, setConveyorCards] = useState<ConveyorSortCard[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [conveyorFeedback, setConveyorFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [sequenceDeck, setSequenceDeck] = useState<SequenceChallenge[]>([]);
  const [seqIndex, setSeqIndex] = useState(0);
  const [orderedItems, setOrderedItems] = useState<string[]>([]);
  const [seqResult, setSeqResult] = useState<{ ok: boolean; explanationTh: string } | null>(null);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [rewarded, setRewarded] = useState<{ exp: number; gems: number } | null>(null);

  const activeConveyorDeck: ConveyorSortDeck =
    CONVEYOR_SORT_DECKS.find((d) => d.id === selectedConveyorDeckId) || CONVEYOR_SORT_DECKS[0];

  const activeSequenceChallenge: SequenceChallenge | null = sequenceDeck[seqIndex] || null;

  const finishSession = useCallback(
    (finalScore: number, finalCorrect: number, totalCount: number) => {
      setPhase('GAME_OVER');
      const exp = 60 + finalCorrect * 22 + Math.floor(finalScore / 25);
      const gems = 8 + finalCorrect * 3;
      setRewarded({ exp, gems });
      onEarnRewards(userId, exp, gems, finalCorrect >= Math.ceil(totalCount / 2));
      onMissionProgress();
      playGrandVictoryFanfare();
    },
    [onEarnRewards, onMissionProgress, userId]
  );

  const startGame = () => {
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setRewarded(null);
    setConveyorFeedback(null);
    setSeqResult(null);

    if (mode === 'conveyor') {
      const cards = shuffleList(activeConveyorDeck.cards);
      setConveyorCards(cards);
      setCardIndex(0);
    } else {
      const picked = shuffleList(CHRONO_SEQUENCE_CHALLENGES).slice(0, 4);
      setSequenceDeck(picked);
      setSeqIndex(0);
      if (picked[0]) {
        let shuffled = shuffleList(picked[0].items);
        if (shuffled.every((v, i) => v === picked[0].items[i])) {
          shuffled = [...shuffled.slice(1), shuffled[0]];
        }
        setOrderedItems(shuffled);
      }
    }

    setPhase('PLAYING');
  };

  const handleConveyorGate = useCallback(
    (chosenSide: 'left' | 'right') => {
      if (phase !== 'PLAYING' || mode !== 'conveyor') return;
      const card = conveyorCards[cardIndex];
      if (!card) return;

      const isOk = card.side === chosenSide;
      const nextStreak = isOk ? streak + 1 : 0;
      const gained = isOk ? 100 + (nextStreak - 1) * 25 : 0;
      const nextScore = score + gained;
      const nextCorrect = correctCount + (isOk ? 1 : 0);

      setScore(nextScore);
      setStreak(nextStreak);
      setCorrectCount(nextCorrect);
      setConveyorFeedback({
        ok: isOk,
        text: isOk ? `ถูกต้อง! ${card.noteTh}` : `ยังไม่ถูก! ${card.noteTh}`,
      });

      if (isOk) {
        playComboStreakSound(nextStreak);
      } else {
        playErrorBuzzSound();
      }

      const nextIdx = cardIndex + 1;
      if (nextIdx >= conveyorCards.length) {
        window.setTimeout(() => {
          finishSession(nextScore, nextCorrect, conveyorCards.length);
        }, 600);
      } else {
        setCardIndex(nextIdx);
      }
    },
    [phase, mode, conveyorCards, cardIndex, streak, score, correctCount, finishSession]
  );

  useEffect(() => {
    if (phase !== 'PLAYING' || mode !== 'conveyor') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handleConveyorGate('left');
      if (e.key === 'ArrowRight') handleConveyorGate('right');
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [phase, mode, handleConveyorGate]);

  const moveSequenceItem = (idx: number, dir: -1 | 1) => {
    if (seqResult) return;
    const target = idx + dir;
    if (target < 0 || target >= orderedItems.length) return;
    playCardFlipSound();
    const copy = [...orderedItems];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setOrderedItems(copy);
  };

  const handleCheckSequence = () => {
    if (!activeSequenceChallenge || seqResult) return;
    const isOk = activeSequenceChallenge.items.every((val, i) => val === orderedItems[i]);
    if (isOk) {
      const nextStreak = streak + 1;
      setScore((s) => s + 180 + (nextStreak - 1) * 40);
      setStreak(nextStreak);
      setCorrectCount((c) => c + 1);
      playComboStreakSound(nextStreak);
    } else {
      setStreak(0);
      playErrorBuzzSound();
    }
    setSeqResult({ ok: isOk, explanationTh: activeSequenceChallenge.explanationTh });
  };

  const handleNextSequence = () => {
    const nextIdx = seqIndex + 1;
    if (nextIdx >= sequenceDeck.length) {
      finishSession(score, correctCount, sequenceDeck.length);
    } else {
      setSeqIndex(nextIdx);
      let shuffled = shuffleList(sequenceDeck[nextIdx].items);
      if (shuffled.every((v, i) => v === sequenceDeck[nextIdx].items[i])) {
        shuffled = [...shuffled.slice(1), shuffled[0]];
      }
      setOrderedItems(shuffled);
      setSeqResult(null);
    }
  };

  const conveyorProgress =
    conveyorCards.length > 0 ? Math.round((cardIndex / conveyorCards.length) * 100) : 0;
  const sequenceProgress =
    sequenceDeck.length > 0 ? Math.round(((seqIndex + (seqResult ? 1 : 0)) / sequenceDeck.length) * 100) : 0;

  return (
    <div className="h-full w-full flex flex-col bg-gradient-to-b from-[#D1FAE5] via-[#FFFDF5] to-[#E0F2FE] text-[#2C2218] overflow-hidden select-none">
      {/* Tactile Single-Row Top Bar */}
      <header className="shrink-0 h-13 px-3 sm:px-4 game-header-bar flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="game-btn-cream min-h-[38px] px-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
            aria-label="กลับศูนย์เกม"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">ออก</span>
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-b from-emerald-400 to-emerald-600 border-b-2 border-emerald-800 text-white flex items-center justify-center shrink-0">
              <GitBranch className="w-4 h-4" />
            </div>
            <span className="text-sm font-black tracking-tight text-[#2C2218] truncate">
              ChronoSort
            </span>
          </div>
        </div>

        {phase === 'PLAYING' && (
          <div className="game-hud-bar px-3 py-1 rounded-xl flex items-center gap-3 text-xs shrink-0 tabular-nums">
            <span className="font-black text-amber-700">{score.toLocaleString()}</span>
            {streak >= 2 && <span className="font-black text-emerald-700">x{streak}</span>}
          </div>
        )}
      </header>

      <div className="relative flex-1 min-h-0 overflow-y-auto p-3 sm:p-5">
        {phase === 'TITLE_MENU' && (
          <div className="relative z-10 max-w-2xl mx-auto rounded-3xl game-panel overflow-hidden">
            <div className="relative h-44 sm:h-48 overflow-hidden bg-[#D1FAE5]">
              <img
                src={clockworkTowerImg}
                alt="หอคอยสายพานกลไกเวลา 3 มิติ"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#2C2218]/85 via-[#2C2218]/25 to-transparent"
              />
              <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono font-black text-emerald-300 uppercase tracking-wider">
                    Clockwork Logic Tower
                  </p>
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                    สายพานแยกหมวด & หอคอยลำดับเวลา
                  </h2>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 border-2 border-white border-b-4 border-b-emerald-800 text-white flex items-center justify-center shrink-0 game-diorama-float shadow-md">
                  <GitBranch className="w-5 h-5" />
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <p className="text-xs sm:text-sm font-semibold text-[#5B4935]">
                แยกวัตถุบนสายพาน 3 มิติเข้าประตูมิติซ้าย-ขวาให้ทัน หรือจัดเรียงแท่นลำดับเหตุการณ์และอัลกอริทึม
              </p>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMode('conveyor')}
                  className={`p-3.5 rounded-2xl text-left cursor-pointer transition ${
                    mode === 'conveyor' ? 'game-btn-emerald' : 'game-card hover:brightness-[1.02]'
                  }`}
                >
                  <div className="font-black text-sm flex items-center gap-1.5">
                    <Layers className={`w-4 h-4 shrink-0 ${mode === 'conveyor' ? 'text-white' : 'text-emerald-600'}`} />
                    <span>สายพานแยกหมวด 3D</span>
                  </div>
                  <div className={`text-[11px] mt-1 ${mode === 'conveyor' ? 'text-emerald-100' : 'text-[#6E5C46]'}`}>
                    ปัดซ้าย-ขวาเข้าประตูมิติ
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('sequence')}
                  className={`p-3.5 rounded-2xl text-left cursor-pointer transition ${
                    mode === 'sequence' ? 'game-btn-emerald' : 'game-card hover:brightness-[1.02]'
                  }`}
                >
                  <div className="font-black text-sm flex items-center gap-1.5">
                    <GitBranch className={`w-4 h-4 shrink-0 ${mode === 'sequence' ? 'text-white' : 'text-sky-600'}`} />
                    <span>หอคอยเรียงลำดับ</span>
                  </div>
                  <div className={`text-[11px] mt-1 ${mode === 'sequence' ? 'text-emerald-100' : 'text-[#6E5C46]'}`}>
                    จัดลำดับแท่นหิน 4 ด่าน
                  </div>
                </button>
              </div>

              {mode === 'conveyor' && (
                <div className="space-y-2">
                  <div className="text-xs font-black text-[#2C2218]">เลือกสายพานชุดโจทย์</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {CONVEYOR_SORT_DECKS.map((deck) => (
                      <button
                        key={deck.id}
                        type="button"
                        onClick={() => setSelectedConveyorDeckId(deck.id)}
                        className={`p-3 rounded-2xl text-left cursor-pointer transition ${
                          selectedConveyorDeckId === deck.id ? 'game-btn-sky' : 'game-card hover:brightness-[1.02]'
                        }`}
                      >
                        <div className={`text-[10px] font-black ${selectedConveyorDeckId === deck.id ? 'text-sky-100' : 'text-emerald-700'}`}>
                          {getStrandMeta(deck.strand).nameTh}
                        </div>
                        <div className="text-xs font-black mt-0.5">{deck.titleTh}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={startGame}
                className="game-btn-emerald w-full min-h-[52px] rounded-2xl font-black text-base flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>เดินเครื่องสายพาน</span>
              </button>
            </div>
          </div>
        )}

        {phase === 'PLAYING' && mode === 'conveyor' && conveyorCards[cardIndex] && (
          <div className="relative z-10 max-w-xl mx-auto space-y-5">
            <div className="game-panel p-3.5 rounded-2xl space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-black text-[#2C2218]">{activeConveyorDeck.titleTh}</span>
                <span className="text-[#6E5C46] font-bold tabular-nums">
                  {cardIndex + 1}/{conveyorCards.length}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#E5D6B5] overflow-hidden border border-[#DEC99E]">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-sky-500 rounded-full transition-all duration-200"
                  style={{ width: `${conveyorProgress}%` }}
                />
              </div>
            </div>

            {/* 3D Perspective Conveyor Runway Stage */}
            <div className="relative rounded-3xl bg-gradient-to-b from-sky-100 to-emerald-100 border-2 border-[#DEC99E] overflow-hidden p-5 sm:p-7 shadow-lg game-perspective">
              {/* Tilted 3D Conveyor Runway Track */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-8 top-4 bottom-0 opacity-65 overflow-hidden border-x-4 border-emerald-500/45 bg-[#FFFDF5]"
                style={{ transform: 'rotateX(28deg)', transformOrigin: 'bottom center' }}
              >
                <div className="w-full h-[200%] -mt-7 flex flex-col gap-5 game-conveyor-slats">
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <div key={idx} className="h-2 w-full bg-emerald-400/35" />
                  ))}
                </div>
              </div>

              {/* Active 3D Crate Card */}
              <div className="relative z-10 mx-auto max-w-md p-6 sm:p-8 rounded-3xl game-panel border-2 border-emerald-400 text-center space-y-2 shadow-xl game-diorama-float">
                <div className="text-[11px] font-black text-emerald-700 uppercase tracking-wider">
                  กำลังลำเลียงเข้าประตูคัดแยก
                </div>
                <div className="text-2xl sm:text-3xl font-black text-[#2C2218]">
                  {conveyorCards[cardIndex].label}
                </div>
                <div className="text-[11px] font-bold text-[#6E5C46]">
                  แตะประตูซ้าย-ขวา หรือกดลูกศร ← / →
                </div>
              </div>
            </div>

            {/* Twin Portal Gate Buttons */}
            <div className="grid grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => handleConveyorGate('left')}
                className="game-btn-sky min-h-[70px] p-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5 shrink-0" />
                <span>{activeConveyorDeck.leftGateLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => handleConveyorGate('right')}
                className="game-btn-amber min-h-[70px] p-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{activeConveyorDeck.rightGateLabel}</span>
                <ArrowRight className="w-5 h-5 shrink-0" />
              </button>
            </div>

            {conveyorFeedback && (
              <div
                className={`p-3 rounded-2xl border-2 text-xs font-bold flex items-center gap-2 ${
                  conveyorFeedback.ok
                    ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                    : 'bg-rose-100 border-rose-400 text-rose-900'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{conveyorFeedback.text}</span>
              </div>
            )}
          </div>
        )}

        {phase === 'PLAYING' && mode === 'sequence' && activeSequenceChallenge && (
          <div className="relative z-10 max-w-xl mx-auto space-y-4">
            <div className="h-2.5 w-full rounded-full bg-[#E5D6B5] border border-[#DEC99E] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 rounded-full transition-all duration-200"
                style={{ width: `${sequenceProgress}%` }}
              />
            </div>

            <div className="game-panel p-5 rounded-3xl space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-sky-700 font-black">
                  {getStrandMeta(activeSequenceChallenge.strand).nameTh}
                </span>
                <span className="text-[#6E5C46] font-bold tabular-nums">
                  ด่าน {seqIndex + 1}/{sequenceDeck.length}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-[#2C2218]">{activeSequenceChallenge.titleTh}</h3>
              <p className="text-xs font-semibold text-[#5B4935]">{activeSequenceChallenge.instructionTh}</p>
            </div>

            {/* Stacked Chronological Tower Pedestals */}
            <div className="space-y-2.5">
              {orderedItems.map((item, idx) => {
                const isExactSpot = seqResult && activeSequenceChallenge.items[idx] === item;
                return (
                  <div
                    key={item}
                    className={`p-3.5 rounded-2xl flex items-center justify-between gap-3 transition ${
                      seqResult
                        ? isExactSpot
                          ? 'bg-emerald-100 border-2 border-emerald-400 text-emerald-900 shadow-sm'
                          : 'bg-rose-100 border-2 border-rose-400 text-rose-900 shadow-sm'
                        : 'game-card text-[#2C2218]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-gradient-to-b from-sky-400 to-sky-600 border-b-2 border-sky-800 flex items-center justify-center font-black text-xs text-white shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="font-black text-sm leading-snug">{item}</span>
                    </div>

                    {!seqResult && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSequenceItem(idx, -1)}
                          className="game-btn-cream min-w-[40px] min-h-[40px] rounded-xl disabled:opacity-30 flex items-center justify-center cursor-pointer"
                          aria-label="เลื่อนขึ้น"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === orderedItems.length - 1}
                          onClick={() => moveSequenceItem(idx, 1)}
                          className="game-btn-cream min-w-[40px] min-h-[40px] rounded-xl disabled:opacity-30 flex items-center justify-center cursor-pointer"
                          aria-label="เลื่อนลง"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {seqResult ? (
              <div className="game-panel p-4 rounded-3xl space-y-3">
                <div className={`text-sm font-black flex items-center gap-1.5 ${seqResult.ok ? 'text-emerald-700' : 'text-amber-700'}`}>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{seqResult.ok ? 'เรียงลำดับถูกต้องสมบูรณ์!' : 'เฉลยลำดับที่ถูกต้อง'}</span>
                </div>
                <div className="text-xs font-semibold text-[#5B4935] leading-relaxed">{seqResult.explanationTh}</div>
                <button
                  type="button"
                  onClick={handleNextSequence}
                  className="game-btn-sky w-full min-h-[48px] rounded-2xl text-sm font-black cursor-pointer whitespace-nowrap"
                >
                  {seqIndex + 1 >= sequenceDeck.length ? 'ดูสรุปผลคะแนน' : 'ด่านถัดไป'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleCheckSequence}
                className="game-btn-emerald w-full min-h-[50px] rounded-2xl text-sm font-black cursor-pointer whitespace-nowrap"
              >
                ตรวจลำดับบนแท่นหอคอย
              </button>
            )}
          </div>
        )}

        {phase === 'GAME_OVER' && (
          <div className="max-w-md mx-auto my-auto rounded-3xl game-panel p-6 text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 border-2 border-white border-b-4 border-b-emerald-800 text-white flex items-center justify-center mx-auto shadow-md">
              <Trophy className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-2xl font-black text-[#2C2218] tabular-nums">
                {score.toLocaleString()} คะแนน
              </h3>
              <p className="text-xs font-bold text-[#6E5C46]">ตอบถูกทั้งหมด {correctCount} ข้อ</p>
            </div>
            {rewarded && (
              <div className="game-slot p-3 rounded-2xl flex items-center justify-center gap-4 text-xs font-black tabular-nums">
                <span className="text-amber-700 flex items-center gap-1">
                  <Flame className="w-4 h-4 text-amber-500" /> +{rewarded.exp} EXP
                </span>
                <span className="text-sky-700 flex items-center gap-1">
                  <Coins className="w-4 h-4 text-cyan-600" /> +{rewarded.gems} Gems
                </span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPhase('TITLE_MENU')}
                className="game-btn-cream min-h-[46px] rounded-2xl text-xs font-black cursor-pointer"
              >
                เปลี่ยนชุด
              </button>
              <button
                type="button"
                onClick={startGame}
                className="game-btn-emerald min-h-[46px] rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>เล่นอีกรอบ</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
