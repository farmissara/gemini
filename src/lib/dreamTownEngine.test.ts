import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDreamShopListing,
  buyOrSelectHouseColor,
  buyOrToggleExteriorDecor,
  buyRoomFurnitureToBag,
  calculateDreamRoomComfort,
  computeSchoolHonorBadge,
  createDefaultDreamTownState,
  DREAM_ROOM_GRID_SIZE,
  fulfillSupplyContract,
  generateTownDeliveryMission,
  getRoomFurnitureStorageCounts,
  hireNeighborGardenHelper,
  listTownResidentHouses,
  MARKET_PRICE_CAPS,
  markHelpedDreamNeighbor,
  placeRoomFurniture,
  purchaseAndPlaceRoomFurniture,
  removeDreamShopListing,
  removeRoomFurniture,
  RESIDENTIAL_LOT_SLOTS,
  rotateRoomFurniture,
  toggleLikeDreamNeighbor,
  TOWN_SUPPLY_CONTRACTS,
  unlockAndApplyRoomTheme,
  updateDreamWardrobe,
  updateRoomThemes,
  voteHouseContest,
  WARDROBE_CHARACTER_PRESETS,
  WARDROBE_HAIR_STYLES,
  WARDROBE_OUTFIT_STYLES,
} from './dreamTownEngine';
import { createInitialLifeCityState } from './lifeCityEngine';
import { createStarterDreamPlotBlocks } from './voxelLifeSim';

