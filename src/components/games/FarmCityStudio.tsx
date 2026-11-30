import React, { useCallback, useEffect, useState } from 'react';
import type { AppLanguage, AuthUser, PlayerScore, RewardItem } from '../../types';
import {
  INITIAL_PLAYER_SCORES,
  INITIAL_QUESTIONS,
  INITIAL_REWARD_ITEMS,
  INITIAL_SCHOOLS,
  INITIAL_STUDENTS,
} from '../../data/mockData';
import { computeRankTitle } from '../../lib/arcadeStore';
import { SchoolFarmGameView } from '../../views/SchoolFarmGameView';
import { ViewErrorBoundary } from '../common/ViewErrorBoundary';

const SCORES_STORAGE_KEY = 'baanpakkru_farm_city_scores_v1';
const REWARDS_STORAGE_KEY = 'baanpakkru_farm_city_rewards_v1';
const WORLD_STORAGE_KEY = 'baanpakkru_farm_city_world_v1';

const STUDIO_SCHOOL = INITIAL_SCHOOLS[0] || {
  id: 'sch-1',
  code: 'FARM-CITY',
  nameTh: 'เมืองจำลอง & ฟาร์มเกษตร',
  nameEn: 'Farm & City Studio',
  slug: 'farm-city',
  type: 'public' as const,
  province: 'กรุงเทพมหานคร',
  address: '',
  phone: '',
  email: '',
  primaryColor: '#059669',
  studentsCount: INITIAL_STUDENTS.length,
  teachersCount: 1,
  academicYear: '2569 (2026)',
  currentSemester: '1',
  createdAt: '2026-01-01',
  status: 'active' as const,
};

const GUEST_PLAYER_USER: AuthUser = {
  id: 'guest-farmer',
  email: 'player@farmcity.local',
  fullNameTh: 'ผู้เล่นฟาร์ม & เมืองจำลอง',
  fullNameEn: 'Farm & City Explorer',
  role: 'student',
  schoolId: STUDIO_SCHOOL.id,
  avatarUrl: '',
};

function createInitialPlayerScores(): PlayerScore[] {
  const guestScore: PlayerScore = {
    userId: GUEST_PLAYER_USER.id,
    name: GUEST_PLAYER_USER.fullNameTh,
    role: 'student',
    avatarUrl: '',
    exp: 250,
    gems: 120,
    rankTitle: computeRankTitle(250),
    battleWins: 0,
    streak: 1,
    dailyStreak: 1,
    equippedFrameId: 'frame-default',
    unlockedItemIds: [],
  };
  return [
    guestScore,
    ...INITIAL_PLAYER_SCORES.filter((p) => p.userId !== GUEST_PLAYER_USER.id),
  ];
}

function readStoredScores(): PlayerScore[] {
  if (typeof window === 'undefined') return createInitialPlayerScores();
  try {
    const raw = window.localStorage.getItem(SCORES_STORAGE_KEY);
    if (!raw) return createInitialPlayerScores();
    const parsed = JSON.parse(raw) as PlayerScore[];
    if (!Array.isArray(parsed) || parsed.length === 0) return createInitialPlayerScores();
    const hasGuest = parsed.some((p) => p.userId === GUEST_PLAYER_USER.id);
    return hasGuest ? parsed : [createInitialPlayerScores()[0], ...parsed];
  } catch {
    return createInitialPlayerScores();
  }
}

function readStoredRewards(): RewardItem[] {
  if (typeof window === 'undefined') return INITIAL_REWARD_ITEMS;
  try {
    const raw = window.localStorage.getItem(REWARDS_STORAGE_KEY);
    if (!raw) return INITIAL_REWARD_ITEMS;
    const parsed = JSON.parse(raw) as RewardItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_REWARD_ITEMS;
  } catch {
    return INITIAL_REWARD_ITEMS;
  }
}

function readStoredWorldMode(): 'farm' | 'city' {
  if (typeof window === 'undefined') return 'city';
  try {
    const raw = window.localStorage.getItem(WORLD_STORAGE_KEY);
    return raw === 'farm' ? 'farm' : 'city';
  } catch {
    return 'city';
  }
}

export interface FarmCityStudioProps {
  lang: AppLanguage;
  onOpenSchoolLogin: () => void;
}

