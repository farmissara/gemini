import type { AuthUser, Student } from '../types';
import {
  CAMPUS_DATA_UPDATED_EVENT,
  loadSchoolFarmState,
  saveSchoolFarmState,
} from './campusDataStore';
import {
  getTodayBangkokDate,
  normalizeFarmState,
  resetDailyWaterFlagsIfNeeded,
  resolveStudentForUser,
  type CropId,
  type ProductId,
  type SchoolFarmState,
} from './schoolFarmEngine';
import {
  loadLifeCityState,
  saveLifeCityState,
  type CityActionResult,
  type LifeCityState,
} from './lifeCityEngine';

export interface CityAccountBundle {
  schoolId: string;
  userId: string;
  studentId?: string;
  cityState: LifeCityState;
  farmState: SchoolFarmState;
}

export function readCityAccountBundle(
  schoolId: string,
  userId: string,
  currentUser: AuthUser | null,
  students: Student[] = []
): CityAccountBundle {
  const safeSchoolId = schoolId || 'default-school';
  const safeUserId = userId || currentUser?.id || 'guest-farmer';
  const matchedStudent = resolveStudentForUser(currentUser, students);
  const ownerName =
    (matchedStudent ? `${matchedStudent.firstNameTh} ${matchedStudent.lastNameTh}` : '') ||
    currentUser?.fullNameTh ||
    currentUser?.fullNameEn ||
    'นักเรียน';
  const ownerRoom = matchedStudent ? `${matchedStudent.gradeLevel} ${matchedStudent.room}` : undefined;
  const todayDate = getTodayBangkokDate();

  const savedFarm = loadSchoolFarmState<Partial<SchoolFarmState>>(safeSchoolId, safeUserId);
  const normalizedFarm = normalizeFarmState(savedFarm, {
    schoolId: safeSchoolId,
    userId: safeUserId,
    studentId: matchedStudent?.id || currentUser?.studentRecordId,
    ownerName,
    ownerRoom,
  });
  const farmState = resetDailyWaterFlagsIfNeeded(normalizedFarm, todayDate);
  const cityState = loadLifeCityState(safeSchoolId, safeUserId, students);

  return {
    schoolId: safeSchoolId,
    userId: safeUserId,
    studentId: matchedStudent?.id || currentUser?.studentRecordId,
    cityState,
    farmState,
  };
}

export function applyCityAccountAction(params: {
  schoolId: string;
  userId: string;
  currentUser: AuthUser | null;
  students?: Student[];
  runAction: (cityState: LifeCityState, currentCoins: number) => CityActionResult;
  onEarnRewards?: (userId: string, exp: number, gems: number, isWin: boolean) => void;
}): {
  result: CityActionResult;
  cityState: LifeCityState;
  farmState: SchoolFarmState;
} {
  const bundle = readCityAccountBundle(
    params.schoolId,
    params.userId,
    params.currentUser,
    params.students || []
  );
  const result = params.runAction(bundle.cityState, bundle.farmState.coins);
  if (!result.ok) {
    return {
      result,
      cityState: bundle.cityState,
      farmState: bundle.farmState,
    };
  }

  saveLifeCityState(bundle.schoolId, bundle.userId, result.state);

  let nextFarm = bundle.farmState;
  const hasFarmSync =
    result.coinDelta !== 0 ||
    Boolean(result.xpGain) ||
    Boolean(result.barnDelta) ||
    Boolean(result.goodsDelta);

  if (hasFarmSync) {
    const nextBarn = { ...bundle.farmState.barn };
    if (result.barnDelta) {
      (Object.entries(result.barnDelta) as Array<[CropId, number]>).forEach(([k, delta]) => {
        nextBarn[k] = Math.max(0, (nextBarn[k] || 0) + delta);
      });
    }
    const nextGoods = { ...bundle.farmState.goods };
    if (result.goodsDelta) {
      (Object.entries(result.goodsDelta) as Array<[ProductId, number]>).forEach(([k, delta]) => {
        nextGoods[k] = Math.max(0, (nextGoods[k] || 0) + delta);
      });
    }
    nextFarm = {
      ...bundle.farmState,
      coins: Math.max(0, bundle.farmState.coins + result.coinDelta),
      farmXp: bundle.farmState.farmXp + (result.xpGain || 0),
      barn: nextBarn,
      goods: nextGoods,
      updatedAt: new Date().toISOString(),
    };
    saveSchoolFarmState(bundle.schoolId, bundle.userId, nextFarm, nextFarm.studentId);
  }

  if (
    params.onEarnRewards &&
    bundle.userId &&
    ((result.xpGain || 0) > 0 || (result.gemGain || 0) > 0)
  ) {
    params.onEarnRewards(bundle.userId, result.xpGain || 0, result.gemGain || 0, true);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(CAMPUS_DATA_UPDATED_EVENT, { detail: { schoolId: bundle.schoolId } })
    );
  }

  return {
    result,
    cityState: result.state,
    farmState: nextFarm,
  };
}
