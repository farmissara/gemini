import type { Student } from '../types';
import {
  listDreamTownSnapshotsFromStore,
  listLifeCitySnapshotsFromStore,
  loadDreamTownFromStore,
  saveDreamTownToStore,
} from './campusDataStore';
import { getTodayBangkokDate } from './schoolFarmEngine';
import { HOME_TIERS, inferGenderFromThaiName, type LifeCityState } from './lifeCityEngine';

export const DREAM_ROOM_GRID_SIZE = 6;

export type WardrobeGender = 'male' | 'female' | 'neutral';
export type WardrobeOutfitStyle =
  | 'casual_tee'
  | 'school_uniform'
  | 'pleated_skirt'
  | 'hoodie_street'
  | 'sport_jersey'
  | 'thai_chut';
export type WardrobeFaceStyle = 'smile' | 'cheerful' | 'cool' | 'glasses';
export type WardrobeHairStyle =
  | 'short'
  | 'spiky'
  | 'side_part'
  | 'curly'
  | 'bob'
  | 'ponytail'
  | 'twin_tails'
  | 'long_wave'
  | 'bun_double'
  | 'cap';
export type WardrobeHatId = 'none' | 'sun_cap' | 'beret' | 'crown_star' | 'cat_ears';

export interface AvatarWardrobeConfig {
  gender?: WardrobeGender;
  skinTone?: string;
  outfitStyle?: WardrobeOutfitStyle;
  faceStyle?: WardrobeFaceStyle;
  hairStyle: WardrobeHairStyle;
  hairColor: string;
  outfitColor: string;
  hatId: WardrobeHatId;
  backpackColor: string;
}

export const WARDROBE_GENDERS: Array<{
  id: WardrobeGender;
  nameTh: string;
  descTh: string;
}> = [
  { id: 'male', nameTh: 'ผู้ชาย (Male)', descTh: 'ทรงผมเท่และชุดสไตล์หนุ่ม' },
  { id: 'female', nameTh: 'ผู้หญิง (Female)', descTh: 'ทรงผมยาว-น่ารักและชุดกระโปรง/สไบ' },
  { id: 'neutral', nameTh: 'อิสระ (Unisex)', descTh: 'ผสมสไตล์ได้อย่างอิสระทุกแบบ' },
];

export const WARDROBE_SKIN_TONES = [
  { hex: '#fde2cf', nameTh: 'ขาวอมชมพู' },
  { hex: '#fbd3b6', nameTh: 'ครีมอบอุ่น' },
  { hex: '#f1c298', nameTh: 'น้ำผึ้งธรรมชาติ' },
  { hex: '#dda372', nameTh: 'แทนทอง' },
  { hex: '#b57b50', nameTh: 'น้ำตาลอุ่น' },
  { hex: '#865439', nameTh: 'โกโก้เข้ม' },
];

export const WARDROBE_HAIR_STYLES: Array<{
  id: WardrobeHairStyle;
  nameTh: string;
  genderTag: 'male' | 'female' | 'all';
}> = [
  { id: 'short', nameTh: 'ผมสั้นคลาสสิก', genderTag: 'male' },
  { id: 'spiky', nameTh: 'ผมตั้งสไปกี้เท่', genderTag: 'male' },
  { id: 'side_part', nameTh: 'แสกข้างเกาหลี', genderTag: 'male' },
  { id: 'curly', nameTh: 'ผมลอนหยักศก', genderTag: 'male' },
  { id: 'bob', nameTh: 'ผมบ๊อบน่ารัก', genderTag: 'female' },
  { id: 'ponytail', nameTh: 'ผมหางม้าสูง', genderTag: 'female' },
  { id: 'twin_tails', nameTh: 'ทวินเทลสองข้าง', genderTag: 'female' },
  { id: 'long_wave', nameTh: 'ผมยาวลอนสลวย', genderTag: 'female' },
  { id: 'bun_double', nameTh: 'ดังโงะมวยคู่', genderTag: 'female' },
  { id: 'cap', nameTh: 'ทรงเปิดหน้า', genderTag: 'all' },
];

export const WARDROBE_OUTFIT_STYLES: Array<{
  id: WardrobeOutfitStyle;
  nameTh: string;
  genderTag: 'male' | 'female' | 'all';
}> = [
  { id: 'casual_tee', nameTh: 'เสื้อลำลอง & กางเกง', genderTag: 'all' },
  { id: 'school_uniform', nameTh: 'ชุดนักเรียน/นักศึกษา', genderTag: 'all' },
  { id: 'pleated_skirt', nameTh: 'เสื้อเชิ้ต & กระโปรงจีบ', genderTag: 'female' },
  { id: 'hoodie_street', nameTh: 'สตรีทฮู้ดดี้สุดคูล', genderTag: 'male' },
  { id: 'sport_jersey', nameTh: 'ชุดกีฬาคล่องตัว', genderTag: 'all' },
  { id: 'thai_chut', nameTh: 'ชุดไทยร่วมสมัย', genderTag: 'all' },
];

export const WARDROBE_FACE_STYLES: Array<{ id: WardrobeFaceStyle; nameTh: string }> = [
  { id: 'smile', nameTh: 'ยิ้มอบอุ่น' },
  { id: 'cheerful', nameTh: 'สดใสร่าเริง' },
  { id: 'cool', nameTh: 'มาดเท่คูลๆ' },
  { id: 'glasses', nameTh: 'สวมแว่นสายวิทย์ฯ' },
];

export interface WardrobeCharacterPreset {
  id: string;
  nameTh: string;
  gender: 'male' | 'female';
  subtitleTh: string;
  wardrobe: AvatarWardrobeConfig;
}

export const WARDROBE_CHARACTER_PRESETS: WardrobeCharacterPreset[] = [
  {
    id: 'm_scholar',
    nameTh: 'น้องภูผา นักเรียนคูล',
    gender: 'male',
    subtitleTh: 'แสกข้าง · ชุดนักเรียน · แว่นตา',
    wardrobe: {
      gender: 'male',
      skinTone: '#fbd3b6',
      outfitStyle: 'school_uniform',
      faceStyle: 'glasses',
      hairStyle: 'side_part',
      hairColor: '#1e293b',
      outfitColor: '#0ea5e9',
      hatId: 'none',
      backpackColor: '#4f46e5',
    },
  },
  {
    id: 'm_street',
    nameTh: 'พี่คิน สายสตรีท',
    gender: 'male',
    subtitleTh: 'ผมตั้ง · ฮู้ดดี้ · หมวกแก๊ป',
    wardrobe: {
      gender: 'male',
      skinTone: '#f1c298',
      outfitStyle: 'hoodie_street',
      faceStyle: 'cool',
      hairStyle: 'spiky',
      hairColor: '#312e81',
      outfitColor: '#1e293b',
      hatId: 'sun_cap',
      backpackColor: '#f59e0b',
    },
  },
  {
    id: 'm_sport',
    nameTh: 'กัปตันทิม นักกีฬา',
    gender: 'male',
    subtitleTh: 'ผมหยักศก · ชุดกีฬาสดใส',
    wardrobe: {
      gender: 'male',
      skinTone: '#dda372',
      outfitStyle: 'sport_jersey',
      faceStyle: 'cheerful',
      hairStyle: 'curly',
      hairColor: '#78350f',
      outfitColor: '#10b981',
      hatId: 'none',
      backpackColor: '#0ea5e9',
    },
  },
  {
    id: 'm_thai',
    nameTh: 'คุณหลวงน้อย ราชปะแตน',
    gender: 'male',
    subtitleTh: 'ผมสั้น · ชุดไทยร่วมสมัย',
    wardrobe: {
      gender: 'male',
      skinTone: '#f1c298',
      outfitStyle: 'thai_chut',
      faceStyle: 'smile',
      hairStyle: 'short',
      hairColor: '#1e293b',
      outfitColor: '#f59e0b',
      hatId: 'none',
      backpackColor: '#78350f',
    },
  },
  {
    id: 'f_school',
    nameTh: 'น้องมินท์ สาวนักเรียน',
    gender: 'female',
    subtitleTh: 'หางม้า · กระโปรงจีบ · ร่าเริง',
    wardrobe: {
      gender: 'female',
      skinTone: '#fde2cf',
      outfitStyle: 'pleated_skirt',
      faceStyle: 'cheerful',
      hairStyle: 'ponytail',
      hairColor: '#78350f',
      outfitColor: '#0ea5e9',
      hatId: 'none',
      backpackColor: '#f43f5e',
    },
  },
  {
    id: 'f_twintail',
    nameTh: 'น้องมิ้ว สายไอดอล',
    gender: 'female',
    subtitleTh: 'ทวินเทล · หูแมว · ฮู้ดดี้ชมพู',
    wardrobe: {
      gender: 'female',
      skinTone: '#fde2cf',
      outfitStyle: 'hoodie_street',
      faceStyle: 'smile',
      hairStyle: 'twin_tails',
      hairColor: '#be185d',
      outfitColor: '#f43f5e',
      hatId: 'cat_ears',
      backpackColor: '#8b5cf6',
    },
  },
  {
    id: 'f_artist',
    nameTh: 'พริมโรส นักวาดภาพ',
    gender: 'female',
    subtitleTh: 'ผมยาวลอน · หมวกเบเร่ต์ · แว่น',
    wardrobe: {
      gender: 'female',
      skinTone: '#fbd3b6',
      outfitStyle: 'pleated_skirt',
      faceStyle: 'glasses',
      hairStyle: 'long_wave',
      hairColor: '#b45309',
      outfitColor: '#8b5cf6',
      hatId: 'beret',
      backpackColor: '#f59e0b',
    },
  },
  {
    id: 'f_thai',
    nameTh: 'แม่หญิงบัวแก้ว สไบงาม',
    gender: 'female',
    subtitleTh: 'ดังโงะมวยคู่ · ชุดไทยสไบเฉียง',
    wardrobe: {
      gender: 'female',
      skinTone: '#f1c298',
      outfitStyle: 'thai_chut',
      faceStyle: 'smile',
      hairStyle: 'bun_double',
      hairColor: '#1e293b',
      outfitColor: '#f59e0b',
      hatId: 'crown_star',
      backpackColor: '#ec4899',
    },
  },
];

