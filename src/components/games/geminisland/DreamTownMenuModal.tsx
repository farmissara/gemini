import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  Backpack,
  Blocks,
  Building2,
  Check,
  Clock,
  Compass,
  Crown,
  Gamepad2,
  Gavel,
  GraduationCap,
  Hammer,
  HandHeart,
  Heart,
  Home,
  LogIn,
  MapPin,
  Navigation,
  Palette,
  Plus,
  Receipt,
  Route,
  Search,
  Shirt,
  ShoppingBag,
  Sparkles,
  Sprout,
  Store,
  Trash2,
  Trophy,
  Users,
  Video,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  MARKET_PRICE_CAPS,
  TOWN_SUPPLY_CONTRACTS,
  WARDROBE_CHARACTER_PRESETS,
  WARDROBE_FACE_STYLES,
  WARDROBE_GENDERS,
  WARDROBE_HAIR_COLORS,
  WARDROBE_HAIR_STYLES,
  WARDROBE_HATS,
  WARDROBE_OUTFIT_COLORS,
  WARDROBE_OUTFIT_STYLES,
  WARDROBE_SKIN_TONES,
  type AvatarWardrobeConfig,
  type DreamNeighborCard,
  type DreamShopListing,
  type DreamTownState,
  type SchoolHonorBadgeInfo,
  type TownSupplyContract,
} from '../../../lib/dreamTownEngine';
import { farmAudio } from '../../../lib/farmAudioEngine';
import {
  ISLAND_LANDMARKS,
  ISLAND_ZONES,
  type IslandLandmarkId,
} from './islandProceduralAssets';
import type { TownInteractionMode } from './GeminIsland3DCanvas';

export type DreamMenuTab = 'dream' | 'neighbors' | 'wardrobe' | 'build' | 'districts' | 'shop';

export interface DreamTownMenuModalProps {
  initialTab?: DreamMenuTab;
  dreamState: DreamTownState;
  comfortScore: number;
  neighbors: DreamNeighborCard[];
  townTierTitleTh: string;
  townPopulation: number;
  townNextPopulation: number;
  coins: number;
  gems: number;
  builderMode: TownInteractionMode;
  cameraPreset: 'diorama' | 'follow';
  showTouchPad: boolean;
  ambienceOn: boolean;
  timeLabelTh: string;
  dayNumber: number;
  totalReadyQuests: number;
  honorBadgeInfo?: SchoolHonorBadgeInfo;
  careerId?: string;
  onClose: () => void;
  onOpenMyRoom3D: () => void;
  onOpenMyDreamPlot: () => void;
  onOpenSchoolLandPlot: () => void;
  onOpenProfileDrawer: (subTab: 'overview' | 'quests' | 'leaderboard' | 'shop') => void;
  onSelectBuilderMode: (mode: TownInteractionMode) => void;
  onWarpLandmark: (id: IslandLandmarkId) => void;
  onUpdateWardrobe: (patch: Partial<AvatarWardrobeConfig>) => void;
  onRenameTown: (townNameTh: string, mottoTh: string) => void;
  onVisitNeighborPlot: (neighbor: DreamNeighborCard) => void;
  onFocusNeighborHouse?: (neighbor: DreamNeighborCard) => void;
  onVisitNeighborRoom?: (neighbor: DreamNeighborCard) => void;
  onToggleHeartNeighbor: (neighborId: string) => void;
  onHelpNeighbor: (neighborId: string) => void;
  onVoteHouseContest?: (neighborId: string) => void;
  onHireNeighborHelper?: (neighborId: string) => void;
  onFulfillSupplyContract?: (contract: TownSupplyContract) => void;
  onBidNeighborShopItem?: (neighbor: DreamNeighborCard, item: DreamShopListing) => void;
  onAddShopListing: (input: {
    titleTh: string;
    categoryTh: DreamShopListing['categoryTh'];
    priceCoins: number;
    listingMode?: 'fixed' | 'auction';
  }) => void;
  onRemoveShopListing: (listingId: string) => void;
  onBuyNeighborShopItem: (neighbor: DreamNeighborCard, item: DreamShopListing) => void;
  onToggleCameraPreset: () => void;
  onToggleTouchPad: () => void;
  onToggleAmbience: () => void;
  onCycleTime: () => void;
  autoTimeOfDay?: boolean;
  onToggleAutoTime?: () => void;
  onAdvanceDay: () => void;
  onOpenSurvivalModal: () => void;
  onOpenSchoolLogin?: () => void;
}

