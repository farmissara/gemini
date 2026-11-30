import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Flame,
  Grid2x2,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { MATCH_CONCEPT_DECKS, MatchPairItem } from '../../data/arcadeGamesData';
import { LEARNING_STRANDS } from '../../data/examQuestionBanks';
import {
  playCardFlipSound,
  playComboStreakSound,
  playErrorBuzzSound,
  playGrandVictoryFanfare,
} from '../../lib/labSoundEffects';
import { LearningStrandId } from '../../types';
import academyBoardImg from '../../assets/images/world_memory_academy_table_1795935056208.jpg';

interface ConceptMatchBlitzGameProps {
  userId: string;
  onEarnRewards: (userId: string, exp: number, gems: number, isWin: boolean) => void;
  onMissionProgress: () => void;
  onBack: () => void;
}

interface MemoryCardTile {
  uid: string;
  pairId: string;
  text: string;
  side: 'left' | 'right';
  matched: boolean;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const ConceptMatchBlitzGame: React.FC<ConceptMatchBlitzGameProps> = ({
  userId,
  onEarnRewards,
  onMissionProgress,
  onBack,
}) => {
  const [phase, setPhase] = useState<'TITLE_MENU' | 'PLAYING' | 'GAME_OVER'>('TITLE_MENU');
  const [selectedStrand, setSelectedStrand] = useState<LearningStrandId>('foreign_lang');
  const [gameVariant, setGameVariant] = useState<'lightning_link' | 'memory_flip'>('lightning_link');

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [rewarded, setRewarded] = useState<{ exp: number; gems: number } | null>(null);

  const [activePairs, setActivePairs] = useState<MatchPairItem[]>([]);
  const [rightShuffled, setRightShuffled] = useState<MatchPairItem[]>([]);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  const [latestNote, setLatestNote] = useState<string | null>(null);

  const [memoryCards, setMemoryCards] = useState<MemoryCardTile[]>([]);
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [lockFlip, setLockFlip] = useState(false);

  const activeDeck = useMemo(
    () => MATCH_CONCEPT_DECKS.find((d) => d.strand === selectedStrand) || MATCH_CONCEPT_DECKS[0],
    [selectedStrand]
  );

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const completeRound = (finalScore: number, totalMistakes: number) => {
    setPhase('GAME_OVER');
    const speedBonus = Math.max(0, 60 - elapsedSec);
    const exp = Math.min(220, 75 + Math.floor(finalScore / 15) + speedBonus);
    const gems = Math.max(10, 26 - totalMistakes * 2);
    setRewarded({ exp, gems });
    onEarnRewards(userId, exp, gems, true);
    onMissionProgress();
    playGrandVictoryFanfare();
  };

  const startRound = () => {
    const pickedPairs = shuffleArray(activeDeck.pairs).slice(0, 6);
    setActivePairs(pickedPairs);
    setScore(0);
    setCombo(0);
    setMistakes(0);
    setElapsedSec(0);
    setRewarded(null);
    setLatestNote(null);

    if (gameVariant === 'lightning_link') {
      setRightShuffled(shuffleArray(pickedPairs));
      setSelectedLeftId(null);
      setMatchedIds(new Set());
    } else {
      const tiles: MemoryCardTile[] = [];
      pickedPairs.forEach((p) => {
        tiles.push({ uid: `${p.id}-L`, pairId: p.id, text: p.left, side: 'left', matched: false });
        tiles.push({ uid: `${p.id}-R`, pairId: p.id, text: p.right, side: 'right', matched: false });
      });
      setMemoryCards(shuffleArray(tiles));
      setFlippedUids([]);
      setLockFlip(false);
    }

    setPhase('PLAYING');
  };

  const handleRightTap = (rightItem: MatchPairItem) => {
    if (!selectedLeftId || matchedIds.has(rightItem.id)) return;
    if (selectedLeftId === rightItem.id) {
      const nextCombo = combo + 1;
      const gained = 100 + (nextCombo - 1) * 30;
      const nextScore = score + gained;
      const nextMatched = new Set(matchedIds);
      nextMatched.add(rightItem.id);

      setMatchedIds(nextMatched);
      setSelectedLeftId(null);
      setCombo(nextCombo);
      setScore(nextScore);
      setLatestNote(`${rightItem.left} = ${rightItem.right} · ${rightItem.noteTh}`);
      playComboStreakSound(nextCombo);

      if (nextMatched.size >= activePairs.length) {
        completeRound(nextScore, mistakes);
      }
    } else {
      setCombo(0);
      setMistakes((m) => m + 1);
      setSelectedLeftId(null);
      playErrorBuzzSound();
    }
  };

  const handleFlipCard = (card: MemoryCardTile) => {
    if (lockFlip || card.matched || flippedUids.includes(card.uid)) return;
    playCardFlipSound();
    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      setLockFlip(true);
      const first = memoryCards.find((c) => c.uid === nextFlipped[0]);
      const second = memoryCards.find((c) => c.uid === nextFlipped[1]);
      if (first && second && first.pairId === second.pairId) {
        const nextCombo = combo + 1;
        const gained = 140 + (nextCombo - 1) * 35;
        const nextScore = score + gained;
        const pairInfo = activePairs.find((p) => p.id === first.pairId);
        window.setTimeout(() => {
          const updated = memoryCards.map((c) =>
            c.pairId === first.pairId ? { ...c, matched: true } : c
          );
          setMemoryCards(updated);
          setFlippedUids([]);
          setLockFlip(false);
          setCombo(nextCombo);
          setScore(nextScore);
          if (pairInfo) {
            setLatestNote(`${pairInfo.left} = ${pairInfo.right} · ${pairInfo.noteTh}`);
          }
          playComboStreakSound(nextCombo);
          if (updated.every((c) => c.matched)) {
            completeRound(nextScore, mistakes);
          }
        }, 280);
      } else {
        window.setTimeout(() => {
          setFlippedUids([]);
          setLockFlip(false);
          setCombo(0);
          setMistakes((m) => m + 1);
          playErrorBuzzSound();
        }, 650);
      }
    }
  };