export const WARDROBE_HATS: Array<{ id: WardrobeHatId; nameTh: string }> = [
  { id: 'none', nameTh: 'ไม่สวมหมวก' },
  { id: 'sun_cap', nameTh: 'หมวกแก๊ป Cozy' },
  { id: 'beret', nameTh: 'หมวกเบเร่ต์ศิลปิน' },
  { id: 'crown_star', nameTh: 'มงกุฎดาว Dream' },
  { id: 'cat_ears', nameTh: 'ที่คาดหูแมว' },
];

export const WARDROBE_OUTFIT_COLORS = [
  { hex: '#4f46e5', nameTh: 'ครามโรงเรียน' },
  { hex: '#0ea5e9', nameTh: 'ฟ้าสดใส' },
  { hex: '#10b981', nameTh: 'เขียวมินต์' },
  { hex: '#f43f5e', nameTh: 'ชมพูเบอร์รี' },
  { hex: '#f59e0b', nameTh: 'เหลืองมัสตาร์ด' },
  { hex: '#8b5cf6', nameTh: 'ม่วงลาเวนเดอร์' },
  { hex: '#1e293b', nameTh: 'ดำมินิมอล' },
];

export const WARDROBE_HAIR_COLORS = [
  { hex: '#1e293b', nameTh: 'ดำธรรมชาติ' },
  { hex: '#78350f', nameTh: 'น้ำตาลเข้ม' },
  { hex: '#b45309', nameTh: 'คาราเมล' },
  { hex: '#312e81', nameTh: 'น้ำเงินมิดไนท์' },
  { hex: '#be185d', nameTh: 'ชมพูพาสเทล' },
  { hex: '#cbd5e1', nameTh: 'เทาเงิน' },
];

export type RoomWallTheme =
  | 'cream_warm'
  | 'sky_pastel'
  | 'mint_sage'
  | 'evening_slate'
  | 'blush_sakura'
  | 'amber_warmth';
export type RoomFloorTheme =
  | 'oak_warm'
  | 'birch_light'
  | 'check_terrazzo'
  | 'herringbone_walnut'
  | 'marble_cream';
export type RoomFurnitureType =
  | 'bed_cozy'
  | 'study_desk'
  | 'bookshelf'
  | 'sofa_lounge'
  | 'espresso_bar'
  | 'hydroponic_shelf'
  | 'gaming_rig'
  | 'potted_monstera'
  | 'dining_table'
  | 'tv_console'
  | 'wardrobe_cabinet'
  | 'piano_corner';

export type ExteriorDecorId =
  | 'wooden_fence'
  | 'flower_garden'
  | 'garden_lantern'
  | 'front_fountain'
  | 'swing_bench'
  | 'pet_kennel'
  | 'solar_roof'
  | 'arch_gate';

export interface RoomFurnitureDef {
  type: RoomFurnitureType;
  nameTh: string;
  descTh: string;
  costCoins: number;
  comfortPoints: number;
  accentHex: string;
}

export interface ExteriorDecorDef {
  id: ExteriorDecorId;
  nameTh: string;
  descTh: string;
  costCoins: number;
  comfortPoints: number;
  accentHex: string;
}

export const ROOM_FURNITURE_CATALOG: RoomFurnitureDef[] = [
  {
    type: 'bed_cozy',
    nameTh: 'เตียงนอนผ้าลินิน',
    descTh: 'เตียงไม้โอ๊คพร้อมหมอนอุ่นใจ',
    costCoins: 75,
    comfortPoints: 18,
    accentHex: '#f43f5e',
  },
  {
    type: 'study_desk',
    nameTh: 'โต๊ะอ่านหนังสือ & โน้ตบุ๊ก',
    descTh: 'มุมทำการบ้านและวิจัยทักษะ',
    costCoins: 85,
    comfortPoints: 16,
    accentHex: '#0ea5e9',
  },
  {
    type: 'bookshelf',
    nameTh: 'ชั้นหนังสือไม้สน',
    descTh: 'เก็บหนังสือเล่มโปรดหลากสี',
    costCoins: 65,
    comfortPoints: 14,
    accentHex: '#d97706',
  },
  {
    type: 'sofa_lounge',
    nameTh: 'โซฟาพักผ่อนสีครีม',
    descTh: 'รับแขกเวลาเพื่อนมาเยี่ยมบ้าน',
    costCoins: 105,
    comfortPoints: 20,
    accentHex: '#10b981',
  },
  {
    type: 'dining_table',
    nameTh: 'โต๊ะอาหารไม้โอ๊ค 4 ที่นั่ง',
    descTh: 'จัดปาร์ตี้อาหารกับเพื่อนบ้าน',
    costCoins: 90,
    comfortPoints: 16,
    accentHex: '#d97706',
  },
  {
    type: 'tv_console',
    nameTh: 'สมาร์ททีวี & ชั้นวางมินิมอล',
    descTh: 'มุมความบันเทิงและดูข่าวเมือง',
    costCoins: 135,
    comfortPoints: 21,
    accentHex: '#0284c7',
  },
  {
    type: 'wardrobe_cabinet',
    nameTh: 'ตู้เสื้อผ้าไม้สัก',
    descTh: 'เก็บชุดโปรดและของสะสมในห้อง',
    costCoins: 110,
    comfortPoints: 18,
    accentHex: '#b45309',
  },
  {
    type: 'espresso_bar',
    nameTh: 'เคาน์เตอร์กาแฟจิ๋ว',
    descTh: 'ชงโกโก้ & กาแฟต้อนรับเพื่อนบ้าน',
    costCoins: 125,
    comfortPoints: 22,
    accentHex: '#92400e',
  },
  {
    type: 'hydroponic_shelf',
    nameTh: 'ชั้นปลูกผักมินิในห้อง',
    descTh: 'เพิ่มความสดชื่นและออกซิเจน',
    costCoins: 95,
    comfortPoints: 17,
    accentHex: '#22c55e',
  },
  {
    type: 'piano_corner',
    nameTh: 'เปียโนไฟฟ้ามุมห้อง',
    descTh: 'แต่งเพลงและสร้างบรรยากาศอบอุ่น',
    costCoins: 165,
    comfortPoints: 24,
    accentHex: '#6366f1',
  },
  {
    type: 'gaming_rig',
    nameTh: 'มุมคอมพิวเตอร์ 2 จอ',
    descTh: 'สายครีเอเตอร์และเกมเมอร์',
    costCoins: 155,
    comfortPoints: 25,
    accentHex: '#8b5cf6',
  },
  {
    type: 'potted_monstera',
    nameTh: 'ต้นมอนสเตอร่าในกระถาง',
    descTh: 'ต้นไม้แต่งมุมห้อง Cozy',
    costCoins: 45,
    comfortPoints: 10,
    accentHex: '#16a34a',
  },
];

export const ROOM_WALL_THEMES: Array<{
  id: RoomWallTheme;
  nameTh: string;
  colorHex: string;
  costCoins: number;
}> = [
  { id: 'cream_warm', nameTh: 'วอลเปเปอร์ครีมอุ่น', colorHex: '#fef3c7', costCoins: 0 },
  { id: 'sky_pastel', nameTh: 'ฟ้าพาสเทล', colorHex: '#dbeafe', costCoins: 0 },
  { id: 'mint_sage', nameTh: 'เขียวมินต์สบายตา', colorHex: '#d1fae5', costCoins: 0 },
  { id: 'evening_slate', nameTh: 'โทนเข้มอบอุ่น', colorHex: '#334155', costCoins: 0 },
  { id: 'blush_sakura', nameTh: 'ซากุระพาสเทล', colorHex: '#fce7f3', costCoins: 55 },
  { id: 'amber_warmth', nameTh: 'วอลเปเปอร์ทองอบอุ่น', colorHex: '#fde68a', costCoins: 65 },
];

export const ROOM_FLOOR_THEMES: Array<{
  id: RoomFloorTheme;
  nameTh: string;
  colorHex: string;
  costCoins: number;
}> = [
  { id: 'oak_warm', nameTh: 'ไม้โอ๊คอบอุ่น', colorHex: '#b45309', costCoins: 0 },
  { id: 'birch_light', nameTh: 'ไม้เบิร์ชสว่าง', colorHex: '#e7cba9', costCoins: 0 },
  { id: 'check_terrazzo', nameTh: 'กระเบื้องเทอร์ราซโซ', colorHex: '#cbd5e1', costCoins: 0 },
  { id: 'herringbone_walnut', nameTh: 'ปาร์เก้วอลนัตหรู', colorHex: '#78350f', costCoins: 70 },
  { id: 'marble_cream', nameTh: 'หินอ่อนครีมมินิมอล', colorHex: '#f1f5f9', costCoins: 85 },
];

