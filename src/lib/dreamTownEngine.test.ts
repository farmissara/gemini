import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDreamShopListing,
  buyOrSelectHouseColor,
  buyOrToggleExteriorDecor,
  buyRoomFurnitureToBag,
  calculateDreamRoomComfort,
  createDefaultDreamTownState,
  DREAM_ROOM_GRID_SIZE,
  getRoomFurnitureStorageCounts,
  listTownResidentHouses,
  markHelpedDreamNeighbor,
  placeRoomFurniture,
  purchaseAndPlaceRoomFurniture,
  removeDreamShopListing,
  removeRoomFurniture,
  RESIDENTIAL_LOT_SLOTS,
  rotateRoomFurniture,
  toggleLikeDreamNeighbor,
  unlockAndApplyRoomTheme,
  updateDreamWardrobe,
  updateRoomThemes,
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
});