export const DreamTownMenuModal: React.FC<DreamTownMenuModalProps> = ({
  initialTab = 'dream',
  dreamState,
  comfortScore,
  neighbors,
  townTierTitleTh,
  townPopulation,
  townNextPopulation,
  coins,
  gems,
  builderMode,
  cameraPreset,
  showTouchPad,
  ambienceOn,
  timeLabelTh,
  dayNumber,
  totalReadyQuests,
  honorBadgeInfo,
  careerId,
  onClose,
  onOpenMyRoom3D,
  onOpenMyDreamPlot,
  onOpenSchoolLandPlot,
  onOpenProfileDrawer,
  onSelectBuilderMode,
  onWarpLandmark,
  onUpdateWardrobe,
  onRenameTown,
  onVisitNeighborPlot,
  onFocusNeighborHouse,
  onVisitNeighborRoom,
  onToggleHeartNeighbor,
  onHelpNeighbor,
  onVoteHouseContest,
  onHireNeighborHelper,
  onFulfillSupplyContract,
  onBidNeighborShopItem,
  onAddShopListing,
  onRemoveShopListing,
  onBuyNeighborShopItem,
  onToggleCameraPreset,
  onToggleTouchPad,
  onToggleAmbience,
  onCycleTime,
  autoTimeOfDay = true,
  onToggleAutoTime,
  onAdvanceDay,
  onOpenSurvivalModal,
  onOpenSchoolLogin,
}) => {
  const [wardrobeGenderFilter, setWardrobeGenderFilter] = useState<'all' | 'male' | 'female'>(
    dreamState.wardrobe.gender === 'male'
      ? 'male'
      : dreamState.wardrobe.gender === 'female'
        ? 'female'
        : 'all'
  );
  const [activeTab, setActiveTab] = useState<DreamMenuTab>(initialTab);
  const [editingTownName, setEditingTownName] = useState(dreamState.townNameTh);
  const [editingMotto, setEditingMotto] = useState(dreamState.townMottoTh);

  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemCat, setNewItemCat] = useState<DreamShopListing['categoryTh']>('ของตกแต่ง');
  const [newItemPrice, setNewItemPrice] = useState(60);
  const [newItemMode, setNewItemMode] = useState<'fixed' | 'auction'>('fixed');

  const [openNeighborShopId, setOpenNeighborShopId] = useState<string | null>(null);
  const [neighborSubTab, setNeighborSubTab] = useState<'homes' | 'market' | 'contracts'>('homes');
  const [marketSearch, setMarketSearch] = useState('');
  const [marketCategory, setMarketCategory] = useState<string>('ทั้งหมด');
  const [audioVols, setAudioVols] = useState(() => farmAudio.getAudioSettings());

  const tabs: Array<{ id: DreamMenuTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dream', label: 'LifeTown 3D', icon: Sparkles },
    { id: 'neighbors', label: `ชุมชน & ตลาด (${neighbors.length})`, icon: Users },
    { id: 'wardrobe', label: 'แต่งตัวอวาตาร์', icon: Shirt },
    { id: 'build', label: 'สร้างเมือง & เครื่องมือ', icon: Hammer },
    { id: 'districts', label: `${ISLAND_LANDMARKS.length} สถานที่`, icon: MapPin },
    { id: 'shop', label: `ร้านของฉัน (${dreamState.myShopItems.length})`, icon: Store },
  ];

  const handleCreateListing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemTitle.trim()) return;
    onAddShopListing({
      titleTh: newItemTitle,
      categoryTh: newItemCat,
      priceCoins: newItemPrice,
      listingMode: newItemMode,
    });
    setNewItemTitle('');
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#1E293B]/40 flex items-center justify-center p-2.5 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92%] rounded-3xl game-panel flex flex-col overflow-hidden text-[#2C2218]"
      >
        {/* Modal Header */}
        <header className="game-header-bar shrink-0 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-b from-sky-400 to-indigo-600 border-b-[3px] border-indigo-800 text-white flex items-center justify-center shrink-0 shadow-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-[#2C2218] truncate">
                {dreamState.townNameTh}
              </h2>
              <p className="text-[11px] font-bold text-[#5B4935] truncate font-mono tabular-nums">
                {townTierTitleTh} ({townPopulation}/{townNextPopulation} คน) · ความอบอุ่นห้อง {comfortScore}/200 · {coins.toLocaleString()} เหรียญ
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="game-btn-cream h-9 px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
            <span>ปิดเมนู</span>
          </button>
        </header>

        {/* Tactile Segmented Tab Bar */}
        <nav className="shrink-0 px-3 py-2 bg-[#FAF3E1]/90 border-b border-[#E7DCC4]">
          <div className="game-tab-tray p-1 rounded-2xl flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {tabs.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
                    active ? 'game-btn-sky' : 'game-btn-cream'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Tab Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* TAB 1: DREAM TOWN HUB */}
          {activeTab === 'dream' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMyRoom3D();
                  }}
                  className="p-4 rounded-2xl bg-gradient-to-br from-[#FEF3C7] via-[#FFFBEB] to-[#FDE68A] hover:brightness-[1.02] border-2 border-amber-300 border-b-4 border-b-amber-500 text-left flex items-center gap-3.5 transition cursor-pointer shadow-sm"
                >
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-[#3B2608] border-b-[3px] border-amber-700 flex items-center justify-center shrink-0 shadow">
                    <Home className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-black text-[#2C2218]">ตกแต่งห้องในฝัน 3D</p>
                    <p className="text-xs text-[#6E5C46] font-semibold">
                      จัดวางเฟอร์นิเจอร์ 6×6 · ความอบอุ่น {comfortScore}/200
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMyDreamPlot();
                  }}
                  className="p-4 rounded-2xl bg-gradient-to-br from-[#D1FAE5] via-[#ECFDF5] to-[#A7F3D0] hover:brightness-[1.02] border-2 border-emerald-300 border-b-4 border-b-emerald-500 text-left flex items-center gap-3.5 transition cursor-pointer shadow-sm"
                >
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white border-b-[3px] border-emerald-800 flex items-center justify-center shrink-0 shadow">
                    <Blocks className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-black text-[#2C2218]">ที่ดินในฝันของฉัน (Voxel 3D)</p>
                    <p className="text-xs text-[#365B4B] font-semibold">
                      แปลง 16×16 ส่วนตัว ให้เพื่อนในโรงเรียนมาเยี่ยมชม
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('wardrobe')}
                  className="p-4 rounded-2xl bg-gradient-to-br from-[#E0F2FE] via-[#F0F9FF] to-[#BAE6FD] hover:brightness-[1.02] border-2 border-sky-300 border-b-4 border-b-sky-500 text-left flex items-center gap-3.5 transition cursor-pointer shadow-sm"
                >
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-b from-sky-400 to-sky-600 text-white border-b-[3px] border-sky-800 flex items-center justify-center shrink-0 shadow">
                    <Palette className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-black text-[#2C2218]">แต่งตัวอวาตาร์ 3D</p>
                    <p className="text-xs text-[#475569] font-semibold">
                      เปลี่ยนทรงผม สีชุด หมวก3D และเป้สะพายหลัง
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('neighbors')}
                  className="p-4 rounded-2xl bg-gradient-to-br from-[#FFE4E6] via-[#FFF1F2] to-[#FECDD3] hover:brightness-[1.02] border-2 border-rose-300 border-b-4 border-b-rose-500 text-left flex items-center gap-3.5 transition cursor-pointer shadow-sm"
                >
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-b from-rose-400 to-rose-600 text-white border-b-[3px] border-rose-800 flex items-center justify-center shrink-0 shadow">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-black text-[#2C2218]">เยี่ยมเพื่อนบ้าน & กดหัวใจ</p>
                    <p className="text-xs text-[#6E5C46] font-semibold">
                      เพื่อนบ้าน {neighbors.length} คน · ช่วยงานรับ +15 เหรียญ/คน
                    </p>
                  </div>
                </button>
              </div>

              {/* Profile, Quests & School Land Quick Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSchoolLandPlot();
                  }}
                  className="game-card p-3 rounded-2xl hover:-translate-y-0.5 text-left space-y-1 cursor-pointer transition"
                >
                  <Blocks className="w-4 h-4 text-emerald-600" />
                  <p className="text-xs font-black text-[#2C2218]">ที่ดินโรงเรียน 3D</p>
                  <p className="text-[10px] text-[#6E5C46]">พื้นที่รวมทั้งห้อง</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfileDrawer('quests');
                  }}
                  className="game-card p-3 rounded-2xl hover:-translate-y-0.5 text-left space-y-1 cursor-pointer transition"
                >
                  <Award className="w-4 h-4 text-amber-600" />
                  <p className="text-xs font-black text-[#2C2218]">
                    ภารกิจรายวัน {totalReadyQuests > 0 ? `(${totalReadyQuests})` : ''}
                  </p>
                  <p className="text-[10px] text-[#6E5C46]">รับเหรียญ XP & Gems</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfileDrawer('overview');
                  }}
                  className="game-card p-3 rounded-2xl hover:-translate-y-0.5 text-left space-y-1 cursor-pointer transition"
                >
                  <Backpack className="w-4 h-4 text-indigo-600" />
                  <p className="text-xs font-black text-[#2C2218]">โปรไฟล์ & สถานะ</p>
                  <p className="text-[10px] text-[#6E5C46]">อาชีพ การเงิน เครดิต</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfileDrawer('shop');
                  }}
                  className="game-card p-3 rounded-2xl hover:-translate-y-0.5 text-left space-y-1 cursor-pointer transition"
                >
                  <ShoppingBag className="w-4 h-4 text-sky-600" />
                  <p className="text-xs font-black text-[#2C2218]">แลกรางวัล ({gems} Gems)</p>
                  <p className="text-[10px] text-[#6E5C46]">กรอบ & สิทธิพิเศษจริง</p>
                </button>
              </div>

              {honorBadgeInfo && (
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#FEF9C3] via-[#FFFBEB] to-[#ECFDF5] border-2 border-amber-300 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-sm"
                      style={{ backgroundColor: honorBadgeInfo.colorHex }}
                    >
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#2C2218]">
                        แท่นเกียรติยศหน้าบ้าน 3D: {honorBadgeInfo.titleTh}
                      </p>
                      <p className="text-[11px] text-[#5B4935] truncate">
                        {honorBadgeInfo.descTh}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Town Branding Customization */}
              <div className="game-slot p-4 rounded-2xl space-y-3">
                <p className="text-xs font-black text-[#2C2218]">ตั้งชื่อบ้าน & คำขวัญเมือง LifeTown 3D</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={editingTownName}
                    onChange={(e) => setEditingTownName(e.target.value)}
                    placeholder="ชื่อเมืองของคุณใน LifeTown 3D"
                    className="h-9 px-3 rounded-xl bg-white border-2 border-[#DEC99E] text-xs font-semibold text-[#2C2218] focus:outline-none focus:border-sky-500"
                  />
                  <input
                    type="text"
                    value={editingMotto}
                    onChange={(e) => setEditingMotto(e.target.value)}
                    placeholder="คำขวัญเมือง..."
                    className="h-9 px-3 rounded-xl bg-white border-2 border-[#DEC99E] text-xs font-semibold text-[#2C2218] focus:outline-none focus:border-sky-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onRenameTown(editingTownName, editingMotto)}
                  className="game-btn-sky h-9 px-4 rounded-xl text-xs font-black cursor-pointer"
                >
                  บันทึกชื่อเมือง
                </button>
              </div>

              {onOpenSchoolLogin && (
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#E0F2FE] to-[#ECFDF5] border-2 border-sky-300 border-b-4 border-b-sky-400 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-[#2C2218]">เชื่อมต่อบัญชีโรงเรียน</p>
                    <p className="text-[11px] text-[#475569]">
                      เข้าสู่ระบบด้วยบัญชีนักเรียนหรือครูเพื่อซิงค์ข้อมูลกับโรงเรียน
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSchoolLogin();
                    }}
                    className="game-btn-sky h-9 px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>เข้าสู่ระบบ</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: NEIGHBORS, MARKET & SUPPLY CONTRACTS */}
          {activeTab === 'neighbors' && (
            <div className="space-y-3">
              {/* Sub-Navigation Pills inside Social & Economy Hub */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="game-tab-tray p-1 rounded-2xl flex items-center gap-1 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setNeighborSubTab('homes')}
                    className={`h-8 px-3 rounded-xl text-xs font-black whitespace-nowrap cursor-pointer ${
                      neighborSubTab === 'homes' ? 'game-btn-sky' : 'game-btn-cream'
                    }`}
                  >
                    เพื่อนบ้าน & ประกวดบ้าน
                  </button>
                  <button
                    type="button"
                    onClick={() => setNeighborSubTab('market')}
                    className={`h-8 px-3 rounded-xl text-xs font-black whitespace-nowrap cursor-pointer ${
                      neighborSubTab === 'market' ? 'game-btn-amber' : 'game-btn-cream'
                    }`}
                  >
                    ตลาดกลาง & ประมูล
                  </button>
                  <button
                    type="button"
                    onClick={() => setNeighborSubTab('contracts')}
                    className={`h-8 px-3 rounded-xl text-xs font-black whitespace-nowrap cursor-pointer ${
                      neighborSubTab === 'contracts' ? 'game-btn-emerald' : 'game-btn-cream'
                    }`}
                  >
                    สัญญาอาชีพเมือง
                  </button>
                </div>
                {onVoteHouseContest && (
                  <span className="text-[11px] font-black text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-xl">
                    สิทธิ์โหวตประกวดบ้านเหลือ {Math.max(0, 3 - (dreamState.contestVotedIds?.length || 0))}/3
                  </span>
                )}
              </div>

              {neighborSubTab === 'homes' && (
                <>
                  {neighbors.length === 0 ? (
                    <div className="game-slot p-8 text-center rounded-2xl text-xs font-bold text-[#6E5C46]">
                      ยังไม่มีข้อมูลเพื่อนบ้านในโรงเรียนนี้
                    </div>
                  ) : (
                    neighbors.map((n) => {
                      const isShopOpen = openNeighborShopId === n.id;
                      const isHired = dreamState.hiredHelperUserId === n.id;
                      return (
                        <div
                          key={n.id}
                          className="game-card p-4 rounded-2xl space-y-3"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="relative w-11 h-11 rounded-2xl border-2 border-white border-b-[3px] shadow-md flex items-center justify-center text-white font-black text-sm shrink-0"
                                style={{ backgroundColor: n.wardrobe.outfitColor }}
                              >
                                {n.nameTh.slice(0, 2)}
                                {n.contestWinnerRank && (
                                  <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-amber-400 text-[#3B2608] text-[10px] font-black flex items-center justify-center border border-white shadow">
                                    {n.contestWinnerRank}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <h4 className="text-sm font-black text-[#2C2218] truncate">{n.townNameTh}</h4>
                                  <span
                                    className={`text-[10px] font-black px-2 py-0.5 rounded-lg border ${
                                      n.isRealClassmate
                                        ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                                        : 'bg-[#FAF3E1] border-[#DEC99E] text-[#6E5C46]'
                                    }`}
                                  >
                                    {n.isRealClassmate ? 'เพื่อนในโรงเรียน' : 'ชาวเมือง Cozy'}
                                  </span>
                                  {n.contestWinnerRank && (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-2 py-0.5 rounded-lg bg-amber-100 border border-amber-300 text-amber-800">
                                      <Crown className="w-3 h-3" />
                                      <span>บ้านสวยอันดับ {n.contestWinnerRank}</span>
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-[#6E5C46] truncate">
                                  {n.nameTh} · {n.careerNameTh} · {n.homeNameTh} · ห้องอบอุ่น {n.comfortScore}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onToggleHeartNeighbor(n.id)}
                                className={`h-8 px-2.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer tabular-nums ${
                                  n.likedByMe ? 'game-btn-rose' : 'game-btn-cream text-rose-600'
                                }`}
                              >
                                <Heart className={`w-3.5 h-3.5 ${n.likedByMe ? 'fill-white' : 'text-rose-500'}`} />
                                <span>{n.heartsCount}</span>
                              </button>

                              {onVoteHouseContest && (
                                <button
                                  type="button"
                                  disabled={Boolean(n.votedByMe) || (dreamState.contestVotedIds?.length || 0) >= 3}
                                  onClick={() => onVoteHouseContest(n.id)}
                                  className={`h-8 px-2.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer tabular-nums whitespace-nowrap disabled:opacity-55 ${
                                    n.votedByMe ? 'game-btn-amber' : 'game-btn-cream text-amber-800'
                                  }`}
                                >
                                  <Crown className="w-3.5 h-3.5" />
                                  <span>{n.votedByMe ? `โหวตแล้ว (${n.contestVotesCount || 0})` : `โหวตบ้าน (${n.contestVotesCount || 0})`}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={n.helpedToday}
                                onClick={() => onHelpNeighbor(n.id)}
                                className="game-btn-emerald h-8 px-2.5 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                {n.helpedToday ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>ช่วยแล้ว</span>
                                  </>
                                ) : (
                                  <>
                                    <HandHeart className="w-3.5 h-3.5" />
                                    <span>ช่วย (+15🪙)</span>
                                  </>
                                )}
                              </button>

                              {onHireNeighborHelper && (
                                <button
                                  type="button"
                                  disabled={isHired || coins < 25}
                                  onClick={() => onHireNeighborHelper(n.id)}
                                  className="game-btn-cream h-8 px-2.5 rounded-xl disabled:opacity-45 text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap text-emerald-800"
                                >
                                  <Sprout className="w-3.5 h-3.5" />
                                  <span>{isHired ? 'ช่วยสวนอยู่ ✓' : 'จ้างรดน้ำ (-25🪙)'}</span>
                                </button>
                              )}

                              {n.shopItems.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenNeighborShopId((prev) => (prev === n.id ? null : n.id))
                                  }
                                  className="game-btn-amber h-8 px-2.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer"
                                >
                                  <Store className="w-3.5 h-3.5" />
                                  <span>ร้าน ({n.shopItems.length})</span>
                                </button>
                              )}

                              {onFocusNeighborHouse && n.plotX !== undefined && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onFocusNeighborHouse(n);
                                  }}
                                  className="game-btn-cream h-8 px-2.5 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                                >
                                  หน้าบ้าน 3D
                                </button>
                              )}

                              {onVisitNeighborRoom && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onVisitNeighborRoom(n);
                                  }}
                                  className="game-btn-violet h-8 px-2.5 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                                >
                                  ชมห้อง 3D
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onVisitNeighborPlot(n);
                                }}
                                className="game-btn-sky h-8 px-3 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                              >
                                ลาน Voxel 3D
                              </button>
                            </div>
                          </div>

                          {isShopOpen && n.shopItems.length > 0 && (
                            <div className="pt-2 border-t border-[#EFE6D2] grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {n.shopItems.map((item) => {
                                const isAuction = item.listingMode === 'auction';
                                const bidAmount = (item.highestBidCoins ?? item.priceCoins) + 15;
                                return (
                                  <div
                                    key={item.id}
                                    className="game-slot p-2.5 rounded-xl flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <p className="text-xs font-black text-[#2C2218] truncate">{item.titleTh}</p>
                                      <p className="text-[10px] text-[#6E5C46]">
                                        {item.categoryTh}
                                        {isAuction
                                          ? ` · ประมูลสูงสุด ${item.highestBidCoins ?? item.priceCoins}🪙`
                                          : ''}
                                      </p>
                                    </div>
                                    {isAuction && onBidNeighborShopItem ? (
                                      <button
                                        type="button"
                                        disabled={coins < bidAmount}
                                        onClick={() => onBidNeighborShopItem(n, item)}
                                        className="game-btn-violet h-7 px-2.5 rounded-lg disabled:opacity-45 text-xs font-black cursor-pointer shrink-0 tabular-nums whitespace-nowrap"
                                      >
                                        ประมูล {bidAmount} 🪙
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={coins < item.priceCoins}
                                        onClick={() => onBuyNeighborShopItem(n, item)}
                                        className="game-btn-amber h-7 px-2.5 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer shrink-0 tabular-nums whitespace-nowrap"
                                      >
                                        ซื้อ {item.priceCoins} 🪙
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </>
              )}

              {neighborSubTab === 'market' && (
                <div className="space-y-3">
                  <div className="game-slot p-3 rounded-2xl flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-[#8C7A62] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={marketSearch}
                        onChange={(e) => setMarketSearch(e.target.value)}
                        placeholder="ค้นหาสินค้าในตลาดกลางเมือง..."
                        className="w-full h-9 pl-8 pr-3 rounded-xl bg-white border border-[#DEC99E] text-xs font-semibold text-[#2C2218] focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <select
                      value={marketCategory}
                      onChange={(e) => setMarketCategory(e.target.value)}
                      className="h-9 px-3 rounded-xl bg-white border border-[#DEC99E] text-xs font-bold text-[#2C2218]"
                    >
                      <option value="ทั้งหมด">ทุกหมวดสินค้า</option>
                      <option value="ผลผลิตฟาร์ม">ผลผลิตฟาร์ม</option>
                      <option value="อาหาร & เครื่องดื่ม">อาหาร & เครื่องดื่ม</option>
                      <option value="งานคราฟต์">งานคราฟต์</option>
                      <option value="ของตกแต่ง">ของตกแต่ง</option>
                    </select>
                  </div>

                  {(() => {
                    const q = marketSearch.trim().toLowerCase();
                    const allListings = neighbors.flatMap((n) =>
                      n.shopItems
                        .filter(
                          (item) =>
                            (marketCategory === 'ทั้งหมด' || item.categoryTh === marketCategory) &&
                            (!q ||
                              item.titleTh.toLowerCase().includes(q) ||
                              n.nameTh.toLowerCase().includes(q))
                        )
                        .map((item) => ({ neighbor: n, item }))
                    );
                    if (allListings.length === 0) {
                      return (
                        <div className="game-slot p-6 text-center rounded-2xl text-xs font-bold text-[#6E5C46]">
                          ไม่พบสินค้าที่ตรงกับคำค้นหาในตลาดกลางตอนนี้
                        </div>
                      );
                    }
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {allListings.map(({ neighbor, item }) => {
                          const isAuction = item.listingMode === 'auction';
                          const bidAmount = (item.highestBidCoins ?? item.priceCoins) + 15;
                          return (
                            <div
                              key={`${neighbor.id}-${item.id}`}
                              className="game-card p-3 rounded-2xl flex items-center justify-between gap-2.5"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  {isAuction && (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-1.5 py-0.5 rounded bg-violet-100 text-violet-800">
                                      <Gavel className="w-2.5 h-2.5" />
                                      ประมูล
                                    </span>
                                  )}
                                  <p className="text-xs font-black text-[#2C2218] truncate">{item.titleTh}</p>
                                </div>
                                <p className="text-[10px] text-[#6E5C46] truncate">
                                  ร้าน {neighbor.nameTh.split(' ')[0]} · {item.categoryTh}
                                </p>
                                {isAuction && item.highestBidderNameTh && (
                                  <p className="text-[10px] font-bold text-violet-700">
                                    ผู้ให้ราคาสูงสุด: {item.highestBidderNameTh} ({item.highestBidCoins}🪙)
                                  </p>
                                )}
                              </div>

                              {isAuction && onBidNeighborShopItem ? (
                                <button
                                  type="button"
                                  disabled={coins < bidAmount}
                                  onClick={() => onBidNeighborShopItem(neighbor, item)}
                                  className="game-btn-violet h-8 px-3 rounded-xl disabled:opacity-45 text-xs font-black cursor-pointer shrink-0 tabular-nums whitespace-nowrap"
                                >
                                  บิด {bidAmount} 🪙
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={coins < item.priceCoins}
                                  onClick={() => onBuyNeighborShopItem(neighbor, item)}
                                  className="game-btn-amber h-8 px-3 rounded-xl disabled:opacity-45 text-xs font-black cursor-pointer shrink-0 tabular-nums whitespace-nowrap"
                                >
                                  ซื้อ {item.priceCoins} 🪙
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

              {neighborSubTab === 'contracts' && (
                <div className="space-y-2.5">
                  <div className="game-slot p-3 rounded-2xl text-xs font-bold text-[#5B4935]">
                    ส่งมอบสัญญาซัพพลายเพื่อขับเคลื่อนเศรษฐกิจเมือง (สายอาชีพที่ตรงกับสัญญาจะได้โบนัส +20%)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {TOWN_SUPPLY_CONTRACTS.map((contract) => {
                      const done = (dreamState.fulfilledContractIds || []).includes(contract.id);
                      const isCareerMatch = careerId ? contract.bonusCareerIds.includes(careerId) : false;
                      const finalReward = isCareerMatch
                        ? Math.round(contract.rewardCoins * 1.2)
                        : contract.rewardCoins;
                      return (
                        <div key={contract.id} className="game-card p-3.5 rounded-2xl flex flex-col justify-between gap-2.5">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-xs font-black text-[#2C2218]">{contract.titleTh}</h4>
                              {isCareerMatch && (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 whitespace-nowrap">
                                  ตรงสายอาชีพ +20%
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#6E5C46]">
                              ผู้รับ: {contract.requesterCareerTh} · ผู้ส่ง: {contract.supplierRoleTh}
                            </p>
                            <p className="text-[11px] font-mono font-bold text-amber-800">
                              ลงทุน {contract.inputCostCoins}🪙 · รับตอบแทน {finalReward}🪙 + {contract.rewardXp} XP
                            </p>
                          </div>
                          {onFulfillSupplyContract && (
                            <button
                              type="button"
                              disabled={done || coins < contract.inputCostCoins}
                              onClick={() => onFulfillSupplyContract(contract)}
                              className="game-btn-emerald h-8 px-3 rounded-xl text-xs font-black cursor-pointer disabled:opacity-45 whitespace-nowrap"
                            >
                              {done ? 'ส่งมอบวันนี้แล้ว ✓' : `ส่งมอบสัญญา (-${contract.inputCostCoins}🪙)`}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: AVATAR WARDROBE (Gender, Presets, Skin, Hair, Face, Outfits, Hats) */}
          {activeTab === 'wardrobe' && (
            <div className="space-y-4">
              {/* Gender & Character Presets */}
              <div className="game-slot p-4 rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-black text-[#2C2218]">เพศ & รูปแบบตัวละคร 3D (แยกเพศ)</p>
                    <p className="text-[11px] text-[#6E5C46]">
                      เลือกเพศตัวละคร หรือแตะตัวละครสำเร็จรูปเพื่อเปลี่ยนทันที
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {WARDROBE_GENDERS.map((g) => {
                      const active = (dreamState.wardrobe.gender || 'neutral') === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => {
                            onUpdateWardrobe({ gender: g.id });
                            setWardrobeGenderFilter(g.id === 'neutral' ? 'all' : g.id);
                          }}
                          className={`h-8 px-3 rounded-xl text-xs font-black cursor-pointer ${
                            active ? 'game-btn-sky' : 'game-btn-cream'
                          }`}
                        >
                          {g.nameTh}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Filter tabs for presets */}
                <div className="flex items-center gap-1.5 pt-1">
                  {(
                    [
                      { id: 'all', label: 'ตัวละครทั้งหมด (8 แบบ)' },
                      { id: 'male', label: 'ตัวละครชาย (4 แบบ)' },
                      { id: 'female', label: 'ตัวละครหญิง (4 แบบ)' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setWardrobeGenderFilter(f.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                        wardrobeGenderFilter === f.id ? 'game-btn-amber' : 'game-btn-cream'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {WARDROBE_CHARACTER_PRESETS.filter(
                    (p) => wardrobeGenderFilter === 'all' || p.gender === wardrobeGenderFilter
                  ).map((preset) => {
                    const active =
                      dreamState.wardrobe.gender === preset.wardrobe.gender &&
                      dreamState.wardrobe.hairStyle === preset.wardrobe.hairStyle &&
                      dreamState.wardrobe.outfitStyle === preset.wardrobe.outfitStyle &&
                      dreamState.wardrobe.outfitColor === preset.wardrobe.outfitColor;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onUpdateWardrobe(preset.wardrobe)}
                        className={`p-2.5 rounded-xl text-left transition cursor-pointer flex items-center gap-2 ${
                          active ? 'game-btn-emerald' : 'game-card hover:-translate-y-0.5'
                        }`}
                      >
                        <span
                          className="w-7 h-7 rounded-lg border-2 border-white shadow shrink-0"
                          style={{ backgroundColor: preset.wardrobe.outfitColor }}
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-black truncate">{preset.nameTh}</p>
                          <p className={`text-[10px] truncate ${active ? 'text-emerald-100' : 'text-[#6E5C46]'}`}>
                            {preset.subtitleTh}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Skin Tone & Face Expression */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="game-card p-4 rounded-2xl space-y-2.5">
                  <p className="text-xs font-black text-[#2C2218]">โทนสีผิว (Skin Tone)</p>
                  <div className="flex flex-wrap gap-2">
                    {WARDROBE_SKIN_TONES.map((skin) => (
                      <button
                        key={skin.hex}
                        type="button"
                        title={skin.nameTh}
                        onClick={() => onUpdateWardrobe({ skinTone: skin.hex })}
                        className={`w-9 h-9 rounded-xl border-2 border-b-[3px] cursor-pointer transition shadow-sm ${
                          (dreamState.wardrobe.skinTone || '#fbd3b6') === skin.hex
                            ? 'border-sky-600 scale-110 ring-2 ring-sky-300'
                            : 'border-[#D9C8A6]'
                        }`}
                        style={{ backgroundColor: skin.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="game-card p-4 rounded-2xl space-y-2.5">
                  <p className="text-xs font-black text-[#2C2218]">สีหน้า & แว่นตา</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {WARDROBE_FACE_STYLES.map((face) => {
                      const active = (dreamState.wardrobe.faceStyle || 'smile') === face.id;
                      return (
                        <button
                          key={face.id}
                          type="button"
                          onClick={() => onUpdateWardrobe({ faceStyle: face.id })}
                          className={`h-8 px-2.5 rounded-xl text-[11px] font-black cursor-pointer ${
                            active ? 'game-btn-sky' : 'game-btn-cream'
                          }`}
                        >
                          {face.nameTh}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Outfits */}
              <div className="game-slot p-4 rounded-2xl space-y-3">
                <p className="text-xs font-black text-[#2C2218]">สไตล์ชุดแต่งกาย (Outfit Style)</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {WARDROBE_OUTFIT_STYLES.map((st) => {
                    const active = (dreamState.wardrobe.outfitStyle || 'casual_tee') === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onUpdateWardrobe({ outfitStyle: st.id })}
                        className={`h-9 px-3 rounded-xl text-xs font-black cursor-pointer flex items-center justify-between gap-1 ${
                          active ? 'game-btn-sky' : 'game-btn-cream'
                        }`}
                      >
                        <span className="truncate">{st.nameTh}</span>
                        <span className="text-[10px] opacity-75 shrink-0">
                          {st.genderTag === 'male' ? 'ชาย' : st.genderTag === 'female' ? 'หญิง' : 'รวม'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hair Styles (10 diverse male/female styles) */}
              <div className="game-slot p-4 rounded-2xl space-y-3">
                <p className="text-xs font-black text-[#2C2218]">ทรงผมหลากหลาย ({WARDROBE_HAIR_STYLES.length} ทรง)</p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {WARDROBE_HAIR_STYLES.filter(
                    (hs) =>
                      wardrobeGenderFilter === 'all' ||
                      hs.genderTag === 'all' ||
                      hs.genderTag === wardrobeGenderFilter
                  ).map((hs) => {
                    const active = dreamState.wardrobe.hairStyle === hs.id;
                    return (
                      <button
                        key={hs.id}
                        type="button"
                        onClick={() => onUpdateWardrobe({ hairStyle: hs.id })}
                        className={`h-9 px-2.5 rounded-xl text-[11px] font-black cursor-pointer truncate ${
                          active ? 'game-btn-sky' : 'game-btn-cream'
                        }`}
                      >
                        {hs.nameTh}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="game-slot p-4 rounded-2xl space-y-3">
                <p className="text-xs font-black text-[#2C2218]">หมวก & เครื่องประดับศีรษะ 3D</p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {WARDROBE_HATS.map((hat) => {
                    const active = dreamState.wardrobe.hatId === hat.id;
                    return (
                      <button
                        key={hat.id}
                        type="button"
                        onClick={() => onUpdateWardrobe({ hatId: hat.id })}
                        className={`h-9 px-2.5 rounded-xl text-xs font-black cursor-pointer ${
                          active ? 'game-btn-amber' : 'game-btn-cream'
                        }`}
                      >
                        {hat.nameTh}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="game-card p-4 rounded-2xl space-y-2.5">
                  <p className="text-xs font-black text-[#2C2218]">สีผม</p>
                  <div className="flex flex-wrap gap-2">
                    {WARDROBE_HAIR_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.nameTh}
                        onClick={() => onUpdateWardrobe({ hairColor: c.hex })}
                        className={`w-8 h-8 rounded-xl border-2 border-b-[3px] cursor-pointer transition shadow-sm ${
                          dreamState.wardrobe.hairColor === c.hex
                            ? 'border-sky-600 scale-110 ring-2 ring-sky-300'
                            : 'border-[#D9C8A6]'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="game-card p-4 rounded-2xl space-y-2.5">
                  <p className="text-xs font-black text-[#2C2218]">สีเสื้อชุดตัวละคร</p>
                  <div className="flex flex-wrap gap-2">
                    {WARDROBE_OUTFIT_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.nameTh}
                        onClick={() => onUpdateWardrobe({ outfitColor: c.hex })}
                        className={`w-8 h-8 rounded-xl border-2 border-b-[3px] cursor-pointer transition shadow-sm ${
                          dreamState.wardrobe.outfitColor === c.hex
                            ? 'border-sky-600 scale-110 ring-2 ring-sky-300'
                            : 'border-[#D9C8A6]'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="game-card p-4 rounded-2xl space-y-2.5">
                  <p className="text-xs font-black text-[#2C2218]">สีเป้สะพายหลัง</p>
                  <div className="flex flex-wrap gap-2">
                    {WARDROBE_OUTFIT_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.nameTh}
                        onClick={() => onUpdateWardrobe({ backpackColor: c.hex })}
                        className={`w-8 h-8 rounded-xl border-2 border-b-[3px] cursor-pointer transition shadow-sm ${
                          dreamState.wardrobe.backpackColor === c.hex
                            ? 'border-sky-600 scale-110 ring-2 ring-sky-300'
                            : 'border-[#D9C8A6]'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: BUILD TOWN & WORLD CONTROLS */}
          {activeTab === 'build' && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-black text-[#5B4935] mb-2">โหมดการเล่น & สร้างเมือง 3D</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      {
                        id: 'explore',
                        title: 'เดินสำรวจ & ใช้ชีวิต (Explore)',
                        desc: 'เดินเยี่ยมชมสถานที่ ทำงาน และโต้ตอบกับชาวเมือง',
                        icon: Compass,
                      },
                      {
                        id: 'paint_road',
                        title: 'ลากถนน Cozy (-15 เหรียญ/เส้น)',
                        desc: 'ลากนิ้วหรือเมาส์ปูถนนเชื่อมอาคารในเมือง',
                        icon: Route,
                      },
                      {
                        id: 'place_prop',
                        title: 'วางอาคาร & ของตกแต่ง Town-to-City',
                        desc: 'เพิ่มประชากร เก็บภาษีชุมชนรายวัน และอัปเกรดระดับเมือง',
                        icon: Hammer,
                      },
                      {
                        id: 'upgrade_prop',
                        title: 'อัปเกรด / รื้อถอนสิ่งปลูกสร้าง',
                        desc: 'แตะอาคารที่วางไว้เพื่ออัปเกรด Lv.1 → Lv.3 หรือหมุน 90°',
                        icon: ArrowUpCircle,
                      },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = builderMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectBuilderMode(item.id);
                          onClose();
                        }}
                        className={`p-3.5 rounded-2xl text-left flex items-start gap-3 cursor-pointer transition ${
                          active ? 'game-btn-sky' : 'game-card hover:-translate-y-0.5 text-[#2C2218]'
                        }`}
                      >
                        <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${active ? 'text-white' : 'text-sky-600'}`} />
                        <div>
                          <p className="text-xs font-black">{item.title}</p>
                          <p className={`text-[11px] mt-0.5 ${active ? 'text-sky-100' : 'text-[#6E5C46]'}`}>
                            {item.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-black text-[#5B4935] mb-2">เครื่องมือเสริม & เวลาในเมือง</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={onToggleCameraPreset}
                    className="game-btn-cream h-10 px-3 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer"
                  >
                    <Video className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>กล้อง: {cameraPreset === 'diorama' ? 'ไดโอรามา' : 'ตามตัว'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleTouchPad}
                    className={`h-10 px-3 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer ${
                      showTouchPad ? 'game-btn-sky' : 'game-btn-cream'
                    }`}
                  >
                    <Navigation className="w-4 h-4 shrink-0" />
                    <span>ปุ่มเดินบนจอ: {showTouchPad ? 'เปิด' : 'ปิด'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleAmbience}
                    className="game-btn-cream h-10 px-3 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer"
                  >
                    {ambienceOn ? (
                      <Volume2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-[#8C7A62] shrink-0" />
                    )}
                    <span>เสียงเมือง: {ambienceOn ? 'เปิด' : 'ปิด'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onCycleTime}
                    className="game-btn-cream h-10 px-3 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer"
                  >
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="truncate">
                      วันที่ {dayNumber} · {timeLabelTh}
                    </span>
                  </button>

                  {onToggleAutoTime && (
                    <button
                      type="button"
                      onClick={onToggleAutoTime}
                      className={`h-10 px-3 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer ${
                        autoTimeOfDay ? 'game-btn-sky' : 'game-btn-cream'
                      }`}
                    >
                      <Clock className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        ตามเวลาจริง: {autoTimeOfDay ? 'เปิด' : 'ปิด'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onAdvanceDay();
                      onClose();
                    }}
                    className="game-btn-amber h-10 px-3 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer"
                  >
                    <Wind className="w-4 h-4 shrink-0" />
                    <span>พักผ่อน +1 วัน</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSurvivalModal();
                    }}
                    className="game-btn-emerald h-10 px-3 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer"
                  >
                    <Receipt className="w-4 h-4 shrink-0" />
                    <span>งบประมาณ & บิลรายวัน</span>
                  </button>
                </div>
              </div>

              <div className="game-slot p-3.5 rounded-2xl grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="flex items-center justify-between text-xs font-black text-[#2C2218]">
                    <span>ความดังดนตรีพื้นหลัง (BGM)</span>
                    <span className="font-mono">{Math.round(audioVols.musicVolume * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(audioVols.musicVolume * 100)}
                    onChange={(e) => {
                      const m = Number(e.target.value) / 100;
                      farmAudio.setVolumeLevels(m, audioVols.sfxVolume);
                      setAudioVols(farmAudio.getAudioSettings());
                    }}
                    className="w-full accent-emerald-600 h-2 cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <span className="flex items-center justify-between text-xs font-black text-[#2C2218]">
                    <span>ความดังเสียงเอฟเฟกต์ (SFX)</span>
                    <span className="font-mono">{Math.round(audioVols.sfxVolume * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(audioVols.sfxVolume * 100)}
                    onChange={(e) => {
                      const s = Number(e.target.value) / 100;
                      farmAudio.setVolumeLevels(audioVols.musicVolume, s);
                      setAudioVols(farmAudio.getAudioSettings());
                    }}
                    className="w-full accent-amber-500 h-2 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}

          {/* TAB 5: 13 LANDMARKS WARP */}
          {activeTab === 'districts' && (
            <div className="space-y-4">
              {ISLAND_ZONES.map((zone) => {
                const landmarks = ISLAND_LANDMARKS.filter((lm) => lm.zone === zone.id);
                return (
                  <div key={zone.id} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full border border-white shadow-xs"
                        style={{ backgroundColor: zone.accentHex }}
                      />
                      <p className="text-xs font-black text-[#2C2218]">{zone.labelTh}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {landmarks.map((lm) => (
                        <button
                          key={lm.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onWarpLandmark(lm.id);
                          }}
                          className="game-card p-3 rounded-2xl hover:-translate-y-0.5 text-left flex items-center gap-2.5 cursor-pointer transition"
                        >
                          <div
                            className="w-9 h-9 rounded-xl border-b-2 flex items-center justify-center shrink-0 shadow-xs"
                            style={{ backgroundColor: `${lm.accentHex}26`, color: lm.accentHex, borderColor: `${lm.accentHex}55` }}
                          >
                            {lm.id === 'school' ? (
                              <GraduationCap className="w-4 h-4" />
                            ) : zone.id === 'arcade' ? (
                              <Gamepad2 className="w-4 h-4" />
                            ) : zone.id === 'business' ? (
                              <Building2 className="w-4 h-4" />
                            ) : (
                              <MapPin className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-black text-[#2C2218] truncate">{lm.shortNameTh}</p>
                            <p className="text-[10px] text-[#6E5C46] truncate">{lm.subtitleTh}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 6: PLAYER DREAM SHOP */}
          {activeTab === 'shop' && (
            <div className="space-y-4">
              <form
                onSubmit={handleCreateListing}
                className="game-slot p-4 rounded-2xl space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-black text-[#2C2218]">เปิดหน้าร้านใน LifeTown 3D ของฉัน</p>
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-lg">
                    คุมเพดานราคาหมวดนี้สูงสุด {MARKET_PRICE_CAPS[newItemCat]} 🪙
                  </span>
                </div>
                <p className="text-[11px] text-[#6E5C46]">
                  เพื่อนร่วมโรงเรียนสามารถซื้อทันทีหรือประมูลแข่งราคาได้จาก “ตลาดกลางเมือง”
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  <input
                    type="text"
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    placeholder="ชื่อสินค้า เช่น ชานมไข่มุกโฮมเมด"
                    className="sm:col-span-2 h-9 px-3 rounded-xl bg-white border-2 border-[#DEC99E] text-xs font-semibold text-[#2C2218] focus:outline-none focus:border-amber-500"
                  />
                  <select
                    value={newItemCat}
                    onChange={(e) => {
                      const nextCat = e.target.value as DreamShopListing['categoryTh'];
                      setNewItemCat(nextCat);
                      setNewItemPrice((p) => Math.min(p, MARKET_PRICE_CAPS[nextCat]));
                    }}
                    className="h-9 px-2.5 rounded-xl bg-white border-2 border-[#DEC99E] text-xs font-semibold text-[#2C2218] focus:outline-none focus:border-amber-500"
                  >
                    <option value="ของตกแต่ง">ของตกแต่ง</option>
                    <option value="อาหาร & เครื่องดื่ม">อาหาร & เครื่องดื่ม</option>
                    <option value="ผลผลิตฟาร์ม">ผลผลิตฟาร์ม</option>
                    <option value="งานคราฟต์">งานคราฟต์</option>
                  </select>
                  <select
                    value={newItemMode}
                    onChange={(e) => setNewItemMode(e.target.value as 'fixed' | 'auction')}
                    className="h-9 px-2.5 rounded-xl bg-white border-2 border-[#DEC99E] text-xs font-semibold text-[#2C2218] focus:outline-none focus:border-amber-500"
                  >
                    <option value="fixed">ขายราคาตายตัว</option>
                    <option value="auction">เปิดประมูล</option>
                  </select>
                  <input
                    type="number"
                    min={10}
                    max={MARKET_PRICE_CAPS[newItemCat]}
                    value={newItemPrice}
                    onChange={(e) =>
                      setNewItemPrice(Math.min(MARKET_PRICE_CAPS[newItemCat], Number(e.target.value) || 50))
                    }
                    className="h-9 px-3 rounded-xl bg-white border-2 border-[#DEC99E] text-xs font-mono font-black text-amber-700 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <button
                  type="submit"
                  className="game-btn-amber h-9 px-4 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{newItemMode === 'auction' ? 'เปิดประมูลสินค้า' : 'วางขายสินค้า'}</span>
                </button>
              </form>

              <div className="space-y-2">
                <p className="text-xs font-black text-[#5B4935]">
                  รายการที่กำลังวางขาย ({dreamState.myShopItems.length}/12)
                </p>
                {dreamState.myShopItems.length === 0 ? (
                  <div className="game-slot p-6 text-center rounded-2xl text-xs font-bold text-[#6E5C46]">
                    ยังไม่มีสินค้าในร้านของคุณ ลองเพิ่มรายการแรกด้านบนเลย!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {dreamState.myShopItems.map((item) => (
                      <div
                        key={item.id}
                        className="game-card p-3 rounded-2xl flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-black text-[#2C2218] truncate">{item.titleTh}</p>
                          <p className="text-[10px] text-[#6E5C46] font-mono font-bold tabular-nums">
                            {item.categoryTh} · {item.listingMode === 'auction' ? 'ประมูลเริ่มต้น ' : ''}
                            {item.priceCoins} เหรียญ
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveShopListing(item.id)}
                          className="game-btn-rose h-8 w-8 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