export const EXTERIOR_DECOR_CATALOG: ExteriorDecorDef[] = [
  {
    id: 'flower_garden',
    nameTh: 'แปลงดอกไม้หน้าบ้าน',
    descTh: 'ปลูกดอกไม้หลากสีหน้าบ้าน 3D เพิ่มความสดใส',
    costCoins: 70,
    comfortPoints: 10,
    accentHex: '#ec4899',
  },
  {
    id: 'garden_lantern',
    nameTh: 'โคมไฟสวนพลังงานแสง',
    descTh: 'ส่องสว่างสวยงามรอบบ้านยามเย็นและกลางคืน',
    costCoins: 85,
    comfortPoints: 11,
    accentHex: '#f59e0b',
  },
  {
    id: 'wooden_fence',
    nameTh: 'รั้วไม้สีขาวรอบบ้าน',
    descTh: 'ล้อมรั้วอาณาเขตบ้านส่วนตัวสุดอบอุ่น',
    costCoins: 90,
    comfortPoints: 12,
    accentHex: '#a16207',
  },
  {
    id: 'pet_kennel',
    nameTh: 'บ้านสัตว์เลี้ยงแสนรัก',
    descTh: 'บ้านไม้หลังน้อยหน้าบ้านสำหรับสัตว์เลี้ยงคู่ใจ',
    costCoins: 110,
    comfortPoints: 14,
    accentHex: '#fb923c',
  },
  {
    id: 'swing_bench',
    nameTh: 'ชิงช้าไม้ในสวนหน้าบ้าน',
    descTh: 'มุมพักผ่อนรับลมชมวิวเมือง LifeTown 3D',
    costCoins: 140,
    comfortPoints: 16,
    accentHex: '#10b981',
  },
  {
    id: 'arch_gate',
    nameTh: 'ซุ้มประตูไม้เลื้อยหน้าบ้าน',
    descTh: 'ซุ้มไม้ประดับดอกไม้ต้อนรับเพื่อนบ้าน',
    costCoins: 160,
    comfortPoints: 18,
    accentHex: '#22c55e',
  },
  {
    id: 'front_fountain',
    nameTh: 'น้ำพุหินอ่อนหน้าบ้าน',
    descTh: 'น้ำพุประดับลานบ้านเพิ่มความร่มรื่นและสง่างาม',
    costCoins: 180,
    comfortPoints: 22,
    accentHex: '#0ea5e9',
  },
  {
    id: 'solar_roof',
    nameTh: 'แผงโซลาร์เซลล์บนหลังคา',
    descTh: 'บ้านประหยัดพลังงานรักษ์โลก ช่วยเพิ่มคะแนนบ้าน',
    costCoins: 220,
    comfortPoints: 24,
    accentHex: '#2563eb',
  },
];

export const HOUSE_EXTERIOR_COLORS: Array<{
  hex: string;
  nameTh: string;
  costCoins: number;
}> = [
  { hex: '#7c3aed', nameTh: 'ม่วงลาเวนเดอร์ (เริ่มต้น)', costCoins: 0 },
  { hex: '#0ea5e9', nameTh: 'ฟ้านอร์ดิก (เริ่มต้น)', costCoins: 0 },
  { hex: '#e11d48', nameTh: 'แดงเบอร์รีอุ่น', costCoins: 50 },
  { hex: '#059669', nameTh: 'เขียวมรกตการ์เดน', costCoins: 50 },
  { hex: '#d97706', nameTh: 'ส้มเทอราคอตตา', costCoins: 55 },
  { hex: '#db2777', nameTh: 'ชมพูซากุระ', costCoins: 60 },
  { hex: '#1e293b', nameTh: 'เทาโมเดิร์นลอฟต์', costCoins: 65 },
  { hex: '#ca8a04', nameTh: 'ทองคลาสสิกวิลล่า', costCoins: 75 },
];

export interface TownResidentialLotSlot {
  index: number;
  x: number;
  z: number;
  rotY: number;
  zoneLabelTh: string;
}

// 16 collision-free residential plots across the flat island meadow & canal banks
export const RESIDENTIAL_LOT_SLOTS: TownResidentialLotSlot[] = [
  { index: 1, x: -31, z: -6, rotY: Math.PI / 2, zoneLabelTh: 'ซอยบ้านสวนตะวันตก' },
  { index: 2, x: -30, z: 17, rotY: Math.PI * 0.75, zoneLabelTh: 'ริมคลองบ้านตะวันตก' },
  { index: 3, x: -21, z: 18, rotY: Math.PI, zoneLabelTh: 'หมู่บ้าน Cozy ริมคลอง' },
  { index: 4, x: -10, z: 7, rotY: Math.PI / 2, zoneLabelTh: 'จัตุรัสกลางซอย 1' },
  { index: 5, x: -10, z: 31, rotY: Math.PI, zoneLabelTh: 'ฝั่งใต้ริมคลองตะวันตก' },
  { index: 6, x: -19, z: 30, rotY: Math.PI, zoneLabelTh: 'ย่านท่าเรืออารีน่า' },
  { index: 7, x: 10, z: 31, rotY: Math.PI, zoneLabelTh: 'ฝั่งใต้ริมคลองตะวันออก' },
  { index: 8, x: 17, z: 31, rotY: Math.PI, zoneLabelTh: 'สวนริมน้ำฝั่งใต้' },
  { index: 9, x: 18, z: 20, rotY: -Math.PI * 0.75, zoneLabelTh: 'ย่านโรงพยาบาลการ์เดน' },
  { index: 10, x: 31, z: 7, rotY: -Math.PI / 2, zoneLabelTh: 'ซอยธนาคารตะวันออก' },
  { index: 11, x: 31, z: -10, rotY: -Math.PI / 2, zoneLabelTh: 'ย่านธุรกิจตะวันออก' },
  { index: 12, x: 20, z: -27, rotY: 0, zoneLabelTh: 'เนินเขาตะวันออกเฉียงเหนือ' },
  { index: 13, x: -6, z: -31, rotY: 0, zoneLabelTh: 'ซอยซากุระตะวันตกวัด' },
  { index: 14, x: 6, z: -31, rotY: 0, zoneLabelTh: 'หมู่บ้านปัญญาชนข้างโรงเรียน' },
  { index: 15, x: -22, z: -26, rotY: 0, zoneLabelTh: 'ย่านหอสมุดตะวันตก' },
  { index: 16, x: -16, z: -29, rotY: 0, zoneLabelTh: 'ซอยซากุระทิศเหนือ' },
];

export interface RoomPlacedFurniture {
  id: string;
  type: RoomFurnitureType;
  gx: number;
  gz: number;
  rotY: number;
}

export interface DreamRoomDecorState {
  wallTheme: RoomWallTheme;
  floorTheme: RoomFloorTheme;
  placedFurniture: RoomPlacedFurniture[];
  ownedFurniture?: Partial<Record<RoomFurnitureType, number>>;
  unlockedWallThemes?: RoomWallTheme[];
  unlockedFloorThemes?: RoomFloorTheme[];
}

export type SchoolHonorBadgeTier = 'none' | 'attendance_star' | 'homework_champion' | 'merit_gold';

export type TownWorldStyle =
  | 'japanese_village'
  | 'thai_village'
  | 'cowboy_town'
  | 'chinese_village'
  | 'medieval_town'
  | 'fantasy_realm'
  | 'futuristic_city'
  | 'pirate_village';

export type TownSeasonTheme =
  | 'normal'
  | 'loy_krathong'
  | 'songkran'
  | 'science_fair'
  | TownWorldStyle;

export const TOWN_WORLD_STYLE_THEMES: TownWorldStyle[] = [
  'japanese_village',
  'thai_village',
  'cowboy_town',
  'chinese_village',
  'medieval_town',
  'fantasy_realm',
  'futuristic_city',
  'pirate_village',
];

export function isTownWorldStyle(theme: TownSeasonTheme): theme is TownWorldStyle {
  return TOWN_WORLD_STYLE_THEMES.some((style) => style === theme);
}

export interface DreamShopListing {
  id: string;
  sellerUserId: string;
  sellerNameTh: string;
  titleTh: string;
  categoryTh: 'ของตกแต่ง' | 'อาหาร & เครื่องดื่ม' | 'ผลผลิตฟาร์ม' | 'งานคราฟต์';
  priceCoins: number;
  listingMode?: 'fixed' | 'auction';
  highestBidCoins?: number;
  highestBidderNameTh?: string;
  createdAt: string;
}

export interface DreamTownState {
  version: 1;
  schoolId: string;
  userId: string;
  ownerNameTh: string;
  townNameTh: string;
  townMottoTh: string;
  wardrobe: AvatarWardrobeConfig;
  roomDecor: DreamRoomDecorState;
  houseColorHex: string;
  unlockedHouseColors: string[];
  ownedExteriorDecorIds: ExteriorDecorId[];
  equippedExteriorDecorIds: ExteriorDecorId[];
  likedNeighborIds: string[];
  helpedTodayIds: string[];
  helpedTodayDate: string;
  contestVotedIds?: string[];
  hiredHelperUserId?: string;
  hiredHelperNameTh?: string;
  hiredHelperDate?: string;
  fulfilledContractIds?: string[];
  fulfilledContractDate?: string;
  activeSeasonTheme?: TownSeasonTheme;
  myShopItems: DreamShopListing[];
  updatedAt: string;
}

export interface DreamNeighborCard {
  id: string;
  nameTh: string;
  townNameTh: string;
  homeNameTh: string;
  careerNameTh: string;
  heartsCount: number;
  contestVotesCount?: number;
  contestWinnerRank?: number;
  honorBadgeTier?: SchoolHonorBadgeTier;
  comfortScore: number;
  likedByMe: boolean;
  votedByMe?: boolean;
  helpedToday: boolean;
  isRealClassmate: boolean;
  shopItems: DreamShopListing[];
  wardrobe: AvatarWardrobeConfig;
  gender?: 'male' | 'female' | 'neutral';
  homeId: LifeCityState['homeId'];
  houseColorHex: string;
  equippedExteriorDecorIds: ExteriorDecorId[];
  roomDecor: DreamRoomDecorState;
  lotNumber?: number;
  plotX?: number;
  plotZ?: number;
  plotRotY?: number;
}

export interface TownResidentHouse {
  userId: string;
  ownerNameTh: string;
  shortNameTh: string;
  townNameTh: string;
  homeId: LifeCityState['homeId'];
  homeNameTh: string;
  careerNameTh: string;
  houseColorHex: string;
  equippedExteriorDecorIds: ExteriorDecorId[];
  comfortScore: number;
  heartsCount: number;
  contestVotesCount?: number;
  contestWinnerRank?: number;
  honorBadgeTier?: SchoolHonorBadgeTier;
  likedByMe: boolean;
  votedByMe?: boolean;
  helpedToday: boolean;
  isRealPlayer: boolean;
  plotX: number;
  plotZ: number;
  plotRotY: number;
  lotNumber: number;
  zoneLabelTh: string;
  roomDecor: DreamRoomDecorState;
  wardrobe: AvatarWardrobeConfig;
  gender?: 'male' | 'female' | 'neutral';
  shopItems: DreamShopListing[];
}