describe('dreamTownEngine — room decor, wardrobe, neighbor social & dream shop', () => {
  it('places, rotates, and removes 3D room furniture while preserving storage inventory counts', () => {
    const initial = createDefaultDreamTownState('school-1', 'user-1', 'ก้องเกียรติ');
    const baseComfort = calculateDreamRoomComfort(initial.roomDecor);
    assert.ok(baseComfort > 15);

    // Starter bed occupies (1,1) -> reject duplicate placement
    const collision = placeRoomFurniture(initial, 'sofa_lounge', 1, 1);
    assert.equal(collision.ok, false);

    // Out of bounds
    const oob = placeRoomFurniture(initial, 'sofa_lounge', DREAM_ROOM_GRID_SIZE, 2);
    assert.equal(oob.ok, false);

    // Purchase & place at empty tile (3, 3)
    const purchased = purchaseAndPlaceRoomFurniture(initial, 'gaming_rig', 3, 3, 500);
    assert.equal(purchased.ok, true);
    assert.equal(purchased.coinCost, 155);
    assert.equal(purchased.usedFromStorage, false);
    assert.equal(purchased.state.roomDecor.placedFurniture.length, initial.roomDecor.placedFurniture.length + 1);
    assert.ok(calculateDreamRoomComfort(purchased.state.roomDecor) > baseComfort);

    // Rotate newly placed furniture by 90 degrees
    const addedId = purchased.state.roomDecor.placedFurniture[purchased.state.roomDecor.placedFurniture.length - 1].id;
    const rotated = rotateRoomFurniture(purchased.state, addedId);
    const rotatedItem = rotated.roomDecor.placedFurniture.find((f) => f.id === addedId);
    assert.ok(rotatedItem && rotatedItem.rotY > 1.5);

    // Remove furniture -> moves to storage (owned = 1, placed = 0, availableInBag = 1)
    const removed = removeRoomFurniture(rotated, addedId);
    assert.equal(removed.roomDecor.placedFurniture.length, initial.roomDecor.placedFurniture.length);
    const bagStats = getRoomFurnitureStorageCounts(removed.roomDecor, 'gaming_rig');
    assert.equal(bagStats.owned, 1);
    assert.equal(bagStats.placed, 0);
    assert.equal(bagStats.availableInBag, 1);

    // Re-place from storage -> 0 coins!
    const replaced = purchaseAndPlaceRoomFurniture(removed, 'gaming_rig', 4, 4, 0);
    assert.equal(replaced.ok, true);
    assert.equal(replaced.usedFromStorage, true);
    assert.equal(replaced.coinCost, 0);

    // Buy directly to bag
    const boughtBag = buyRoomFurnitureToBag(replaced.state, 'piano_corner', 300);
    assert.equal(boughtBag.ok, true);
    assert.equal(boughtBag.coinCost, 165);
    assert.equal(getRoomFurnitureStorageCounts(boughtBag.state.roomDecor, 'piano_corner').availableInBag, 1);
  });

  it('updates and unlocks room wall/floor themes, exterior decor, house paint, and avatar wardrobe', () => {
    let state = createDefaultDreamTownState('school-1', 'user-1', 'พิมพ์ชนก');
    state = updateRoomThemes(state, { wallTheme: 'mint_sage', floorTheme: 'check_terrazzo' });
    assert.equal(state.roomDecor.wallTheme, 'mint_sage');
    assert.equal(state.roomDecor.floorTheme, 'check_terrazzo');

    // Paid wall theme requires coins
    const failWall = unlockAndApplyRoomTheme(state, 'wall', 'blush_sakura', 10);
    assert.equal(failWall.ok, false);
    const okWall = unlockAndApplyRoomTheme(state, 'wall', 'blush_sakura', 200);
    assert.equal(okWall.ok, true);
    assert.equal(okWall.coinCost, 55);
    assert.equal(okWall.state.roomDecor.wallTheme, 'blush_sakura');
    // Re-selecting unlocked theme is free
    const freeWall = unlockAndApplyRoomTheme(okWall.state, 'wall', 'blush_sakura', 0);
    assert.equal(freeWall.ok, true);
    assert.equal(freeWall.coinCost, 0);

    // Exterior 3D decor & house paint
    const extBuy = buyOrToggleExteriorDecor(freeWall.state, 'flower_garden', 200);
    assert.equal(extBuy.ok, true);
    assert.equal(extBuy.purchased, true);
    assert.equal(extBuy.installed, true);
    assert.ok(
      calculateDreamRoomComfort(extBuy.state.roomDecor, extBuy.state.equippedExteriorDecorIds) >
        calculateDreamRoomComfort(extBuy.state.roomDecor)
    );
    // Toggle off & back on is free
    const extHide = buyOrToggleExteriorDecor(extBuy.state, 'flower_garden', 0);
    assert.equal(extHide.ok, true);
    assert.equal(extHide.coinCost, 0);
    assert.equal(extHide.installed, false);

    const paintRes = buyOrSelectHouseColor(extHide.state, '#e11d48', 100);
    assert.equal(paintRes.ok, true);
    assert.equal(paintRes.coinCost, 50);
    assert.equal(paintRes.state.houseColorHex, '#e11d48');

    state = updateDreamWardrobe(paintRes.state, {
      hairStyle: 'ponytail',
      hatId: 'crown_star',
      outfitColor: '#f43f5e',
    });
    assert.equal(state.wardrobe.hairStyle, 'ponytail');
    assert.equal(state.wardrobe.hatId, 'crown_star');
    assert.equal(state.wardrobe.outfitColor, '#f43f5e');
  });

  it('assigns every student & town citizen a named residential house on non-overlapping lots', () => {
    const me = createDefaultDreamTownState('school-1', 'user-1', 'ธนภัทร');
    const city = createInitialLifeCityState('school-1', 'user-1');
    const students = [
      {
        id: 'stu-10',
        schoolId: 'school-1',
        studentIdNumber: '67010',
        firstNameTh: 'ณัฐชา',
        lastNameTh: 'ใจดี',
        gradeLevel: 'ม.2',
        room: '1',
        behaviorScore: 95,
      },
    ];
    const houses = listTownResidentHouses({
      schoolId: 'school-1',
      currentUserId: 'user-1',
      currentState: me,
      cityState: city,
      students: students as any,
    });
    assert.ok(houses.length >= 2);
    assert.ok(houses.length <= RESIDENTIAL_LOT_SLOTS.length);
    const natChaHouse = houses.find((h) => h.userId === 'stu-10');
    assert.ok(natChaHouse);
    assert.ok(natChaHouse.townNameTh.includes('ณัฐชา'));
    const lotNumbers = new Set(houses.map((h) => h.lotNumber));
    assert.equal(lotNumbers.size, houses.length);
  });

  it('toggles neighbor hearts, restricts daily neighbor help to once per day, and manages Dream Shop listings', () => {
    const base = createDefaultDreamTownState('school-1', 'user-1', 'ธนภัทร');

    const like1 = toggleLikeDreamNeighbor(base, 'stu-2');
    assert.equal(like1.liked, true);
    assert.ok(like1.state.likedNeighborIds.includes('stu-2'));

    const like2 = toggleLikeDreamNeighbor(like1.state, 'stu-2');
    assert.equal(like2.liked, false);
    assert.equal(like2.state.likedNeighborIds.includes('stu-2'), false);

    const help1 = markHelpedDreamNeighbor(like2.state, 'stu-2');
    assert.equal(help1.ok, true);
    const help2 = markHelpedDreamNeighbor(help1.state, 'stu-2');
    assert.equal(help2.ok, false);

    const added = addDreamShopListing(help1.state, {
      titleTh: 'ชานมไข่มุกห้อง 401',
      categoryTh: 'อาหาร & เครื่องดื่ม',
      priceCoins: 45,
    });
    assert.equal(added.ok, true);
    assert.equal(added.state.myShopItems.length, 1);
    assert.equal(added.state.myShopItems[0].priceCoins, 45);

    const cleared = removeDreamShopListing(added.state, added.state.myShopItems[0].id);
    assert.equal(cleared.myShopItems.length, 0);
  });

  it('builds personal starter dream plot voxel blocks cleanly', () => {
    const blocks = createStarterDreamPlotBlocks('มินตรา');
    assert.ok(blocks.length >= 25);
    assert.ok(blocks.every((b) => b.placedBy === 'มินตรา'));
  });

  it('enforces marketplace price caps and supports auction listings', () => {
    const base = createDefaultDreamTownState('school-1', 'user-1', 'ธนภัทร');
    const badTitle = addDreamShopListing(base, {
      titleTh: '   ',
      categoryTh: 'ผลผลิตฟาร์ม',
      priceCoins: 50,
    });
    assert.equal(badTitle.ok, false);

    const capped = addDreamShopListing(base, {
      titleTh: 'เมล่อนทองคำจำกัด',
      categoryTh: 'ผลผลิตฟาร์ม',
      priceCoins: 9999,
      listingMode: 'auction',
    });
    assert.equal(capped.ok, true);
    assert.equal(capped.cappedTo, MARKET_PRICE_CAPS['ผลผลิตฟาร์ม']);
    assert.equal(capped.state.myShopItems[0].priceCoins, MARKET_PRICE_CAPS['ผลผลิตฟาร์ม']);
    assert.equal(capped.state.myShopItems[0].listingMode, 'auction');
    assert.equal(capped.state.myShopItems[0].highestBidCoins, MARKET_PRICE_CAPS['ผลผลิตฟาร์ม']);
  });

  it('fulfills supply contracts with career synergy bonus and blocks duplicate same-day fulfillment', () => {
    const base = createDefaultDreamTownState('school-1', 'user-1', 'ธนภัทร');
    const contract = TOWN_SUPPLY_CONTRACTS[0];
    const matchedCareer = contract.bonusCareerIds[0];

    const insufficient = fulfillSupplyContract(base, contract.id, contract.inputCostCoins - 1, matchedCareer);
    assert.equal(insufficient.ok, false);

    const ok = fulfillSupplyContract(base, contract.id, 500, matchedCareer);
    assert.equal(ok.ok, true);
    assert.equal(ok.netCoinDelta, Math.round(contract.rewardCoins * 1.2) - contract.inputCostCoins);
    assert.equal(ok.xpGain, contract.rewardXp);
    assert.ok(ok.state.fulfilledContractIds?.includes(contract.id));

    const duplicate = fulfillSupplyContract(ok.state, contract.id, 500, matchedCareer);
    assert.equal(duplicate.ok, false);
  });

  it('handles weekly house contest voting (max 3, no self/duplicate) and daily garden helper hiring', () => {
    const base = createDefaultDreamTownState('school-1', 'user-1', 'ธนภัทร');

    const selfVote = voteHouseContest(base, base.userId);
    assert.equal(selfVote.ok, false);

    const v1 = voteHouseContest(base, 'n-1');
    assert.equal(v1.ok, true);
    const dup = voteHouseContest(v1.state, 'n-1');
    assert.equal(dup.ok, false);

    const v2 = voteHouseContest(v1.state, 'n-2');
    const v3 = voteHouseContest(v2.state, 'n-3');
    assert.equal(v3.ok, true);
    const v4 = voteHouseContest(v3.state, 'n-4');
    assert.equal(v4.ok, false);

    const failHire = hireNeighborGardenHelper(v3.state, 'n-1', 'สมชาย', 10);
    assert.equal(failHire.ok, false);
    const okHire = hireNeighborGardenHelper(v3.state, 'n-1', 'สมชาย', 100);
    assert.equal(okHire.ok, true);
    assert.equal(okHire.costCoins, 25);
    assert.equal(okHire.state.hiredHelperUserId, 'n-1');
    const dupHire = hireNeighborGardenHelper(okHire.state, 'n-2', 'สมหญิง', 100);
    assert.equal(dupHire.ok, false);
  });

  it('computes school honor badge tiers and generates 3D delivery missions', () => {
    assert.equal(
      computeSchoolHonorBadge({ attendanceRate: 96, gpax: 3.5, meritPoints: 25, demeritPoints: 0 }).tier,
      'merit_gold'
    );
    assert.equal(
      computeSchoolHonorBadge({ attendanceRate: 85, gpax: 3.3, meritPoints: 10, demeritPoints: 0 }).tier,
      'homework_champion'
    );
    assert.equal(
      computeSchoolHonorBadge({ attendanceRate: 90, gpax: 2.8, meritPoints: 5, demeritPoints: 0 }).tier,
      'attendance_star'
    );
    assert.equal(
      computeSchoolHonorBadge({ attendanceRate: 70, gpax: 2.4, meritPoints: 2, demeritPoints: 5 }).tier,
      'none'
    );

    const mission = generateTownDeliveryMission({
      careerId: 'chef_baker',
      houses: [],
      landmarks: [{ id: 'market', shortNameTh: 'ตลาดเมือง', enterX: 12, enterZ: -8 }],
      seed: 1,
    });
    assert.equal(mission.targetX, 12);
    assert.equal(mission.targetZ, -8);
    assert.ok(mission.rewardCoins > 0 && mission.durationSec > 0);
  });

  it('provides diverse male & female wardrobe presets, hairstyles, and persists gender/outfit fields', () => {
    const malePresets = WARDROBE_CHARACTER_PRESETS.filter((p) => p.gender === 'male');
    const femalePresets = WARDROBE_CHARACTER_PRESETS.filter((p) => p.gender === 'female');
    assert.ok(malePresets.length >= 4);
    assert.ok(femalePresets.length >= 4);
    assert.ok(WARDROBE_HAIR_STYLES.length >= 10);
    assert.ok(WARDROBE_OUTFIT_STYLES.length >= 6);

    const base = createDefaultDreamTownState('school-1', 'user-1', 'มินตรา');
    const updated = updateDreamWardrobe(base, femalePresets[1].wardrobe);
    assert.equal(updated.wardrobe.gender, 'female');
    assert.equal(updated.wardrobe.hairStyle, femalePresets[1].wardrobe.hairStyle);
    assert.equal(updated.wardrobe.outfitStyle, femalePresets[1].wardrobe.outfitStyle);
    assert.equal(updated.wardrobe.skinTone, femalePresets[1].wardrobe.skinTone);
    assert.equal(updated.wardrobe.faceStyle, femalePresets[1].wardrobe.faceStyle);
  });
});

