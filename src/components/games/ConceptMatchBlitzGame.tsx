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
    <div className="h-full w-full flex flex-col bg-[#09090B] text-white overflow-hidden select-none">
      {/* Minimal Single-Row Top Bar */}
      <header className="shrink-0 h-13 px-3 sm:px-4 bg-zinc-950/95 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
            aria-label="กลับศูนย์เกม"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">ออก</span>
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <Grid2x2 className="w-4 h-4 text-violet-400 shrink-0" />
            <span className="text-sm font-extrabold tracking-tight text-white truncate">
              Match & Memory
            </span>
          </div>
        </div>

        {phase === 'PLAYING' && (
          <div className="flex items-center gap-3 text-xs shrink-0 tabular-nums">
            <span className="font-extrabold text-amber-300">{score.toLocaleString()}</span>
            <span className="text-zinc-400 font-mono">{elapsedSec}s</span>
            {combo >= 2 && <span className="font-black text-emerald-400">x{combo}</span>}
          </div>
        )}
      </header>

      <div className="relative flex-1 min-h-0 overflow-y-auto p-3 sm:p-5">
        {/* Ambient Enchanted Academy Table Backdrop */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 opacity-20">
          <img
            src={academyBoardImg}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#09090B]/70 via-[#09090B]/85 to-[#09090B]" />
        </div>

        {phase === 'TITLE_MENU' && (
          <div className="relative z-10 max-w-2xl mx-auto rounded-3xl bg-slate-950/92 border border-amber-400/25 overflow-hidden shadow-2xl">
            <div className="relative h-44 sm:h-48 overflow-hidden bg-gradient-to-br from-amber-950 via-slate-900 to-indigo-950">
              <img
                src={academyBoardImg}
                alt="โต๊ะเกมกระดานเวทมนตร์ประจำสถาบัน"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent"
              />
              <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono font-bold text-amber-300 uppercase tracking-wider">
                    Academy Arcane Table
                  </p>
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                    จับคู่คำศัพท์ & การ์ดความจำ 3 มิติ
                  </h2>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-violet-500/25 border border-violet-300/40 text-violet-200 flex items-center justify-center shrink-0 game-diorama-float">
                  <Grid2x2 className="w-5 h-5" />
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <p className="text-xs sm:text-sm text-slate-300">
                เลือกโหมดกระดาน 3 มิติและกลุ่มสาระที่อยากฝึก พลิกการ์ดและเชื่อมคู่ความรู้ทำคอมโบให้ไวที่สุด
              </p>

              {/* 3D Tactile Mode Selector */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setGameVariant('lightning_link')}
                  className={`p-3.5 rounded-2xl border border-b-4 text-left transition cursor-pointer active:border-b active:translate-y-[2px] ${
                    gameVariant === 'lightning_link'
                      ? 'bg-violet-500/20 border-violet-400 border-b-violet-600 text-white'
                      : 'bg-slate-900/90 border-white/10 border-b-slate-950 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="font-extrabold text-sm flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>จับคู่สายฟ้า 3D</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">แท่นศิลาเชื่อมคู่ความเร็วสูง</div>
                </button>

                <button
                  type="button"
                  onClick={() => setGameVariant('memory_flip')}
                  className={`p-3.5 rounded-2xl border border-b-4 text-left transition cursor-pointer active:border-b active:translate-y-[2px] ${
                    gameVariant === 'memory_flip'
                      ? 'bg-violet-500/20 border-violet-400 border-b-violet-600 text-white'
                      : 'bg-slate-900/90 border-white/10 border-b-slate-950 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="font-extrabold text-sm flex items-center gap-1.5">
                    <Grid2x2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>พลิกการ์ด 3 มิติ</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">การ์ดหมุน 180° บนกระดาน 12 ใบ</div>
                </button>
              </div>

              {/* 8-Strand Selector */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-200">เลือกสำรับวิชา</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {LEARNING_STRANDS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedStrand(s.id)}
                      className={`min-h-[54px] p-2.5 rounded-xl border border-b-2 text-left transition cursor-pointer ${
                        selectedStrand === s.id
                          ? 'bg-emerald-500/20 border-emerald-400 text-white'
                          : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-[10px] font-mono text-emerald-400 font-bold">{s.code}</div>
                      <div className="text-xs font-bold mt-0.5 line-clamp-1">{s.nameTh}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-1 space-y-3">
                <div className="text-xs text-slate-400 text-center">
                  สำรับที่เลือก: <strong className="text-white">{activeDeck.titleTh}</strong>
                </div>
                <button
                  type="button"
                  onClick={startRound}
                  className="w-full min-h-[52px] rounded-2xl bg-violet-500 hover:bg-violet-400 border-b-4 border-violet-700 active:border-b-0 active:translate-y-[3px] text-white font-black text-base flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap"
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
            <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-amber-400/20 space-y-2 backdrop-blur-md shadow-lg">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-100 truncate">{activeDeck.titleTh}</span>
                <span className="text-slate-300 tabular-nums shrink-0">
                  {matchedCount}/{activePairs.length} คู่ · พลาด {mistakes}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-950 overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 via-cyan-400 to-emerald-400 rounded-full transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {latestNote && (
              <div className="p-3 rounded-2xl bg-emerald-950/75 backdrop-blur-md border border-emerald-400/40 text-xs text-emerald-100 flex items-center gap-2 shadow-md">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="leading-snug">{latestNote}</span>
              </div>
            )}

            {gameVariant === 'lightning_link' ? (
              <div className="p-3 sm:p-5 rounded-3xl bg-slate-900/80 backdrop-blur-md border border-amber-400/20 shadow-2xl grid grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-2.5">
                  <div className="text-[11px] font-bold text-cyan-300">1. เลือกแท่นคำหลัก</div>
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
                        className={`w-full min-h-[58px] p-3 rounded-2xl border border-b-4 text-left text-xs sm:text-sm font-bold transition cursor-pointer active:border-b active:translate-y-[2px] ${
                          isMatched
                            ? 'bg-emerald-950/45 border-emerald-500/30 border-b-emerald-900 text-emerald-400/75 opacity-55'
                            : isSelected
                              ? 'bg-cyan-400 border-cyan-200 border-b-cyan-600 text-slate-950 shadow-[0_10px_24px_-8px_rgba(34,211,238,0.65)] -translate-y-0.5'
                              : 'bg-slate-800/95 border-white/15 border-b-slate-950 hover:border-cyan-400/60 text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="leading-snug">{pair.left}</span>
                          {isMatched && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2.5">
                  <div className="text-[11px] font-bold text-amber-300">2. เชื่อมคู่ความหมาย</div>
                  {rightShuffled.map((pair) => {
                    const isMatched = matchedIds.has(pair.id);
                    return (
                      <button
                        key={pair.id}
                        type="button"
                        disabled={isMatched || !selectedLeftId}
                        onClick={() => handleRightTap(pair)}
                        className={`w-full min-h-[58px] p-3 rounded-2xl border border-b-4 text-left text-xs sm:text-sm font-semibold transition cursor-pointer active:border-b active:translate-y-[2px] ${
                          isMatched
                            ? 'bg-emerald-950/45 border-emerald-500/30 border-b-emerald-900 text-emerald-400/75 opacity-55'
                            : selectedLeftId
                              ? 'bg-slate-800/95 border-amber-400/50 border-b-slate-950 hover:bg-amber-400 hover:border-b-amber-600 hover:text-slate-950 text-white shadow-md'
                              : 'bg-slate-900/75 border-white/10 border-b-slate-950 text-slate-400'
                        }`}
                      >
                        <span className="leading-snug">{pair.right}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* True 3D CSS Preserve-3D Flip Cards on Mahogany Table */
              <div className="p-3 sm:p-5 rounded-3xl bg-slate-900/75 backdrop-blur-md border border-amber-400/20 shadow-2xl grid grid-cols-3 sm:grid-cols-4 gap-3 game-perspective">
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
                        {/* Card Back (Ornate Academy Crest) */}
                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-slate-800 via-indigo-950 to-slate-900 border-2 border-amber-400/35 border-b-4 border-b-slate-950 p-2 flex flex-col items-center justify-center gap-1 shadow-lg game-backface-hidden">
                          <div className="w-8 h-8 rounded-xl border border-amber-400/35 bg-amber-400/10 flex items-center justify-center text-amber-300 font-mono font-black text-sm tabular-nums">
                            {index + 1}
                          </div>
                          <span className="text-[10px] font-mono text-slate-400">FLIP</span>
                        </div>

                        {/* Card Front (Revealed Content) */}
                        <div
                          className={`absolute inset-0 rounded-2xl border-2 border-b-4 p-2.5 flex flex-col items-center justify-center shadow-xl game-backface-hidden game-rotate-y-180 ${
                            card.matched
                              ? 'bg-emerald-950/90 border-emerald-400 border-b-emerald-700 text-emerald-100'
                              : 'bg-gradient-to-br from-violet-600 to-indigo-700 border-violet-300 border-b-indigo-900 text-white'
                          }`}
                        >
                          <span className="text-xs sm:text-sm font-bold leading-snug break-words">
                            {card.text}
                          </span>
                          {card.matched && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 mt-1 shrink-0" />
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
          <div className="max-w-xl mx-auto rounded-3xl bg-zinc-900 border border-white/10 p-5 sm:p-6 space-y-5">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-300 flex items-center justify-center mx-auto">
                <Trophy className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black text-white tabular-nums">
                {score.toLocaleString()} คะแนน
              </h3>
              <p className="text-xs text-zinc-400 tabular-nums">
                ใช้เวลา {elapsedSec} วินาที · พลาด {mistakes} ครั้ง
              </p>
              {rewarded && (
                <div className="flex items-center justify-center gap-4 pt-2 text-xs font-extrabold tabular-nums">
                  <span className="text-amber-300 flex items-center gap-1">
                    <Flame className="w-4 h-4" /> +{rewarded.exp} EXP
                  </span>
                  <span className="text-cyan-300 flex items-center gap-1">
                    <Coins className="w-4 h-4" /> +{rewarded.gems} Gems
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-2 border-t border-white/10 pt-4">
              <div className="text-xs font-bold text-zinc-300">สรุปคู่ความรู้รอบนี้</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activePairs.map((pair) => (
                  <div key={pair.id} className="p-2.5 rounded-xl bg-zinc-950/70 border border-white/10 text-xs">
                    <div className="font-bold text-white">
                      {pair.left} ↔ <span className="text-emerald-300">{pair.right}</span>
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">{pair.noteTh}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPhase('TITLE_MENU')}
                className="min-h-[48px] rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 cursor-pointer"
              >
                เปลี่ยนวิชา
              </button>
              <button
                type="button"
                onClick={startRound}
                className="min-h-[48px] rounded-2xl bg-violet-500 hover:bg-violet-400 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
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