export const createDefaultWardrobe = (shirtHex = '#4f46e5'): AvatarWardrobeConfig => ({
  gender: 'neutral',
  skinTone: '#fbd3b6',
  outfitStyle: 'casual_tee',
  faceStyle: 'smile',
  hairStyle: 'short',
  hairColor: '#1e293b',
  outfitColor: shirtHex,
  hatId: 'none',
  backpackColor: '#f59e0b',
});

const STARTER_WALL_THEMES: RoomWallTheme[] = [
  'cream_warm',
  'sky_pastel',
  'mint_sage',
  'evening_slate',
];
const STARTER_FLOOR_THEMES: RoomFloorTheme[] = ['oak_warm', 'birch_light', 'check_terrazzo'];

export const createStarterRoomDecor = (): DreamRoomDecorState => ({
  wallTheme: 'cream_warm',
  floorTheme: 'oak_warm',
  placedFurniture: [
    { id: 'starter-bed', type: 'bed_cozy', gx: 1, gz: 1, rotY: 0 },
    { id: 'starter-desk', type: 'study_desk', gx: 4, gz: 1, rotY: 0 },
    { id: 'starter-plant', type: 'potted_monstera', gx: 1, gz: 4, rotY: 0 },
  ],
  ownedFurniture: {
    bed_cozy: 1,
    study_desk: 1,
    potted_monstera: 1,
  },
  unlockedWallThemes: [...STARTER_WALL_THEMES],
  unlockedFloorThemes: [...STARTER_FLOOR_THEMES],
});

export const createDefaultDreamTownState = (
  schoolId: string,
  userId: string,
  ownerNameTh = 'นักเรียน'
): DreamTownState => ({
  version: 1,
  schoolId,
  userId,
  ownerNameTh,
  townNameTh: `บ้านของ ${ownerNameTh.split(' ')[0] || ownerNameTh}`,
  townMottoTh: 'สร้างบ้านและเมืองในฝัน เรียนรู้และเติบโตไปด้วยกัน',
  wardrobe: createDefaultWardrobe(),
  roomDecor: createStarterRoomDecor(),
  houseColorHex: '#7c3aed',
  unlockedHouseColors: ['#7c3aed', '#0ea5e9'],
  ownedExteriorDecorIds: [],
  equippedExteriorDecorIds: [],
  likedNeighborIds: [],
  helpedTodayIds: [],
  helpedTodayDate: getTodayBangkokDate(),
  contestVotedIds: [],
  fulfilledContractIds: [],
  fulfilledContractDate: getTodayBangkokDate(),
  activeSeasonTheme: 'normal',
  myShopItems: [],
  updatedAt: new Date().toISOString(),
});

const syncOwnedFurnitureWithPlaced = (
  placed: RoomPlacedFurniture[],
  rawOwned?: Partial<Record<RoomFurnitureType, number>>
): Partial<Record<RoomFurnitureType, number>> => {
  const counts: Partial<Record<RoomFurnitureType, number>> = { ...(rawOwned || {}) };
  const placedCounts: Partial<Record<RoomFurnitureType, number>> = {};
  for (const item of placed) {
    placedCounts[item.type] = (placedCounts[item.type] || 0) + 1;
  }
  (Object.keys(placedCounts) as RoomFurnitureType[]).forEach((t) => {
    counts[t] = Math.max(counts[t] || 0, placedCounts[t] || 0);
  });
  return counts;
};

export const normalizeDreamTownState = (
  raw: Partial<DreamTownState> | null | undefined,
  schoolId: string,
  userId: string,
  ownerNameTh: string
): DreamTownState => {
  const base = createDefaultDreamTownState(schoolId, userId, ownerNameTh);
  if (!raw || typeof raw !== 'object') return base;
  const today = getTodayBangkokDate();
  const sameDay = raw.helpedTodayDate === today;
  const sameContractDay = raw.fulfilledContractDate === today;

  const placedFurniture = Array.isArray(raw.roomDecor?.placedFurniture)
    ? raw.roomDecor.placedFurniture
    : base.roomDecor.placedFurniture;
  const wallTheme = raw.roomDecor?.wallTheme || base.roomDecor.wallTheme;
  const floorTheme = raw.roomDecor?.floorTheme || base.roomDecor.floorTheme;
  const unlockedWallSet = new Set<RoomWallTheme>([
    ...STARTER_WALL_THEMES,
    ...(Array.isArray(raw.roomDecor?.unlockedWallThemes) ? raw.roomDecor.unlockedWallThemes : []),
    wallTheme,
  ]);
  const unlockedFloorSet = new Set<RoomFloorTheme>([
    ...STARTER_FLOOR_THEMES,
    ...(Array.isArray(raw.roomDecor?.unlockedFloorThemes) ? raw.roomDecor.unlockedFloorThemes : []),
    floorTheme,
  ]);

  const validExteriorIds = new Set<ExteriorDecorId>(EXTERIOR_DECOR_CATALOG.map((d) => d.id));
  const ownedExterior = Array.isArray(raw.ownedExteriorDecorIds)
    ? raw.ownedExteriorDecorIds.filter((id): id is ExteriorDecorId => validExteriorIds.has(id))
    : [];
  const equippedExterior = Array.isArray(raw.equippedExteriorDecorIds)
    ? raw.equippedExteriorDecorIds.filter((id): id is ExteriorDecorId => validExteriorIds.has(id))
    : ownedExterior;
  const mergedOwnedExterior = Array.from(new Set<ExteriorDecorId>([...ownedExterior, ...equippedExterior]));

  const houseColorHex = raw.houseColorHex || base.houseColorHex;
  const unlockedHouseColors = Array.from(
    new Set<string>([
      ...base.unlockedHouseColors,
      ...(Array.isArray(raw.unlockedHouseColors) ? raw.unlockedHouseColors : []),
      houseColorHex,
    ])
  );

  return {
    ...base,
    ...raw,
    schoolId,
    userId,
    ownerNameTh: raw.ownerNameTh || ownerNameTh,
    townNameTh: raw.townNameTh || base.townNameTh,
    townMottoTh: raw.townMottoTh || base.townMottoTh,
    wardrobe: {
      ...base.wardrobe,
      ...(raw.wardrobe || {}),
    },
    roomDecor: {
      wallTheme,
      floorTheme,
      placedFurniture,
      ownedFurniture: syncOwnedFurnitureWithPlaced(placedFurniture, raw.roomDecor?.ownedFurniture),
      unlockedWallThemes: Array.from(unlockedWallSet),
      unlockedFloorThemes: Array.from(unlockedFloorSet),
    },
    houseColorHex,
    unlockedHouseColors,
    ownedExteriorDecorIds: mergedOwnedExterior,
    equippedExteriorDecorIds: equippedExterior,
    likedNeighborIds: Array.isArray(raw.likedNeighborIds) ? raw.likedNeighborIds : [],
    helpedTodayIds: sameDay && Array.isArray(raw.helpedTodayIds) ? raw.helpedTodayIds : [],
    helpedTodayDate: today,
    contestVotedIds: Array.isArray(raw.contestVotedIds) ? raw.contestVotedIds : [],
    hiredHelperUserId: raw.hiredHelperDate === today ? raw.hiredHelperUserId : undefined,
    hiredHelperNameTh: raw.hiredHelperDate === today ? raw.hiredHelperNameTh : undefined,
    hiredHelperDate: raw.hiredHelperDate === today ? raw.hiredHelperDate : undefined,
    fulfilledContractIds: sameContractDay && Array.isArray(raw.fulfilledContractIds) ? raw.fulfilledContractIds : [],
    fulfilledContractDate: today,
    activeSeasonTheme: raw.activeSeasonTheme || 'normal',
    myShopItems: Array.isArray(raw.myShopItems) ? raw.myShopItems : [],
    updatedAt: raw.updatedAt || base.updatedAt,
  };
};

export const loadDreamTownState = (
  schoolId: string,
  userId: string,
  ownerNameTh = 'นักเรียน'
): DreamTownState => {
  const raw = loadDreamTownFromStore<Partial<DreamTownState>>(schoolId, userId);
  return normalizeDreamTownState(raw, schoolId, userId, ownerNameTh);
};

export const saveDreamTownState = (
  schoolId: string,
  userId: string,
  state: DreamTownState,
  studentId?: string
): void => {
  saveDreamTownToStore(schoolId, userId, state, studentId);
};

export const calculateDreamRoomComfort = (
  decor: DreamRoomDecorState,
  equippedExteriorDecorIds: ExteriorDecorId[] = []
): number => {
  const uniqueTypes = new Set<RoomFurnitureType>();
  let total = 15; // base cozy wall/floor bonus
  for (const item of decor.placedFurniture) {
    const def = ROOM_FURNITURE_CATALOG.find((f) => f.type === item.type);
    if (!def) continue;
    total += uniqueTypes.has(item.type) ? Math.round(def.comfortPoints * 0.4) : def.comfortPoints;
    uniqueTypes.add(item.type);
  }
  for (const extId of equippedExteriorDecorIds) {
    const extDef = EXTERIOR_DECOR_CATALOG.find((e) => e.id === extId);
    if (extDef) total += extDef.comfortPoints;
  }
  return Math.min(350, total);
};

export const getRoomFurnitureStorageCounts = (
  decor: DreamRoomDecorState,
  type: RoomFurnitureType
): { owned: number; placed: number; availableInBag: number } => {
  const placed = decor.placedFurniture.filter((f) => f.type === type).length;
  const owned = Math.max(placed, decor.ownedFurniture?.[type] || 0);
  return {
    owned,
    placed,
    availableInBag: Math.max(0, owned - placed),
  };
};

