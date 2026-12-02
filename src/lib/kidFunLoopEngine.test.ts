import test from 'node:test';
import assert from 'node:assert/strict';
import {
  claimDailyLoginGift,
  claimFunFeverChest,
  claimKidStickerReward,
  collectCoinRushItem,
  countReadyKidFunRewards,
  createDefaultKidFunLoopState,
  FUN_FEVER_MAX_POINTS,
  incrementFunFeverPoint,
  ISLAND_COIN_RUSH_SPAWNS,
  spinLuckyMysteryWheel,
} from './kidFunLoopEngine.ts';
import { normalizeLifeCityState } from './lifeCityEngine.ts';
import { normalizeFarmState } from './schoolFarmEngine.ts';

test('kidFunLoopEngine — daily gift streak and lucky wheel award coins, energy, and prevent double claims', () => {
  const city = normalizeLifeCityState({}, 'sch-1', 'kid-1');
  const initial = createDefaultKidFunLoopState('sch-1', 'kid-1');
  assert.equal(initial.wheelSpinsAvailable, 1);

  const day1 = claimDailyLoginGift(initial, city, '2026-12-01');
  assert.equal(day1.ok, true);
  assert.equal(day1.funState.streakCount, 1);
  assert.equal(day1.funState.wheelSpinsAvailable, 2);
  assert.ok((day1.cityResult?.coinDelta || 0) >= 100);

  const duplicate = claimDailyLoginGift(day1.funState, city, '2026-12-01');
  assert.equal(duplicate.ok, false);

  const spin1 = spinLuckyMysteryWheel(day1.funState, city, 0.05);
  assert.equal(spin1.ok, true);
  assert.equal(spin1.funState.wheelSpinsAvailable, 1);
  assert.equal(spin1.funState.totalWheelSpins, 1);
  assert.ok((spin1.cityResult?.coinDelta || 0) > 0);
});

test('kidFunLoopEngine — fun fever bar fills to 4 and grants free wheel spin plus coin chest', () => {
  const city = normalizeLifeCityState({}, 'sch-1', 'kid-2');
  let fun = createDefaultKidFunLoopState('sch-1', 'kid-2');

  for (let i = 0; i < FUN_FEVER_MAX_POINTS; i++) {
    fun = incrementFunFeverPoint(fun).funState;
  }
  assert.equal(fun.feverPoints, FUN_FEVER_MAX_POINTS);

  const chest = claimFunFeverChest(fun, city);
  assert.equal(chest.ok, true);
  assert.equal(chest.funState.feverPoints, 0);
  assert.equal(chest.funState.feverChestsClaimed, 1);
  assert.equal(chest.funState.wheelSpinsAvailable, 2);
  assert.equal(chest.cityResult?.coinDelta, 90);
});

test('kidFunLoopEngine — sticker album tracks city progress and awards sticker rewards once', () => {
  const farm = normalizeFarmState(undefined, { schoolId: 'sch-1', userId: 'kid-3', ownerName: 'น้องต้นกล้า' });
  const city = normalizeLifeCityState(
    {
      treasureQuizzesWon: 1,
      openedChestIds: ['chest_1'],
      petId: 'thai_cat',
    },
    'sch-1',
    'kid-3'
  );
  const fun = createDefaultKidFunLoopState('sch-1', 'kid-3');

  const ready = countReadyKidFunRewards(fun, city, farm, '2026-12-01');
  assert.equal(ready.dailyGiftReady, true);
  assert.equal(ready.readyStickerCount >= 2, true);

  const claimPet = claimKidStickerReward(fun, city, farm, 'pet_bestie');
  assert.equal(claimPet.ok, true);
  assert.equal(claimPet.funState.claimedStickerIds.includes('pet_bestie'), true);
  assert.equal(claimPet.funState.wheelSpinsAvailable, 2);

  const repeat = claimKidStickerReward(claimPet.funState, city, farm, 'pet_bestie');
  assert.equal(repeat.ok, false);
});

test('kidFunLoopEngine — coin rush spawns award coins on touch and give bonus gem + spin when 10/10 cleared', () => {
  const city = normalizeLifeCityState({}, 'sch-1', 'kid-4');
  let fun = createDefaultKidFunLoopState('sch-1', 'kid-4');
  const firstId = ISLAND_COIN_RUSH_SPAWNS[0].id;

  const first = collectCoinRushItem(fun, city, firstId, '2026-12-01', 1);
  assert.equal(first.ok, true);
  assert.equal(first.completedAll, false);
  assert.equal(first.comboBonus, 0);
  fun = first.funState;

  const dup = collectCoinRushItem(fun, city, firstId, '2026-12-01', 2);
  assert.equal(dup.ok, false);

  const second = collectCoinRushItem(fun, city, ISLAND_COIN_RUSH_SPAWNS[1].id, '2026-12-01', 3);
  assert.equal(second.ok, true);
  assert.equal(second.comboBonus, 10);
  fun = second.funState;

  let lastResult = second;
  for (let i = 2; i < ISLAND_COIN_RUSH_SPAWNS.length; i++) {
    lastResult = collectCoinRushItem(fun, city, ISLAND_COIN_RUSH_SPAWNS[i].id, '2026-12-01', i + 1);
    fun = lastResult.funState;
  }

  assert.equal(lastResult.ok, true);
  assert.equal(lastResult.completedAll, true);
  assert.equal(lastResult.cityResult?.gemGain, 1);
  assert.equal(fun.wheelSpinsAvailable, 2);
});


