import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDreamShopListing,
  calculateDreamRoomComfort,
  createDefaultDreamTownState,
  DREAM_ROOM_GRID_SIZE,
  markHelpedDreamNeighbor,
  placeRoomFurniture,
  removeDreamShopListing,
  removeRoomFurniture,
  rotateRoomFurniture,
  toggleLikeDreamNeighbor,
  updateDreamWardrobe,
  updateRoomThemes,
} from './dreamTownEngine';
import { createStarterDreamPlotBlocks } from './voxelLifeSim';

describe('dreamTownEngine — room decor, wardrobe, neighbor social & dream shop', () => {
  it('places, rotates, and removes 3D room furniture while enforcing grid & collision checks', () => {
    const initial = createDefaultDreamTownState('school-1', 'user-1', 'ก้องเกียรติ');
    const baseComfort = calculateDreamRoomComfort(initial.roomDecor);
    assert.ok(baseComfort > 15);

    // Starter bed occupies (1,1) -> reject duplicate placement
    const collision = placeRoomFurniture(initial, 'sofa_lounge', 1, 1);
    assert.equal(collision.ok, false);

    // Out of bounds
    const oob = placeRoomFurniture(initial, 'sofa_lounge', DREAM_ROOM_GRID_SIZE, 2);
    assert.equal(oob.ok, false);

    // Valid empty tile (3, 3)
    const placed = placeRoomFurniture(initial, 'gaming_rig', 3, 3);
    assert.equal(placed.ok, true);
    assert.equal(placed.state.roomDecor.placedFurniture.length, initial.roomDecor.placedFurniture.length + 1);
    assert.ok(calculateDreamRoomComfort(placed.state.roomDecor) > baseComfort);

    // Rotate newly placed furniture by 90 degrees
    const addedId = placed.state.roomDecor.placedFurniture[placed.state.roomDecor.placedFurniture.length - 1].id;
    const rotated = rotateRoomFurniture(placed.state, addedId);
    const rotatedItem = rotated.roomDecor.placedFurniture.find((f) => f.id === addedId);
    assert.ok(rotatedItem && rotatedItem.rotY > 1.5);

    // Remove furniture
    const removed = removeRoomFurniture(rotated, addedId);
    assert.equal(removed.roomDecor.placedFurniture.length, initial.roomDecor.placedFurniture.length);
  });

  it('updates room wall/floor themes and avatar wardrobe configuration', () => {
    let state = createDefaultDreamTownState('school-1', 'user-1', 'พิมพ์ชนก');
    state = updateRoomThemes(state, { wallTheme: 'mint_sage', floorTheme: 'check_terrazzo' });
    assert.equal(state.roomDecor.wallTheme, 'mint_sage');
    assert.equal(state.roomDecor.floorTheme, 'check_terrazzo');

    state = updateDreamWardrobe(state, {
      hairStyle: 'ponytail',
      hatId: 'crown_star',
      outfitColor: '#f43f5e',
    });
    assert.equal(state.wardrobe.hairStyle, 'ponytail');
    assert.equal(state.wardrobe.hatId, 'crown_star');
    assert.equal(state.wardrobe.outfitColor, '#f43f5e');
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