export const placeRoomFurniture = (
  state: DreamTownState,
  type: RoomFurnitureType,
  gx: number,
  gz: number,
  rotY = 0
): { ok: boolean; state: DreamTownState; errorTh?: string } => {
  if (gx < 0 || gx >= DREAM_ROOM_GRID_SIZE || gz < 0 || gz >= DREAM_ROOM_GRID_SIZE) {
    return { ok: false, state, errorTh: 'ตำแหน่งอยู่นอกขอบเขตห้อง (6×6)' };
  }
  const occupied = state.roomDecor.placedFurniture.some((f) => f.gx === gx && f.gz === gz);
  if (occupied) {
    return { ok: false, state, errorTh: 'ช่องนี้มีเฟอร์นิเจอร์วางอยู่แล้ว' };
  }
  const nextItem: RoomPlacedFurniture = {
    id: `furn-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    type,
    gx,
    gz,
    rotY,
  };
  const nextPlaced = [...state.roomDecor.placedFurniture, nextItem].slice(-24);
  return {
    ok: true,
    state: {
      ...state,
      roomDecor: {
        ...state.roomDecor,
        placedFurniture: nextPlaced,
        ownedFurniture: syncOwnedFurnitureWithPlaced(nextPlaced, state.roomDecor.ownedFurniture),
      },
      updatedAt: new Date().toISOString(),
    },
  };
};

export const purchaseAndPlaceRoomFurniture = (
  state: DreamTownState,
  type: RoomFurnitureType,
  gx: number,
  gz: number,
  currentCoins: number,
  rotY = 0
): {
  ok: boolean;
  state: DreamTownState;
  coinCost: number;
  usedFromStorage: boolean;
  errorTh?: string;
} => {
  const def = ROOM_FURNITURE_CATALOG.find((f) => f.type === type);
  const { availableInBag } = getRoomFurnitureStorageCounts(state.roomDecor, type);
  const usedFromStorage = availableInBag > 0;
  const coinCost = usedFromStorage ? 0 : def?.costCoins || 0;

  if (!usedFromStorage && currentCoins < coinCost) {
    return {
      ok: false,
      state,
      coinCost: 0,
      usedFromStorage: false,
      errorTh: `ต้องการ ${coinCost} เหรียญสำหรับซื้อ ${def?.nameTh || 'เฟอร์นิเจอร์'}`,
    };
  }

  const placedRes = placeRoomFurniture(state, type, gx, gz, rotY);
  if (!placedRes.ok) {
    return {
      ok: false,
      state,
      coinCost: 0,
      usedFromStorage,
      errorTh: placedRes.errorTh,
    };
  }

  return {
    ok: true,
    state: placedRes.state,
    coinCost,
    usedFromStorage,
  };
};

export const buyRoomFurnitureToBag = (
  state: DreamTownState,
  type: RoomFurnitureType,
  currentCoins: number
): { ok: boolean; state: DreamTownState; coinCost: number; errorTh?: string } => {
  const def = ROOM_FURNITURE_CATALOG.find((f) => f.type === type);
  const cost = def?.costCoins || 0;
  if (currentCoins < cost) {
    return {
      ok: false,
      state,
      coinCost: 0,
      errorTh: `ต้องการ ${cost} เหรียญสำหรับซื้อ ${def?.nameTh || 'สิ่งของ'}`,
    };
  }
  const currentOwned = getRoomFurnitureStorageCounts(state.roomDecor, type).owned;
  return {
    ok: true,
    coinCost: cost,
    state: {
      ...state,
      roomDecor: {
        ...state.roomDecor,
        ownedFurniture: {
          ...(state.roomDecor.ownedFurniture || {}),
          [type]: currentOwned + 1,
        },
      },
      updatedAt: new Date().toISOString(),
    },
  };
};

export const rotateRoomFurniture = (state: DreamTownState, id: string): DreamTownState => ({
  ...state,
  roomDecor: {
    ...state.roomDecor,
    placedFurniture: state.roomDecor.placedFurniture.map((f) =>
      f.id === id ? { ...f, rotY: Number(((f.rotY + Math.PI / 2) % (Math.PI * 2)).toFixed(2)) } : f
    ),
  },
  updatedAt: new Date().toISOString(),
});

export const removeRoomFurniture = (state: DreamTownState, id: string): DreamTownState => {
  const syncedOwned = syncOwnedFurnitureWithPlaced(
    state.roomDecor.placedFurniture,
    state.roomDecor.ownedFurniture
  );
  return {
    ...state,
    roomDecor: {
      ...state.roomDecor,
      placedFurniture: state.roomDecor.placedFurniture.filter((f) => f.id !== id),
      ownedFurniture: syncedOwned,
    },
    updatedAt: new Date().toISOString(),
  };
};

export const updateRoomThemes = (
  state: DreamTownState,
  patch: Partial<Pick<DreamRoomDecorState, 'wallTheme' | 'floorTheme'>>
): DreamTownState => ({
  ...state,
  roomDecor: {
    ...state.roomDecor,
    ...patch,
  },
  updatedAt: new Date().toISOString(),
});

export const unlockAndApplyRoomTheme = (
  state: DreamTownState,
  kind: 'wall' | 'floor',
  themeId: RoomWallTheme | RoomFloorTheme,
  currentCoins: number
): { ok: boolean; state: DreamTownState; coinCost: number; errorTh?: string } => {
  if (kind === 'wall') {
    const id = themeId as RoomWallTheme;
    const def = ROOM_WALL_THEMES.find((w) => w.id === id);
    const unlocked = new Set<RoomWallTheme>(state.roomDecor.unlockedWallThemes || STARTER_WALL_THEMES);
    const isOwned = unlocked.has(id) || (def?.costCoins || 0) === 0;
    const coinCost = isOwned ? 0 : def?.costCoins || 0;
    if (!isOwned && currentCoins < coinCost) {
      return {
        ok: false,
        state,
        coinCost: 0,
        errorTh: `ต้องการ ${coinCost} เหรียญเพื่อปลดล็อก ${def?.nameTh || 'สีผนัง'}`,
      };
    }
    unlocked.add(id);
    return {
      ok: true,
      coinCost,
      state: {
        ...state,
        roomDecor: {
          ...state.roomDecor,
          wallTheme: id,
          unlockedWallThemes: Array.from(unlocked),
        },
        updatedAt: new Date().toISOString(),
      },
    };
  }

  const id = themeId as RoomFloorTheme;
  const def = ROOM_FLOOR_THEMES.find((f) => f.id === id);
  const unlocked = new Set<RoomFloorTheme>(state.roomDecor.unlockedFloorThemes || STARTER_FLOOR_THEMES);
  const isOwned = unlocked.has(id) || (def?.costCoins || 0) === 0;
  const coinCost = isOwned ? 0 : def?.costCoins || 0;
  if (!isOwned && currentCoins < coinCost) {
    return {
      ok: false,
      state,
      coinCost: 0,
      errorTh: `ต้องการ ${coinCost} เหรียญเพื่อปลดล็อก ${def?.nameTh || 'ลายพื้น'}`,
    };
  }
  unlocked.add(id);
  return {
    ok: true,
    coinCost,
    state: {
      ...state,
      roomDecor: {
        ...state.roomDecor,
        floorTheme: id,
        unlockedFloorThemes: Array.from(unlocked),
      },
      updatedAt: new Date().toISOString(),
    },
  };
};

export const buyOrToggleExteriorDecor = (
  state: DreamTownState,
  decorId: ExteriorDecorId,
  currentCoins: number
): {
  ok: boolean;
  state: DreamTownState;
  coinCost: number;
  installed: boolean;
  purchased: boolean;
  errorTh?: string;
} => {
  const def = EXTERIOR_DECOR_CATALOG.find((d) => d.id === decorId);
  if (!def) {
    return { ok: false, state, coinCost: 0, installed: false, purchased: false, errorTh: 'ไม่พบของแต่งบ้านชิ้นนี้' };
  }
  const owned = new Set<ExteriorDecorId>(state.ownedExteriorDecorIds || []);
  const equipped = new Set<ExteriorDecorId>(state.equippedExteriorDecorIds || []);

  if (owned.has(decorId)) {
    const installed = !equipped.has(decorId);
    if (installed) equipped.add(decorId);
    else equipped.delete(decorId);
    return {
      ok: true,
      coinCost: 0,
      installed,
      purchased: false,
      state: {
        ...state,
        equippedExteriorDecorIds: Array.from(equipped),
        updatedAt: new Date().toISOString(),
      },
    };
  }

  if (currentCoins < def.costCoins) {
    return {
      ok: false,
      state,
      coinCost: 0,
      installed: false,
      purchased: false,
      errorTh: `ต้องการ ${def.costCoins} เหรียญสำหรับซื้อ ${def.nameTh}`,
    };
  }

  owned.add(decorId);
  equipped.add(decorId);
  return {
    ok: true,
    coinCost: def.costCoins,
    installed: true,
    purchased: true,
    state: {
      ...state,
      ownedExteriorDecorIds: Array.from(owned),
      equippedExteriorDecorIds: Array.from(equipped),
      updatedAt: new Date().toISOString(),
    },
  };
};

export const buyOrSelectHouseColor = (
  state: DreamTownState,
  colorHex: string,
  currentCoins: number
): {
  ok: boolean;
  state: DreamTownState;
  coinCost: number;
  purchased: boolean;
  errorTh?: string;
} => {
  const def = HOUSE_EXTERIOR_COLORS.find((c) => c.hex === colorHex);
  const unlocked = new Set<string>(state.unlockedHouseColors || ['#7c3aed', '#0ea5e9']);
  const isOwned = unlocked.has(colorHex) || (def?.costCoins || 0) === 0;
  const coinCost = isOwned ? 0 : def?.costCoins || 0;
  if (!isOwned && currentCoins < coinCost) {
    return {
      ok: false,
      state,
      coinCost: 0,
      purchased: false,
      errorTh: `ต้องการ ${coinCost} เหรียญเพื่อซื้อสีทาบ้าน ${def?.nameTh || ''}`,
    };
  }
  unlocked.add(colorHex);
  return {
    ok: true,
    coinCost,
    purchased: !isOwned,
    state: {
      ...state,
      houseColorHex: colorHex,
      unlockedHouseColors: Array.from(unlocked),
      updatedAt: new Date().toISOString(),
    },
  };
};

export const updateDreamWardrobe = (
  state: DreamTownState,
  patch: Partial<AvatarWardrobeConfig>
): DreamTownState => ({
  ...state,
  wardrobe: {
    ...state.wardrobe,
    ...patch,
  },
  updatedAt: new Date().toISOString(),
});

export const toggleLikeDreamNeighbor = (
  state: DreamTownState,
  neighborId: string
): { state: DreamTownState; liked: boolean } => {
  const exists = state.likedNeighborIds.includes(neighborId);
  const nextLikes = exists
    ? state.likedNeighborIds.filter((id) => id !== neighborId)
    : [...state.likedNeighborIds, neighborId];
  return {
    liked: !exists,
    state: {
      ...state,
      likedNeighborIds: nextLikes,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const markHelpedDreamNeighbor = (
  state: DreamTownState,
  neighborId: string
): { ok: boolean; state: DreamTownState; errorTh?: string } => {
  const today = getTodayBangkokDate();
  const baseIds = state.helpedTodayDate === today ? state.helpedTodayIds : [];
  if (baseIds.includes(neighborId)) {
    return { ok: false, state, errorTh: 'วันนี้คุณช่วยดูแลบ้านเพื่อนคนนี้แล้ว' };
  }
  return {
    ok: true,
    state: {
      ...state,
      helpedTodayDate: today,
      helpedTodayIds: [...baseIds, neighborId],
      updatedAt: new Date().toISOString(),
    },
  };
};

export const MARKET_PRICE_CAPS: Record<DreamShopListing['categoryTh'], number> = {
  'ผลผลิตฟาร์ม': 280,
  'อาหาร & เครื่องดื่ม': 350,
  'งานคราฟต์': 520,
  'ของตกแต่ง': 650,
};

export const addDreamShopListing = (
  state: DreamTownState,
  input: {
    titleTh: string;
    categoryTh: DreamShopListing['categoryTh'];
    priceCoins: number;
    listingMode?: 'fixed' | 'auction';
  }
): { ok: boolean; state: DreamTownState; cappedTo?: number; errorTh?: string } => {
  const cleanTitle = input.titleTh.trim();
  if (!cleanTitle) {
    return { ok: false, state, errorTh: 'กรุณากรอกชื่อสินค้าที่ต้องการวางขาย' };
  }
  const maxCap = MARKET_PRICE_CAPS[input.categoryTh] || 500;
  const rawPrice = Math.round(input.priceCoins || 50);
  const price = Math.max(10, Math.min(maxCap, rawPrice));
  const mode = input.listingMode === 'auction' ? 'auction' : 'fixed';
  const item: DreamShopListing = {
    id: `dshop-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    sellerUserId: state.userId,
    sellerNameTh: state.ownerNameTh,
    titleTh: cleanTitle.slice(0, 48),
    categoryTh: input.categoryTh,
    priceCoins: price,
    listingMode: mode,
    highestBidCoins: mode === 'auction' ? price : undefined,
    createdAt: new Date().toISOString(),
  };
  return {
    ok: true,
    cappedTo: rawPrice > maxCap ? maxCap : undefined,
    state: {
      ...state,
      myShopItems: [item, ...state.myShopItems].slice(0, 12),
      updatedAt: new Date().toISOString(),
    },
  };
};

