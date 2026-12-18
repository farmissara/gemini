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
import type { AppLanguage, AuthUser, OrganizationType, PlayerScore, Student } from '../../types';
import { CAMPUS_DATA_UPDATED_EVENT } from '../../lib/campusDataStore';
import { normalizeOrganizationType } from '../../lib/orgTerminology';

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

const EMPTY_STUDENTS: Student[] = [];
const EMPTY_PLAYER_SCORES: PlayerScore[] = [];

export function useLiveIslandTelemetry(params: {
  schoolId?: string;
  currentUser: AuthUser | null;
  students?: Student[];
  playerScores?: PlayerScore[];
}): IslandTelemetrySnapshot {
  const {
    schoolId,
    currentUser,
    students = EMPTY_STUDENTS,
    playerScores = EMPTY_PLAYER_SCORES,
  } = params;
  const effectiveSchoolId = schoolId || currentUser?.schoolId || 'default-school';
  const effectiveUserId = currentUser?.id || 'guest-farmer';
  const [syncTick, setSyncTick] = useState(0);
  const [snapshot, setSnapshot] = useState<IslandTelemetrySnapshot>({
    level: 1,
    exp: 0,
    gems: 0,
    coins: 0,
    energy: 0,
    maxEnergy: 100,
    day: 1,
    hasPlayerScore: false,
  });

  useEffect(() => {
    const bump = () => setSyncTick((v) => v + 1);
    window.addEventListener(CAMPUS_DATA_UPDATED_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(CAMPUS_DATA_UPDATED_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void Promise.all([
        import('../../lib/cityAccountSync'),
        import('../../lib/lifeCityEngine'),
      ]).then(([cityAccountSync, lifeCityEngine]) => {
        if (!active) return;
        const playerScore = playerScores.find((p) => p.userId === currentUser?.id);
        const exp = playerScore?.exp || 0;
        const bundle = cityAccountSync.readCityAccountBundle(
          effectiveSchoolId,
          effectiveUserId,
          currentUser,
          students
        );
        const nextSnapshot: IslandTelemetrySnapshot = {
          level: Math.floor(exp / 500) + 1,
          exp,
          gems: playerScore?.gems || 0,
          coins: bundle.farmState.coins,
          energy: bundle.cityState.energy,
          maxEnergy: lifeCityEngine.getMaxEnergyForState(bundle.cityState),
          day: bundle.cityState.day,
          hasPlayerScore: Boolean(playerScore),
        };
        setSnapshot((prev) =>
          prev.level === nextSnapshot.level &&
          prev.exp === nextSnapshot.exp &&
          prev.gems === nextSnapshot.gems &&
          prev.coins === nextSnapshot.coins &&
          prev.energy === nextSnapshot.energy &&
          prev.maxEnergy === nextSnapshot.maxEnergy &&
          prev.day === nextSnapshot.day &&
          prev.hasPlayerScore === nextSnapshot.hasPlayerScore
            ? prev
            : nextSnapshot
        );
      }).catch((error: unknown) => {
        console.error('[Quick Warp] Could not load game telemetry:', error);
      });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [effectiveSchoolId, effectiveUserId, currentUser, students, playerScores, syncTick]);

  return snapshot;
}

interface QuickWarpMenuProps {
  activeTarget: QuickWarpTarget | null;
  lang: AppLanguage;
  organizationType?: OrganizationType;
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
  organizationType = 'school',
  canWarpDashboard = true,
  canWarpClassroom,
  canWarpSchoolFarm = false,
  canWarpIsland,
  onWarp,
  variant = 'default',
  className = '',
}) => {
  const resolvedOrg = normalizeOrganizationType(organizationType);
  const classroomLabelTh =
    resolvedOrg === 'school'
      ? 'ห้องเรียน'
      : resolvedOrg === 'training_center'
        ? 'ห้องอบรม'
        : 'ศูนย์อบรม';
  const classroomLabelEn = resolvedOrg === 'school' ? 'Classroom' : 'Training';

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
      labelTh: classroomLabelTh,
      labelEn: classroomLabelEn,
      shortTh: classroomLabelTh,
      shortEn: resolvedOrg === 'school' ? 'Class' : 'LMS',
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

  const hasDisplayUtility = /(?:^|\s)(?:hidden|block|inline-block|inline|flex|inline-flex|grid|inline-grid)(?:\s|$)/.test(className);
  const displayCls = hasDisplayUtility ? '' : 'inline-flex ';

  const containerCls = isIsland
    ? `${displayCls}items-center gap-0.5 rounded-xl bg-[#111B33] border border-white/12 p-0.5`
    : `${displayCls}items-center gap-0.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] p-0.5`;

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

  const hasDisplayUtility = /(?:^|\s)(?:hidden|block|inline-block|inline|flex|inline-flex|grid|inline-grid)(?:\s|$)/.test(className);
  const layoutCls = `${hasDisplayUtility ? '' : 'inline-flex '}items-center ${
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