  const matchedCount =
    gameVariant === 'lightning_link'
      ? matchedIds.size
      : Math.floor(memoryCards.filter((c) => c.matched).length / 2);
  const progressPct = activePairs.length > 0 ? Math.round((matchedCount / activePairs.length) * 100) : 0;

  return (
    <div className="h-full w-full flex flex-col bg-gradient-to-b from-[#EDE9FE] via-[#FFFDF5] to-[#E0F2FE] text-[#2C2218] overflow-hidden select-none">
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
            <div className="w-7 h-7 rounded-lg bg-gradient-to-b from-violet-400 to-violet-600 border-b-2 border-violet-800 text-white flex items-center justify-center shrink-0">
              <Grid2x2 className="w-4 h-4" />
            </div>
            <span className="text-sm font-black tracking-tight text-[#2C2218] truncate">
              Match & Memory
            </span>
          </div>
        </div>

        {phase === 'PLAYING' && (
          <div className="game-hud-bar px-3 py-1 rounded-xl flex items-center gap-3 text-xs shrink-0 tabular-nums">
            <span className="font-black text-amber-700">{score.toLocaleString()}</span>
            <span className="text-[#6E5C46] font-mono font-bold">{elapsedSec}s</span>
            {combo >= 2 && <span className="font-black text-emerald-700">x{combo}</span>}
          </div>
        )}
      </header>

      <div className="relative flex-1 min-h-0 overflow-y-auto p-3 sm:p-5">
        {phase === 'TITLE_MENU' && (
          <div className="relative z-10 max-w-2xl mx-auto rounded-3xl game-panel overflow-hidden">
            <div className="relative h-44 sm:h-48 overflow-hidden bg-[#EDE9FE]">
              <img
                src={academyBoardImg}
                alt="โต๊ะเกมกระดานเวทมนตร์ประจำสถาบัน"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#2C2218]/85 via-[#2C2218]/25 to-transparent"
              />
              <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono font-black text-amber-300 uppercase tracking-wider">
                    Academy Arcane Table
                  </p>
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                    จับคู่คำศัพท์ & การ์ดความจำ 3 มิติ
                  </h2>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-violet-400 to-violet-600 border-2 border-white border-b-4 border-b-violet-800 text-white flex items-center justify-center shrink-0 game-diorama-float shadow-md">
                  <Grid2x2 className="w-5 h-5" />
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <p className="text-xs sm:text-sm font-semibold text-[#5B4935]">
                เลือกโหมดกระดาน 3 มิติและกลุ่มสาระที่อยากฝึก พลิกการ์ดและเชื่อมคู่ความรู้ทำคอมโบให้ไวที่สุด
              </p>

              {/* Tactile Mode Selector */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setGameVariant('lightning_link')}
                  className={`p-3.5 rounded-2xl text-left cursor-pointer transition ${
                    gameVariant === 'lightning_link' ? 'game-btn-violet' : 'game-card hover:brightness-[1.02]'
                  }`}
                >
                  <div className="font-black text-sm flex items-center gap-1.5">
                    <Zap className={`w-4 h-4 shrink-0 ${gameVariant === 'lightning_link' ? 'text-amber-200' : 'text-amber-500'}`} />
                    <span>จับคู่สายฟ้า 3D</span>
                  </div>
                  <div className={`text-[11px] mt-1 ${gameVariant === 'lightning_link' ? 'text-violet-100' : 'text-[#6E5C46]'}`}>
                    แท่นศิลาเชื่อมคู่ความเร็วสูง
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setGameVariant('memory_flip')}
                  className={`p-3.5 rounded-2xl text-left cursor-pointer transition ${
                    gameVariant === 'memory_flip' ? 'game-btn-violet' : 'game-card hover:brightness-[1.02]'
                  }`}
                >
                  <div className="font-black text-sm flex items-center gap-1.5">
                    <Grid2x2 className={`w-4 h-4 shrink-0 ${gameVariant === 'memory_flip' ? 'text-cyan-200' : 'text-sky-600'}`} />
                    <span>พลิกการ์ด 3 มิติ</span>
                  </div>
                  <div className={`text-[11px] mt-1 ${gameVariant === 'memory_flip' ? 'text-violet-100' : 'text-[#6E5C46]'}`}>
                    การ์ดหมุน 180° บนกระดาน 12 ใบ
                  </div>
                </button>
              </div>

              {/* 8-Strand Selector */}
              <div className="space-y-2">
                <div className="text-xs font-black text-[#2C2218]">เลือกสำรับวิชา</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {LEARNING_STRANDS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedStrand(s.id)}
                      className={`min-h-[54px] p-2.5 rounded-xl text-left cursor-pointer transition ${
                        selectedStrand === s.id ? 'game-btn-emerald' : 'game-card hover:brightness-[1.02]'
                      }`}
                    >
                      <div className={`text-[10px] font-mono font-black ${selectedStrand === s.id ? 'text-emerald-100' : 'text-emerald-700'}`}>
                        {s.code}
                      </div>
                      <div className="text-xs font-black mt-0.5 line-clamp-1">{s.nameTh}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-1 space-y-3">
                <div className="text-xs text-[#6E5C46] text-center font-semibold">
                  สำรับที่เลือก: <strong className="text-[#2C2218]">{activeDeck.titleTh}</strong>
                </div>
                <button
                  type="button"
                  onClick={startRound}
                  className="game-btn-violet w-full min-h-[52px] rounded-2xl font-black text-base flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>วางกระดานเริ่มเล่น</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'PLAYING' && (
          <div className="relative z-10 max-w-3xl mx-auto space-y-4">
            {/* Progress Strip on Board Rim */}
            <div className="game-panel p-3.5 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-black text-[#2C2218] truncate">{activeDeck.titleTh}</span>
                <span className="text-[#6E5C46] font-bold tabular-nums shrink-0">
                  {matchedCount}/{activePairs.length} คู่ · พลาด {mistakes}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#E5D6B5] overflow-hidden border border-[#DEC99E]">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 via-sky-500 to-emerald-500 rounded-full transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {latestNote && (
              <div className="p-3 rounded-2xl bg-emerald-100 border-2 border-emerald-400 text-xs font-bold text-emerald-900 flex items-center gap-2 shadow-sm">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="leading-snug">{latestNote}</span>
              </div>
            )}