export const removeDreamShopListing = (state: DreamTownState, listingId: string): DreamTownState => ({
  ...state,
  myShopItems: state.myShopItems.filter((item) => item.id !== listingId),
  updatedAt: new Date().toISOString(),
});

export const listDreamNeighborCards = (params: {
  schoolId: string;
  currentUserId: string;
  currentState: DreamTownState;
  cityState: LifeCityState;
  students: Student[];
}): DreamNeighborCard[] => {
  const allDreamSnapshots = listDreamTownSnapshotsFromStore<Partial<DreamTownState>>(params.schoolId);
  const allCitySnapshots = listLifeCitySnapshotsFromStore<LifeCityState>(params.schoolId);
  const today = getTodayBangkokDate();
  const helpedTodaySet = new Set(
    params.currentState.helpedTodayDate === today ? params.currentState.helpedTodayIds : []
  );

  // Tally real likes & contest votes across hydrated DreamTown snapshots
  const heartTally = new Map<string, number>();
  const contestVoteTally = new Map<string, number>();
  allDreamSnapshots.forEach((snap) => {
    (snap.likedNeighborIds || []).forEach((targetId) => {
      heartTally.set(targetId, (heartTally.get(targetId) || 0) + 1);
    });
    (snap.contestVotedIds || []).forEach((targetId) => {
      contestVoteTally.set(targetId, (contestVoteTally.get(targetId) || 0) + 1);
    });
  });

  const dreamByUser = new Map<string, DreamTownState>();
  allDreamSnapshots.forEach((snap) => {
    if (!snap.userId || snap.userId === params.currentUserId) return;
    dreamByUser.set(
      snap.userId,
      normalizeDreamTownState(snap, params.schoolId, snap.userId, snap.ownerNameTh || 'เพื่อนร่วมโรงเรียน')
    );
  });

  const cityByUser = new Map<string, LifeCityState>();
  allCitySnapshots.forEach((c) => {
    if (c.userId && c.userId !== params.currentUserId) {
      cityByUser.set(c.userId, c);
    }
  });

  const cards: DreamNeighborCard[] = [];
  const seenIds = new Set<string>([params.currentUserId]);
  const myContestVotes = new Set<string>(params.currentState.contestVotedIds || []);

  const assignSlot = (idx: number) => RESIDENTIAL_LOT_SLOTS[idx % RESIDENTIAL_LOT_SLOTS.length];

  // 1. Real classmates who have Dream Town or LifeCity snapshots
  const classmateIds = Array.from(
    new Set<string>([...Array.from(dreamByUser.keys()), ...Array.from(cityByUser.keys())])
  ).sort();

  classmateIds.forEach((uid) => {
    if (seenIds.has(uid)) return;
    seenIds.add(uid);
    const dSnap = dreamByUser.get(uid);
    const cSnap = cityByUser.get(uid);
    const stu = params.students.find((s) => s.id === uid || (cSnap?.studentId && s.id === cSnap.studentId));
    const nameTh =
      dSnap?.ownerNameTh ||
      cSnap?.ownerNameTh ||
      (stu ? `${stu.firstNameTh} ${stu.lastNameTh}` : `เพื่อนร่วมเรียน ${uid.slice(-4)}`);
    const homeId = cSnap?.homeId || 'dorm';
    const homeDef = HOME_TIERS.find((h) => h.id === homeId) || HOME_TIERS[0];
    const roomDecor = dSnap?.roomDecor || createStarterRoomDecor();
    const equippedExt = dSnap?.equippedExteriorDecorIds || [];
    const slot = assignSlot(cards.length);
    const comfort = calculateDreamRoomComfort(roomDecor, equippedExt);
    const honorBadgeTier = stu
      ? computeSchoolHonorBadge({
          attendanceRate: 92,
          gpax: stu.gpa || 3.1,
          meritPoints: Math.round((stu.behaviorScore || 80) * 0.25),
          demeritPoints: 0,
        }).tier
      : 'none';

    const resolvedClassmateGender: 'male' | 'female' | 'neutral' =
      dSnap?.wardrobe?.gender === 'male' || dSnap?.wardrobe?.gender === 'female'
        ? dSnap.wardrobe.gender
        : stu?.gender === 'male' || stu?.gender === 'female'
          ? stu.gender
          : (() => {
              const inferred = inferGenderFromThaiName(nameTh, stu?.prefixTh);
              return inferred === 'male' || inferred === 'female' ? inferred : 'neutral';
            })();
    const baseWardrobe = dSnap?.wardrobe || createDefaultWardrobe('#0ea5e9');

    cards.push({
      id: uid,
      nameTh,
      townNameTh: dSnap?.townNameTh || `บ้านของ ${nameTh.split(' ')[0]}`,
      homeNameTh: homeDef.nameTh,
      careerNameTh: cSnap?.careerId ? cSnap.careerId.replace('_', ' ') : 'นักเรียนโรงเรียน',
      heartsCount: (heartTally.get(uid) || 0) + 3,
      contestVotesCount: (contestVoteTally.get(uid) || 0) + Math.floor(comfort / 45),
      honorBadgeTier,
      comfortScore: comfort,
      likedByMe: params.currentState.likedNeighborIds.includes(uid),
      votedByMe: myContestVotes.has(uid),
      helpedToday: helpedTodaySet.has(uid),
      isRealClassmate: true,
      shopItems: dSnap?.myShopItems || [],
      wardrobe: { ...baseWardrobe, gender: resolvedClassmateGender },
      gender: resolvedClassmateGender,
      homeId,
      houseColorHex: dSnap?.houseColorHex || '#0ea5e9',
      equippedExteriorDecorIds: equippedExt,
      roomDecor,
      lotNumber: slot.index,
      plotX: slot.x,
      plotZ: slot.z,
      plotRotY: slot.rotY,
    });
  });

  // 2. Registered students in the school roster who haven't entered yet still receive their plot in town
  const paletteCycle = HOUSE_EXTERIOR_COLORS.map((c) => c.hex);
  params.students.forEach((stu, idx) => {
    if (seenIds.has(stu.id) || cards.length >= RESIDENTIAL_LOT_SLOTS.length) return;
    seenIds.add(stu.id);
    const fullName = `${stu.firstNameTh} ${stu.lastNameTh}`.trim() || stu.studentIdNumber;
    const starterRoom = createStarterRoomDecor();
    const slot = assignSlot(cards.length);
    const comfort = calculateDreamRoomComfort(starterRoom);
    const honorBadgeTier = computeSchoolHonorBadge({
      attendanceRate: 92,
      gpax: stu.gpa || 3.1,
      meritPoints: Math.round((stu.behaviorScore || 80) * 0.25),
      demeritPoints: 0,
    }).tier;
    const resolvedStudentGender: 'male' | 'female' | 'neutral' =
      stu.gender === 'male' || stu.gender === 'female'
        ? stu.gender
        : (() => {
            const inferred = inferGenderFromThaiName(fullName, stu.prefixTh);
            return inferred === 'male' || inferred === 'female' ? inferred : 'neutral';
          })();
    cards.push({
      id: stu.id,
      nameTh: fullName,
      townNameTh: `บ้านของ ${stu.firstNameTh || fullName}`,
      homeNameTh: HOME_TIERS[0].nameTh,
      careerNameTh: stu.gradeLevel ? `นักเรียน ${stu.gradeLevel}` : 'นักเรียนโรงเรียน',
      heartsCount: (heartTally.get(stu.id) || 0) + 2,
      contestVotesCount: (contestVoteTally.get(stu.id) || 0) + Math.floor(comfort / 45),
      honorBadgeTier,
      comfortScore: comfort,
      likedByMe: params.currentState.likedNeighborIds.includes(stu.id),
      votedByMe: myContestVotes.has(stu.id),
      helpedToday: helpedTodaySet.has(stu.id),
      isRealClassmate: true,
      shopItems: [],
      wardrobe: {
        ...createDefaultWardrobe(paletteCycle[idx % paletteCycle.length]),
        gender: resolvedStudentGender,
      },
      gender: resolvedStudentGender,
      homeId: 'dorm',
      houseColorHex: paletteCycle[(idx + 1) % paletteCycle.length],
      equippedExteriorDecorIds: idx % 2 === 0 ? ['flower_garden'] : ['garden_lantern'],
      roomDecor: starterRoom,
      lotNumber: slot.index,
      plotX: slot.x,
      plotZ: slot.z,
      plotRotY: slot.rotY,
    });
  });

  // 3. Cozy Town Citizens (NPC neighbors filling remaining slots)
  (params.cityState.citizens || []).forEach((c, idx) => {
    if (seenIds.has(c.id)) return;
    seenIds.add(c.id);
    const npcHome = HOME_TIERS[(idx + 1) % HOME_TIERS.length];
    const starterRoom = createStarterRoomDecor();
    const slot = assignSlot(cards.length);
    const sampleShop: DreamShopListing[] = [
      {
        id: `npc-shop-${c.id}`,
        sellerUserId: c.id,
        sellerNameTh: c.nameTh,
        titleTh: `${c.specialtyCrop} คัดพิเศษ`,
        categoryTh: 'ผลผลิตฟาร์ม',
        priceCoins: 35 + idx * 10,
        listingMode: idx % 2 === 1 ? 'auction' : 'fixed',
        highestBidCoins: idx % 2 === 1 ? 35 + idx * 10 : undefined,
        createdAt: today,
      },
    ];
    const comfort = 55 + c.gardenLevel * 12;
    const resolvedCitizenGender: 'male' | 'female' | 'neutral' =
      c.gender === 'male' || c.gender === 'female'
        ? c.gender
        : (() => {
            const inferred = inferGenderFromThaiName(c.nameTh);
            return inferred === 'male' || inferred === 'female' ? inferred : 'neutral';
          })();
    cards.push({
      id: c.id,
      nameTh: c.nameTh,
      townNameTh: `บ้านของ ${c.nameTh}`,
      homeNameTh: npcHome.nameTh,
      careerNameTh: c.roleTh,
      heartsCount: (heartTally.get(c.id) || 0) + 6 + idx * 2,
      contestVotesCount: (contestVoteTally.get(c.id) || 0) + 2 + idx,
      honorBadgeTier: idx === 0 ? 'merit_gold' : 'none',
      comfortScore: comfort,
      likedByMe: params.currentState.likedNeighborIds.includes(c.id),
      votedByMe: myContestVotes.has(c.id),
      helpedToday: helpedTodaySet.has(c.id),
      isRealClassmate: false,
      shopItems: sampleShop,
      wardrobe: {
        gender: resolvedCitizenGender,
        hairStyle: idx % 2 === 0 ? 'bob' : 'ponytail',
        hairColor: c.hairColor || '#1e293b',
        outfitColor: c.avatarColor || '#10b981',
        hatId: idx % 3 === 0 ? 'beret' : 'none',
        backpackColor: '#0ea5e9',
      },
      gender: resolvedCitizenGender,
      homeId: npcHome.id,
      houseColorHex: c.avatarColor || '#10b981',
      equippedExteriorDecorIds:
        idx % 2 === 0 ? ['flower_garden', 'wooden_fence'] : ['garden_lantern', 'swing_bench'],
      roomDecor: starterRoom,
      lotNumber: slot.index,
      plotX: slot.x,
      plotZ: slot.z,
      plotRotY: slot.rotY,
    });
  });

  // Assign top-3 Weekly House Contest ranks based on contestVotesCount + comfortScore
  const ranked = [...cards].sort(
    (a, b) =>
      (b.contestVotesCount || 0) * 10 + b.comfortScore - ((a.contestVotesCount || 0) * 10 + a.comfortScore)
  );
  const rankMap = new Map<string, number>();
  ranked.slice(0, 3).forEach((c, idx) => rankMap.set(c.id, idx + 1));
  cards.forEach((c) => {
    const r = rankMap.get(c.id);
    if (r) c.contestWinnerRank = r;
  });

  return cards;
};