export const FarmCityStudio: React.FC<FarmCityStudioProps> = ({
  lang,
  onOpenSchoolLogin,
}) => {
  const [playerScores, setPlayerScores] = useState<PlayerScore[]>(readStoredScores);
  const [rewardItems, setRewardItems] = useState<RewardItem[]>(readStoredRewards);
  const [worldMode, setWorldMode] = useState<'farm' | 'city'>(readStoredWorldMode);

  useEffect(() => {
    try {
      window.localStorage.setItem(SCORES_STORAGE_KEY, JSON.stringify(playerScores));
    } catch {
      // Ignore storage quota errors
    }
  }, [playerScores]);

  useEffect(() => {
    try {
      window.localStorage.setItem(REWARDS_STORAGE_KEY, JSON.stringify(rewardItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [rewardItems]);

  const handleWorldModeChange = useCallback((mode: 'farm' | 'city') => {
    setWorldMode(mode);
    try {
      window.localStorage.setItem(WORLD_STORAGE_KEY, mode);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const handleEarnRewards = useCallback(
    (userId: string, exp: number, gems: number, isWin: boolean) => {
      const targetId = userId || GUEST_PLAYER_USER.id;
      setPlayerScores((prev) => {
        const exists = prev.some((p) => p.userId === targetId);
        const list = exists
          ? prev
          : [
              ...prev,
              {
                userId: targetId,
                name: GUEST_PLAYER_USER.fullNameTh,
                role: 'student' as const,
                avatarUrl: '',
                exp: 0,
                gems: 0,
                rankTitle: computeRankTitle(0),
                battleWins: 0,
                streak: 1,
                dailyStreak: 1,
                equippedFrameId: 'frame-default',
                unlockedItemIds: [],
              },
            ];
        return list.map((p) => {
          if (p.userId !== targetId) return p;
          const nextExp = Math.max(0, p.exp + exp);
          const nextGems = Math.max(0, p.gems + gems);
          return {
            ...p,
            exp: nextExp,
            gems: nextGems,
            rankTitle: computeRankTitle(nextExp),
            battleWins: p.battleWins + (isWin ? 1 : 0),
          };
        });
      });
    },
    []
  );

  const handleRedeemReward = useCallback((itemId: string, costGems: number) => {
    setPlayerScores((prev) =>
      prev.map((p) => {
        if (p.userId !== GUEST_PLAYER_USER.id) return p;
        const unlocked = p.unlockedItemIds || [];
        return {
          ...p,
          gems: Math.max(0, p.gems - costGems),
          unlockedItemIds: unlocked.includes(itemId) ? unlocked : [...unlocked, itemId],
        };
      })
    );
    setRewardItems((prev) =>
      prev.map((item) =>
        item.id === itemId && item.stock > 0 ? { ...item, stock: item.stock - 1 } : item
      )
    );
  }, []);

  const handleEquipCosmetic = useCallback(
    (payload: { frameId?: string; title?: string }) => {
      setPlayerScores((prev) =>
        prev.map((p) => {
          if (p.userId !== GUEST_PLAYER_USER.id) return p;
          return {
            ...p,
            ...(payload.frameId !== undefined ? { equippedFrameId: payload.frameId } : {}),
            ...(payload.title !== undefined ? { equippedTitle: payload.title } : {}),
          };
        })
      );
    },
    []
  );

  return (
    <div className="h-dvh w-full overflow-hidden bg-gradient-to-b from-[#7DD3FC] via-[#BAE6FD] to-[#DCFCE7]">
      <ViewErrorBoundary
        resetKey={`farm-city-studio:${worldMode}`}
        lang={lang}
        viewName="FarmCityStudio"
      >
        <SchoolFarmGameView
          lang={lang}
          currentUser={GUEST_PLAYER_USER}
          currentRole="student"
          activeSchool={STUDIO_SCHOOL}
          students={INITIAL_STUDENTS}
          questions={INITIAL_QUESTIONS}
          playerScores={playerScores}
          rewardItems={rewardItems}
          initialWorldMode={worldMode}
          onWorldModeChange={handleWorldModeChange}
          onEarnRewards={handleEarnRewards}
          onRedeemReward={handleRedeemReward}
          onEquipCosmetic={handleEquipCosmetic}
          onOpenSchoolLogin={onOpenSchoolLogin}
        />
      </ViewErrorBoundary>
    </div>
  );
};
