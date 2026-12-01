import React, { useEffect, useMemo, useState } from 'react';
import {
  Crown,
  Radio,
  Shield,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import type { AuthUser } from '../../types';
import {
  createGameGuild,
  createGameTournament,
  joinGameGuild,
  joinGameTournament,
  listGameGuilds,
  listTournamentEntries,
  type GameGuild,
  type GameTournamentEntry,
} from '../../lib/gamePlatformStore';

interface MultiplayerPlatformCenterProps {
  schoolId: string;
  currentUser: AuthUser | null;
  isStaff: boolean;
  embeddedMobile?: boolean;
}

export const MultiplayerPlatformCenter: React.FC<MultiplayerPlatformCenterProps> = ({
  schoolId,
  currentUser,
  isStaff,
  embeddedMobile = false,
}) => {
  const [guilds, setGuilds] = useState<GameGuild[]>([]);
  const [guildName, setGuildName] = useState('');
  const [guildId, setGuildId] = useState('');
  const [tournamentTitle, setTournamentTitle] = useState('ทัวร์นาเมนต์ความรู้ประจำสัปดาห์');
  const [joinCode, setJoinCode] = useState('');
  const [createdCode, setCreatedCode] = useState('');
  const [notice, setNotice] = useState('');
  const [entries, setEntries] = useState<GameTournamentEntry[]>([]);
  const [activeTournamentId, setActiveTournamentId] = useState('');
  const displayName = currentUser?.fullNameTh || currentUser?.fullNameEn || 'ผู้เล่น';

  const refreshGuilds = async () => setGuilds(await listGameGuilds(schoolId));
  useEffect(() => {
    void refreshGuilds();
  }, [schoolId]);

  const selectedGuild = useMemo(
    () => guilds.find((guild) => guild.id === guildId),
    [guilds, guildId]
  );

  const handleCreateGuild = async () => {
    if (!guildName.trim()) return;
    try {
      const created = await createGameGuild(schoolId, guildName);
      if (created) {
        setNotice(`สร้าง Guild "${created.nameTh}" สำเร็จ`);
        setGuildName('');
        await refreshGuilds();
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'สร้าง Guild ไม่สำเร็จ');
    }
  };

  const handleJoinGuild = async () => {
    if (!selectedGuild) return;
    try {
      const joined = await joinGameGuild(schoolId, selectedGuild.id);
      setNotice(joined ? `เข้าร่วม Guild "${selectedGuild.nameTh}" สำเร็จ` : 'เข้าร่วม Guild ไม่สำเร็จ');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'เข้าร่วม Guild ไม่สำเร็จ');
    }
  };

  const handleCreateTournament = async () => {
    try {
      const result = await createGameTournament({
        schoolId,
        titleTh: tournamentTitle,
        questionCount: 10,
      });
      setActiveTournamentId(result.id);
      setCreatedCode(result.joinCode);
      setNotice(`สร้าง Tournament สำเร็จ รหัส ${result.joinCode}`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'สร้าง Tournament ไม่สำเร็จ');
    }
  };

  const handleJoinTournament = async () => {
    if (!joinCode.trim()) return;
    try {
      const joined = await joinGameTournament({
        schoolId,
        joinCode,
        displayName,
        guildId: guildId || undefined,
      });
      setActiveTournamentId(joined.id);
      setNotice(`เข้าร่วม "${joined.title}" สำเร็จ`);
      setEntries(await listTournamentEntries(joined.id));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'ไม่พบ Tournament');
    }
  };

  const refreshEntries = async () => {
    if (!activeTournamentId) return;
    setEntries(await listTournamentEntries(activeTournamentId));
  };

  return (
    <section className={`${embeddedMobile ? 'space-y-3' : 'space-y-5'}`}>
      {notice && (
        <div className="rounded-xl border border-sky-300/50 bg-sky-500/8 px-3 py-2 text-xs text-sky-700">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-violet-600" />
            <h2 className="text-sm font-black text-[var(--color-text-title)]">Guild / ทีมชั้นเรียน</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
            <input
              value={guildName}
              onChange={(event) => setGuildName(event.target.value)}
              placeholder="ชื่อ Guild"
              className="h-9 px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs"
            />
            {isStaff && (
              <button
                type="button"
                onClick={() => void handleCreateGuild()}
                className="h-9 px-3 rounded-xl bg-violet-600 text-white text-xs font-black cursor-pointer"
              >
                สร้าง Guild
              </button>
            )}
          </div>
          <select
            value={guildId}
            onChange={(event) => setGuildId(event.target.value)}
            className="h-9 w-full px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs"
          >
            <option value="">เลือก Guild</option>
            {guilds.map((guild) => (
              <option key={guild.id} value={guild.id}>
                {guild.nameTh} · {guild.guildXp} XP
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!guildId}
            onClick={() => void handleJoinGuild()}
            className="h-9 w-full rounded-xl border border-violet-300/50 text-violet-700 text-xs font-black disabled:opacity-50 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 inline mr-1" />
            เข้าร่วม Guild
          </button>
        </div>

        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Swords className="w-5 h-5 text-amber-600" />
            <h2 className="text-sm font-black text-[var(--color-text-title)]">Tournament</h2>
            {createdCode && (
              <span className="ml-auto rounded-lg bg-amber-400/15 px-2 py-1 text-xs font-mono font-black text-amber-700">
                {createdCode}
              </span>
            )}
          </div>
          {isStaff && (
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
              <input
                value={tournamentTitle}
                onChange={(event) => setTournamentTitle(event.target.value)}
                className="h-9 px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs"
              />
              <button
                type="button"
                onClick={() => void handleCreateTournament()}
                className="h-9 px-3 rounded-xl bg-amber-500 text-slate-950 text-xs font-black cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5 inline mr-1" />
                สร้าง
              </button>
            </div>
          )}
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <input
              value={joinCode}
              onChange={(event) => setJoinCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              placeholder="รหัส 6 หลัก"
              className="h-9 px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-mono"
            />
            <button
              type="button"
              onClick={() => void handleJoinTournament()}
              className="h-9 px-3 rounded-xl bg-sky-500 text-white text-xs font-black cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5 inline mr-1" />
              เข้าร่วม
            </button>
          </div>
          {activeTournamentId && (
            <button
              type="button"
              onClick={() => void refreshEntries()}
              className="h-8 w-full rounded-lg border border-[var(--color-border)] text-xs font-bold cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 inline mr-1" />
              รีเฟรชอันดับ
            </button>
          )}
        </div>
      </div>

      {entries.length > 0 && (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 space-y-2">
          {entries.map((entry) => (
            <div
              key={entry.userId}
              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] px-3 py-2 text-xs"
            >
              <span className="font-black">
                #{entry.rankPosition} {entry.displayName}
              </span>
              <span className="font-mono font-black text-amber-700 tabular-nums">
                {entry.score} คะแนน · ถูก {entry.correctCount}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