export const listTownResidentHouses = (params: {
  schoolId: string;
  currentUserId: string;
  currentState: DreamTownState;
  cityState: LifeCityState;
  students: Student[];
  neighborCards?: DreamNeighborCard[];
}): TownResidentHouse[] => {
  const cards =
    params.neighborCards ||
    listDreamNeighborCards({
      schoolId: params.schoolId,
      currentUserId: params.currentUserId,
      currentState: params.currentState,
      cityState: params.cityState,
      students: params.students,
    });

  const houses: TownResidentHouse[] = [];
  for (let i = 0; i < cards.length && i < RESIDENTIAL_LOT_SLOTS.length; i++) {
    const card = cards[i];
    const slot = RESIDENTIAL_LOT_SLOTS[i];
    const shortName = card.nameTh.split(' ')[0] || card.nameTh;
    houses.push({
      userId: card.id,
      ownerNameTh: card.nameTh,
      shortNameTh: shortName,
      townNameTh: card.townNameTh,
      homeId: card.homeId,
      homeNameTh: card.homeNameTh,
      careerNameTh: card.careerNameTh,
      houseColorHex: card.houseColorHex,
      equippedExteriorDecorIds: card.equippedExteriorDecorIds,
      comfortScore: card.comfortScore,
      heartsCount: card.heartsCount,
      contestVotesCount: card.contestVotesCount,
      contestWinnerRank: card.contestWinnerRank,
      honorBadgeTier: card.honorBadgeTier,
      likedByMe: card.likedByMe,
      votedByMe: card.votedByMe,
      helpedToday: card.helpedToday,
      isRealPlayer: card.isRealClassmate,
      plotX: slot.x,
      plotZ: slot.z,
      plotRotY: slot.rotY,
      lotNumber: slot.index,
      zoneLabelTh: slot.zoneLabelTh,
      roomDecor: card.roomDecor,
      wardrobe: card.wardrobe,
      gender: card.gender,
      shopItems: card.shopItems,
    });
  }
  return houses;
};

// ============================================================================
// Feature 1: Marketplace Supply Contracts, Contest Voting & Garden Helper
// ============================================================================

export interface TownSupplyContract {
  id: string;
  titleTh: string;
  requesterCareerTh: string;
  supplierRoleTh: string;
  inputCostCoins: number;
  rewardCoins: number;
  rewardXp: number;
  bonusCareerIds: string[];
}

export const TOWN_SUPPLY_CONTRACTS: TownSupplyContract[] = [
  {
    id: 'contract-farm-to-cafe',
    titleTh: 'ส่งผลผลิตสวนสดสู่ร้านคาเฟ่เมือง',
    requesterCareerTh: 'เชฟคาเฟ่ & เบเกอรี',
    supplierRoleTh: 'เกษตรกร & สวนผัก',
    inputCostCoins: 40,
    rewardCoins: 78,
    rewardXp: 14,
    bonusCareerIds: ['chef_baker', 'organic_farmer'],
  },
  {
    id: 'contract-craft-to-decor',
    titleTh: 'ส่งไม้แปรรูปทำเฟอร์นิเจอร์แต่งบ้าน 3D',
    requesterCareerTh: 'สถาปนิก & ช่างแต่งบ้าน',
    supplierRoleTh: 'ช่างฝีมือ & คราฟต์',
    inputCostCoins: 65,
    rewardCoins: 118,
    rewardXp: 18,
    bonusCareerIds: ['architect_designer', 'entrepreneur'],
  },
  {
    id: 'contract-research-to-clinic',
    titleTh: 'ส่งสมุนไพรวิจัยสู่โรงพยาบาลชุมชน',
    requesterCareerTh: 'แพทย์ & พยาบาล',
    supplierRoleTh: 'นักวิจัย & เภสัชกร',
    inputCostCoins: 55,
    rewardCoins: 102,
    rewardXp: 16,
    bonusCareerIds: ['doctor_medic', 'tech_dev'],
  },
];

