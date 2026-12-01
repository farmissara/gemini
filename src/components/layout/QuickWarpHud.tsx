import React, { useEffect, useState } from 'react';
import {
  Coins,
  Compass,
  Gamepad2,
  LayoutDashboard,
  MonitorPlay,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { AppLanguage, AuthUser, PlayerScore, Student } from '../../types';
import { CAMPUS_DATA_UPDATED_EVENT } from '../../lib/campusDataStore';
import { readCityAccountBundle } from '../../lib/cityAccountSync';
import { getMaxEnergyForState } from '../../lib/lifeCityEngine';

export type QuickWarpTarget = 'dashboard' | 'classroom' | 'school_farm' | 'island';

export interface IslandTelemetrySnapshot {
  level: number;
  exp: number;
  gems: number;
  coins: number;
  energy: number;
  maxEnergy: number;
  day: number;
  hasPlayerScore: boolean;
}

export function useLiveIslandTelemetry(params: {
  schoolId?: string;
  currentUser: AuthUser | null;
  students?: Student[];
  playerScores?: PlayerScore[];
}): IslandTelemetrySnapshot {
  const { schoolId, currentUser, students = [], playerScores = [] } = params;
  const effectiveSchoolId = schoolId || currentUser?.schoolId || 'default-school';
  const effectiveUserId = currentUser?.id || 'guest-farmer';
  const [syncTick, setSyncTick] = useState(0);

  useEffect(() => {
    const bump = () => setSyncTick((v) => v + 1);
    window.addEventListener(CAMPUS_DATA_UPDATED_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(CAMPUS_DATA_UPDATED_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  void syncTick;
  const playerScore = playerScores.find((p) => p.userId === currentUser?.id);
  const exp = playerScore?.exp || 0;
  const gems = playerScore?.gems || 0;
  const level = Math.floor(exp / 500) + 1;

  const bundle = readCityAccountBundle(effectiveSchoolId, effectiveUserId, currentUser, students);
  const maxEnergy = getMaxEnergyForState(bundle.cityState);

  return {
    level,
    exp,
    gems,
    coins: bundle.farmState.coins,
    energy: bundle.cityState.energy,
    maxEnergy,
    day: bundle.cityState.day,
    hasPlayerScore: Boolean(playerScore),
  };
}

interface QuickWarpMenuProps {
  activeTarget: QuickWarpTarget | null;
  lang: AppLanguage;
  canWarpDashboard?: boolean;
  canWarpClassroom: boolean;
  canWarpSchoolFarm?: boolean;
  canWarpIsland: boolean;
  onWarp: (target: QuickWarpTarget) => void;
  variant?: 'default' | 'island' | 'compact';
  className?: string;
}

export const QuickWarpMenu: React.FC<QuickWarpMenuProps> = ({
  activeTarget,
  lang,
  canWarpDashboard = true,
  canWarpClassroom,
  canWarpSchoolFarm = false,
  canWarpIsland,
  onWarp,
  variant = 'default',
  className = '',
}) => {
  const items: {
    id: QuickWarpTarget;
    labelTh: string;
    labelEn: string;
    shortTh: string;
    shortEn: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }[] = [
    {
      id: 'dashboard',
      labelTh: 'แดชบอร์ด',
      labelEn: 'Dashboard',
      shortTh: 'หน้าหลัก',
      shortEn: 'Home',
      icon: LayoutDashboard,
      visible: canWarpDashboard,
    },
    {
      id: 'classroom',
      labelTh: 'ห้องเรียน',
      labelEn: 'Classroom',
      shortTh: 'ห้องเรียน',
      shortEn: 'Class',
      icon: MonitorPlay,
      visible: canWarpClassroom,
    },
    {
      id: 'school_farm',
      labelTh: 'เกม',
      labelEn: 'Game',
      shortTh: 'เกม',
      shortEn: 'Game',
      icon: Gamepad2,
      visible: canWarpSchoolFarm,
    },
    {
      id: 'island',
      labelTh: 'เมืองชีวิต 3D',
      labelEn: 'LifeTown 3D',
      shortTh: 'เมือง 3D',
      shortEn: 'LifeTown',
      icon: Compass,
      visible: canWarpIsland,
    },
  ];

  const visibleItems = items.filter((item) => item.visible);
  if (visibleItems.length <= 1) return null;

  const isIsland = variant === 'island';
  const isCompact = variant === 'compact';

  const containerCls = isIsland
    ? 'inline-flex items-center gap-0.5 rounded-xl bg-[#111B33] border border-white/12 p-0.5'
    : 'inline-flex items-center gap-0.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] p-0.5';

  return (
    <nav
      aria-label={lang === 'th' ? 'วาร์ปด่วน' : 'Quick Warp'}
      className={`${containerCls} ${className}`.trim()}
    >
      {visibleItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTarget === item.id;
        const isGameItem = item.id === 'island' || item.id === 'school_farm';

        let btnCls = '';
        if (isIsland) {
          btnCls = isActive
            ? isGameItem
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white/15 text-white'
            : 'text-slate-300 hover:text-white hover:bg-white/10';
        } else {
          btnCls = isActive
            ? isGameItem
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-[var(--color-card)] text-[var(--color-text-title)] shadow-xs border border-[var(--color-border)]/70'
            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] hover:bg-[var(--color-card)]/60';
        }

        return (
          <button
            key={item.id}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onWarp(item.id)}
            className={`${
              isCompact ? 'h-7 px-2 text-[11px] gap-1' : 'h-8 px-2.5 sm:px-3 text-xs gap-1.5'
            } rounded-[10px] font-semibold inline-flex items-center justify-center transition cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/45 ${btnCls}`}
          >
            <Icon
              className={`${isCompact ? 'w-3.5 h-3.5' : 'w-3.5 h-3.5'} shrink-0 ${
                isGameItem && !isActive
                  ? isIsland
                    ? 'text-cyan-300'
                    : 'text-indigo-500 dark:text-cyan-400'
                  : ''
              }`}
            />
            <span>
              {isCompact
                ? lang === 'th'
                  ? item.shortTh
                  : item.shortEn
                : lang === 'th'
                  ? item.labelTh
                  : item.labelEn}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

interface CentralHudTelemetryProps {
  telemetry: IslandTelemetrySnapshot;
  lang: AppLanguage;
  variant?: 'default' | 'island' | 'compact';
  onWarpToIsland?: () => void;
  showEnergy?: boolean;
  className?: string;
}

export const CentralHudTelemetry: React.FC<CentralHudTelemetryProps> = ({
  telemetry,
  lang,
  variant = 'default',
  onWarpToIsland,
  showEnergy = false,
  className = '',
}) => {
  const isIsland = variant === 'island';
  const isCompact = variant === 'compact';

  const baseTone = isIsland
    ? 'text-slate-100 hover:bg-white/10'
    : 'text-[var(--color-text-title)] hover:bg-[var(--color-card-subtle)]';

  const mutedSep = isIsland ? 'text-white/20' : 'text-[var(--color-border)]';

  const content = (
    <>
      <span
        className={`${
          isIsland ? 'text-cyan-300' : 'text-indigo-600 dark:text-cyan-300'
        } font-bold`}
        title={`EXP ${telemetry.exp.toLocaleString()}`}
      >
        Lv.{telemetry.level}
      </span>
      <span className={mutedSep} aria-hidden="true">
        ·
      </span>
      <span
        className={`inline-flex items-center gap-1 ${
          isIsland ? 'text-amber-300' : 'text-amber-600 dark:text-amber-300'
        }`}
        title={lang === 'th' ? 'เหรียญเมือง & สวน' : 'Island Coins'}
      >
        <Coins className="w-3.5 h-3.5 shrink-0" />
        <span>{telemetry.coins.toLocaleString()}</span>
      </span>
      <span className={mutedSep} aria-hidden="true">
        ·
      </span>
      <span
        className={`inline-flex items-center gap-1 ${
          isIsland ? 'text-cyan-300' : 'text-sky-600 dark:text-cyan-300'
        }`}
        title="Gems"
      >
        <Sparkles className="w-3.5 h-3.5 shrink-0" />
        <span>{telemetry.gems.toLocaleString()}</span>
      </span>
      {showEnergy && (
        <>
          <span className={`hidden sm:inline ${mutedSep}`} aria-hidden="true">
            ·
          </span>
          <span
            className={`hidden sm:inline-flex items-center gap-1 ${
              isIsland ? 'text-sky-300' : 'text-emerald-600 dark:text-emerald-300'
            }`}
            title={lang === 'th' ? 'พลังงาน' : 'Energy'}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span>
              {telemetry.energy}/{telemetry.maxEnergy}
            </span>
          </span>
        </>
      )}
    </>
  );

  const layoutCls = `inline-flex items-center ${
    isCompact ? 'gap-1.5 px-1.5 h-7 text-[11px]' : 'gap-2 px-2.5 h-8 text-xs'
  } rounded-xl font-mono font-bold tabular-nums whitespace-nowrap shrink-0 transition ${baseTone} ${className}`.trim();

  if (onWarpToIsland) {
    return (
      <button
        type="button"
        onClick={onWarpToIsland}
        title={lang === 'th' ? 'วาร์ปไปเมืองจำลองชีวิต LifeTown 3D' : 'Warp to LifeTown 3D'}
        className={`${layoutCls} cursor-pointer`}
      >
        {content}
      </button>
    );
  }

  return <div className={layoutCls}>{content}</div>;
};