            {gameVariant === 'lightning_link' ? (
              <div className="game-panel p-3.5 sm:p-5 rounded-3xl grid grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-2.5">
                  <div className="text-[11px] font-black text-sky-700">1. เลือกแท่นคำหลัก</div>
                  {activePairs.map((pair) => {
                    const isMatched = matchedIds.has(pair.id);
                    const isSelected = selectedLeftId === pair.id;
                    return (
                      <button
                        key={pair.id}
                        type="button"
                        disabled={isMatched}
                        onClick={() => {
                          playCardFlipSound();
                          setSelectedLeftId(pair.id);
                        }}
                        className={`w-full min-h-[58px] p-3 rounded-2xl text-left text-xs sm:text-sm font-black transition cursor-pointer ${
                          isMatched
                            ? 'bg-emerald-100 border-2 border-emerald-300 text-emerald-700 opacity-65'
                            : isSelected
                              ? 'game-btn-sky -translate-y-0.5'
                              : 'game-card hover:brightness-[1.02] text-[#2C2218]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="leading-snug">{pair.left}</span>
                          {isMatched && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2.5">
                  <div className="text-[11px] font-black text-amber-700">2. เชื่อมคู่ความหมาย</div>
                  {rightShuffled.map((pair) => {
                    const isMatched = matchedIds.has(pair.id);
                    return (
                      <button
                        key={pair.id}
                        type="button"
                        disabled={isMatched || !selectedLeftId}
                        onClick={() => handleRightTap(pair)}
                        className={`w-full min-h-[58px] p-3 rounded-2xl text-left text-xs sm:text-sm font-bold transition cursor-pointer ${
                          isMatched
                            ? 'bg-emerald-100 border-2 border-emerald-300 text-emerald-700 opacity-65'
                            : selectedLeftId
                              ? 'game-btn-amber'
                              : 'game-slot text-[#8B775E]'
                        }`}
                      >
                        <span className="leading-snug">{pair.right}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* True 3D CSS Preserve-3D Flip Cards on Warm Game Board */
              <div className="game-panel p-3.5 sm:p-5 rounded-3xl grid grid-cols-3 sm:grid-cols-4 gap-3 game-perspective">
                {memoryCards.map((card, index) => {
                  const isFlipped = card.matched || flippedUids.includes(card.uid);
                  return (
                    <button
                      key={card.uid}
                      type="button"
                      disabled={card.matched}
                      onClick={() => handleFlipCard(card)}
                      className="relative min-h-[104px] sm:min-h-[116px] w-full text-center cursor-pointer focus-visible:outline-none group"
                    >
                      <div
                        className={`relative w-full h-full min-h-[104px] sm:min-h-[116px] transition-transform duration-300 game-preserve-3d ${
                          isFlipped ? 'game-rotate-y-180' : 'group-hover:-translate-y-1'
                        }`}
                      >
                        {/* Card Back (Bright Indigo Crest) */}
                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-violet-500 to-indigo-600 border-2 border-violet-300 border-b-4 border-b-indigo-800 p-2 flex flex-col items-center justify-center gap-1 shadow-md game-backface-hidden">
                          <div className="w-8 h-8 rounded-xl border-2 border-white/60 bg-white/20 flex items-center justify-center text-white font-mono font-black text-sm tabular-nums">
                            {index + 1}
                          </div>
                          <span className="text-[10px] font-mono font-black text-violet-100">FLIP</span>
                        </div>

                        {/* Card Front (Revealed Content) */}
                        <div
                          className={`absolute inset-0 rounded-2xl border-2 border-b-4 p-2.5 flex flex-col items-center justify-center shadow-md game-backface-hidden game-rotate-y-180 ${
                            card.matched
                              ? 'bg-emerald-100 border-emerald-400 border-b-emerald-600 text-emerald-900'
                              : 'bg-[#FFFDF5] border-amber-400 border-b-amber-600 text-[#2C2218]'
                          }`}
                        >
                          <span className="text-xs sm:text-sm font-black leading-snug break-words">
                            {card.text}
                          </span>
                          {card.matched && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-1 shrink-0" />
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {phase === 'GAME_OVER' && (
          <div className="max-w-xl mx-auto rounded-3xl game-panel p-5 sm:p-6 space-y-5">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 border-2 border-white border-b-4 border-b-amber-700 text-[#2C2218] flex items-center justify-center mx-auto shadow-md">
                <Trophy className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black text-[#2C2218] tabular-nums">
                {score.toLocaleString()} คะแนน
              </h3>
              <p className="text-xs font-bold text-[#6E5C46] tabular-nums">
                ใช้เวลา {elapsedSec} วินาที · พลาด {mistakes} ครั้ง
              </p>
              {rewarded && (
                <div className="game-slot p-2.5 rounded-2xl flex items-center justify-center gap-4 text-xs font-black tabular-nums">
                  <span className="text-amber-700 flex items-center gap-1">
                    <Flame className="w-4 h-4 text-amber-500" /> +{rewarded.exp} EXP
                  </span>
                  <span className="text-sky-700 flex items-center gap-1">
                    <Coins className="w-4 h-4 text-cyan-600" /> +{rewarded.gems} Gems
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-2 border-t border-[#E8D9B5] pt-4">
              <div className="text-xs font-black text-[#2C2218]">สรุปคู่ความรู้รอบนี้</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activePairs.map((pair) => (
                  <div key={pair.id} className="game-slot p-2.5 rounded-xl text-xs">
                    <div className="font-black text-[#2C2218]">
                      {pair.left} ↔ <span className="text-emerald-700">{pair.right}</span>
                    </div>
                    <div className="text-[11px] text-[#6E5C46] mt-0.5">{pair.noteTh}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPhase('TITLE_MENU')}
                className="game-btn-cream min-h-[46px] rounded-2xl text-xs font-black cursor-pointer"
              >
                เปลี่ยนวิชา
              </button>
              <button
                type="button"
                onClick={startRound}
                className="game-btn-violet min-h-[46px] rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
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