export const fulfillSupplyContract = (
  state: DreamTownState,
  contractId: string,
  currentCoins: number,
  careerId?: string
): {
  ok: boolean;
  state: DreamTownState;
  netCoinDelta: number;
  xpGain: number;
  messageTh: string;
  errorTh?: string;
} => {
  const contract = TOWN_SUPPLY_CONTRACTS.find((c) => c.id === contractId);
  if (!contract) {
    return { ok: false, state, netCoinDelta: 0, xpGain: 0, messageTh: '', errorTh: 'ไม่พบสัญญาซื้อขายนี้' };
  }
  const today = getTodayBangkokDate();
  const doneToday = state.fulfilledContractDate === today ? state.fulfilledContractIds || [] : [];
  if (doneToday.includes(contractId)) {
    return { ok: false, state, netCoinDelta: 0, xpGain: 0, messageTh: '', errorTh: 'ส่งมอบสัญญานี้ครบแล้ววันนี้' };
  }
  if (currentCoins < contract.inputCostCoins) {
    return {
      ok: false,
      state,
      netCoinDelta: 0,
      xpGain: 0,
      messageTh: '',
      errorTh: `ต้องใช้ทุนหมุนเวียน ${contract.inputCostCoins} เหรียญ`,
    };
  }
  const hasCareerSynergy = careerId ? contract.bonusCareerIds.includes(careerId) : false;
  const reward = hasCareerSynergy ? Math.round(contract.rewardCoins * 1.2) : contract.rewardCoins;
  const netCoinDelta = reward - contract.inputCostCoins;

  return {
    ok: true,
    netCoinDelta,
    xpGain: contract.rewardXp,
    messageTh: `ส่งมอบ "${contract.titleTh}" สำเร็จ! กำไรสุทธิ +${netCoinDelta}🪙${hasCareerSynergy ? ' (โบนัสสายอาชีพ +20%!)' : ''}`,
    state: {
      ...state,
      fulfilledContractDate: today,
      fulfilledContractIds: [...doneToday, contractId],
      updatedAt: new Date().toISOString(),
    },
  };
};

export const voteHouseContest = (
  state: DreamTownState,
  targetUserId: string
): { ok: boolean; state: DreamTownState; errorTh?: string } => {
  if (!targetUserId || targetUserId === state.userId) {
    return { ok: false, state, errorTh: 'ไม่สามารถโหวตบ้านตัวเองได้' };
  }
  const currentVotes = state.contestVotedIds || [];
  if (currentVotes.includes(targetUserId)) {
    return { ok: false, state, errorTh: 'คุณโหวตบ้านหลังนี้ไปแล้วในรอบสัปดาห์นี้' };
  }
  if (currentVotes.length >= 3) {
    return { ok: false, state, errorTh: 'โหวตได้สูงสุด 3 หลังต่อสัปดาห์' };
  }
  return {
    ok: true,
    state: {
      ...state,
      contestVotedIds: [...currentVotes, targetUserId],
      updatedAt: new Date().toISOString(),
    },
  };
};

export const hireNeighborGardenHelper = (
  state: DreamTownState,
  helperUserId: string,
  helperNameTh: string,
  currentCoins: number
): {
  ok: boolean;
  state: DreamTownState;
  costCoins: number;
  bonusCoins: number;
  errorTh?: string;
} => {
  const today = getTodayBangkokDate();
  if (state.hiredHelperDate === today && state.hiredHelperUserId) {
    return {
      ok: false,
      state,
      costCoins: 0,
      bonusCoins: 0,
      errorTh: `วันนี้จ้าง "${state.hiredHelperNameTh || 'เพื่อนบ้าน'}" ดูแลสวนไว้แล้ว`,
    };
  }
  const costCoins = 25;
  if (currentCoins < costCoins) {
    return {
      ok: false,
      state,
      costCoins: 0,
      bonusCoins: 0,
      errorTh: `ต้องการ ${costCoins} เหรียญเพื่อจ้างผู้ช่วยดูแลบ้านและสวน`,
    };
  }
  return {
    ok: true,
    costCoins,
    bonusCoins: 52,
    state: {
      ...state,
      hiredHelperUserId: helperUserId,
      hiredHelperNameTh: helperNameTh,
      hiredHelperDate: today,
      updatedAt: new Date().toISOString(),
    },
  };
};

// ============================================================================
// Feature 2 & 5: Thai Seasons, 3D Delivery Missions & School Honor Badges
// ============================================================================

export const TOWN_SEASON_THEMES: Array<{
  id: TownSeasonTheme;
  nameTh: string;
  descTh: string;
  accentHex: string;
}> = [
  { id: 'normal', nameTh: 'วันปกติสดใส', descTh: 'บรรยากาศเมืองสีเขียวสบายตา', accentHex: '#10b981' },
  { id: 'loy_krathong', nameTh: 'ลอยกระทงริมคลอง', descTh: 'กระทงประทีปลอยสว่างทั่วคลองกลางเมือง', accentHex: '#f59e0b' },
  { id: 'songkran', nameTh: 'เทศกาลสงกรานต์', descTh: 'ซุ้มดอกไม้และธงทิวต้อนรับปีใหม่ไทย', accentHex: '#0ea5e9' },
  { id: 'science_fair', nameTh: 'งานสัปดาห์วิทย์ฯ', descTh: 'หอคอยจรวดและวงโคจร STEM กลางเมือง', accentHex: '#8b5cf6' },
  { id: 'japanese_village', nameTh: 'หมู่บ้านญี่ปุ่น', descTh: 'ซากุระ ประตูโทริอิ โคมไฟ และบ้านไม้ญี่ปุ่น', accentHex: '#ec4899' },
  { id: 'thai_village', nameTh: 'หมู่บ้านไทย', descTh: 'เรือนไทยยกใต้ถุน นาข้าว วัด และเกวียน', accentHex: '#c26735' },
  { id: 'cowboy_town', nameTh: 'เมืองคาวบอย', descTh: 'เมืองตะวันตก ซาลูน คอกม้า และรถม้า', accentHex: '#b77932' },
  { id: 'chinese_village', nameTh: 'หมู่บ้านจีนโบราณ', descTh: 'หลังคามังกร โคมแดง และรถลากแบบจีน', accentHex: '#c62828' },
  { id: 'medieval_town', nameTh: 'ยุโรปยุคกลาง', descTh: 'บ้านไม้และหิน กำแพงเมือง และรถม้า', accentHex: '#566b83' },
  { id: 'fantasy_realm', nameTh: 'อาณาจักรแฟนตาซี', descTh: 'บ้านเวทมนตร์ ผลึกเรืองแสง และพาหนะวิเศษ', accentHex: '#8b5cf6' },
  { id: 'futuristic_city', nameTh: 'เมืองอนาคต', descTh: 'สถาปัตยกรรมล้ำยุค ชุดเทคโนโลยี และโฮเวอร์ไบค์', accentHex: '#06b6d4' },
  { id: 'pirate_village', nameTh: 'หมู่บ้านโจรสลัด', descTh: 'ท่าเรือ บ้านไม้ เรือใบ และเกวียนโจรสลัด', accentHex: '#1e7490' },
];

export interface TownDeliveryMission {
  id: string;
  titleTh: string;
  targetLabelTh: string;
  targetX: number;
  targetZ: number;
  durationSec: number;
  rewardCoins: number;
  rewardXp: number;
  missionKind?: 'delivery' | 'guardian_dispatch';
}

export function generateTownDeliveryMission(params: {
  careerId: string;
  houses: TownResidentHouse[];
  landmarks: Array<{ id: string; shortNameTh: string; enterX: number; enterZ: number }>;
  seed?: number;
}): TownDeliveryMission {
  const s = typeof params.seed === 'number' ? params.seed : Date.now();
  const useHouse = params.houses.length > 0 && s % 2 === 0;
  if (useHouse) {
    const house = params.houses[s % params.houses.length];
    return {
      id: `deliv-${s}`,
      titleTh: params.careerId === 'police_guard'
        ? `ลาดตระเวนดูแลความปลอดภัยหน้าบ้านของ ${house.shortNameTh}`
        : `ส่งออเดอร์อุ่นใจถึงหน้าบ้านของ ${house.shortNameTh}`,
      targetLabelTh: `บ้านของ ${house.shortNameTh}`,
      targetX: house.plotX + Math.sin(house.plotRotY) * 3.4,
      targetZ: house.plotZ + Math.cos(house.plotRotY) * 3.4,
      durationSec: 55,
      rewardCoins: 68,
      rewardXp: 15,
    };
  }
  const pool = params.landmarks.filter((l) => l.id !== 'lifestyle');
  const lm = pool[s % Math.max(1, pool.length)] || {
    id: 'community',
    shortNameTh: 'จัตุรัสกลางเมือง',
    enterX: 0,
    enterZ: 7,
  };
  return {
    id: `deliv-${s}`,
    titleTh: `ภารกิจส่งด่วนสู่ ${lm.shortNameTh}`,
    targetLabelTh: lm.shortNameTh,
    targetX: lm.enterX,
    targetZ: lm.enterZ,
    durationSec: 50,
    rewardCoins: 62,
    rewardXp: 14,
  };
}

export interface SchoolHonorBadgeInfo {
  tier: SchoolHonorBadgeTier;
  titleTh: string;
  descTh: string;
  colorHex: string;
}

export function computeSchoolHonorBadge(input: {
  attendanceRate: number | null;
  gpax: number;
  meritPoints: number;
  demeritPoints: number;
}): SchoolHonorBadgeInfo {
  const netMerit = Math.max(0, input.meritPoints - input.demeritPoints);
  if (input.attendanceRate !== null && input.attendanceRate >= 94 && netMerit >= 22 && input.gpax >= 3.3) {
    return {
      tier: 'merit_gold',
      titleTh: 'ธงเกียรติยศทองคำประจำเมือง',
      descTh: 'มาเรียนสม่ำเสมอ ความประพฤติดีเยี่ยม และผลการเรียนเด่น',
      colorHex: '#f59e0b',
    };
  }
  if (input.gpax >= 3.2 || netMerit >= 18) {
    return {
      tier: 'homework_champion',
      titleTh: 'โล่แชมป์ส่งงานและจิตอาสา',
      descTh: 'มีวินัยในการเรียนรู้และร่วมกิจกรรมโรงเรียนอย่างดี',
      colorHex: '#6366f1',
    };
  }
  if (input.attendanceRate !== null && input.attendanceRate >= 88) {
    return {
      tier: 'attendance_star',
      titleTh: 'ดาวเด่นมาเรียนสม่ำเสมอ',
      descTh: 'เข้าเรียนตรงเวลาและมีส่วนร่วมในชั้นเรียน',
      colorHex: '#10b981',
    };
  }
  return {
    tier: 'none',
    titleTh: 'พลเมือง LifeTown 3D',
    descTh: 'สะสมสถิติมาเรียนดีและแต้มบุญเพื่อปลดล็อกธงเกียรติยศหน้าบ้าน',
    colorHex: '#64748b',
  };
}

