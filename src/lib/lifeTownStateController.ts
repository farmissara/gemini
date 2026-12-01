import type { LifeCityState } from './lifeCityEngine';
import { normalizeLifeCityState } from './lifeCityEngine';
import type { SchoolFarmState } from './schoolFarmEngine';
import { normalizeFarmState, resetDailyWaterFlagsIfNeeded } from './schoolFarmEngine';
import type { AuthUser, Student } from '../types';
import { getTodayBangkokDate } from './schoolFarmEngine';

export interface LifeTownBundle {
  cityState: LifeCityState;
  farmState: SchoolFarmState;
  revision: number;
}

export const createLifeTownActionId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export const normalizeLifeTownBundle = (
  schoolId: string,
  userId: string,
  cityRaw: Partial<LifeCityState> | null,
  farmRaw: Partial<SchoolFarmState> | null,
  currentUser: AuthUser | null,
  students: Student[] = []
): LifeTownBundle => {
  const cityState = normalizeLifeCityState(cityRaw, schoolId, userId, students);
  const ownerName =
    currentUser?.fullNameTh ||
    currentUser?.fullNameEn ||
    'ผู้เล่น';
  const farmState = resetDailyWaterFlagsIfNeeded(
    normalizeFarmState(farmRaw, {
      schoolId,
      userId,
      studentId: currentUser?.studentRecordId,
      ownerName,
    }),
    getTodayBangkokDate()
  );
  return {
    cityState,
    farmState,
    revision: Math.max(1, Number(cityState.revision || 1)),
  };
};
