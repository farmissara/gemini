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
  Gamepad2,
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
  Shirt,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Users,
  Video,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  WARDROBE_HAIR_COLORS,
  WARDROBE_HAIR_STYLES,
  WARDROBE_HATS,
  WARDROBE_OUTFIT_COLORS,
  type AvatarWardrobeConfig,
  type DreamNeighborCard,
  type DreamShopListing,
  type DreamTownState,
} from '../../../lib/dreamTownEngine';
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
  onToggleHeartNeighbor: (neighborId: string) => void;
  onHelpNeighbor: (neighborId: string) => void;
  onAddShopListing: (input: {
    titleTh: string;
    categoryTh: DreamShopListing['categoryTh'];
    priceCoins: number;
  }) => void;
  onRemoveShopListing: (listingId: string) => void;
  onBuyNeighborShopItem: (neighbor: DreamNeighborCard, item: DreamShopListing) => void;
  onToggleCameraPreset: () => void;
  onToggleTouchPad: () => void;
  onToggleAmbience: () => void;
  onCycleTime: () => void;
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
  onToggleHeartNeighbor,
  onHelpNeighbor,
  onAddShopListing,
  onRemoveShopListing,
  onBuyNeighborShopItem,
  onToggleCameraPreset,
  onToggleTouchPad,
  onToggleAmbience,
  onCycleTime,
  onAdvanceDay,
  onOpenSurvivalModal,
  onOpenSchoolLogin,
}) => {
  const [activeTab, setActiveTab] = useState<DreamMenuTab>(initialTab);
  const [editingTownName, setEditingTownName] = useState(dreamState.townNameTh);
  const [editingMotto, setEditingMotto] = useState(dreamState.townMottoTh);

  // My Dream Shop creation state
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemCat, setNewItemCat] = useState<DreamShopListing['categoryTh']>('ของตกแต่ง');
  const [newItemPrice, setNewItemPrice] = useState(60);

  // Expanded neighbor shop viewer
  const [openNeighborShopId, setOpenNeighborShopId] = useState<string | null>(null);

  const tabs: Array<{ id: DreamMenuTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dream', label: 'Dream Town', icon: Sparkles },
    { id: 'neighbors', label: `เพื่อนบ้าน (${neighbors.length})`, icon: Users },
    { id: 'wardrobe', label: 'แต่งตัวอวาตาร์', icon: Shirt },
    { id: 'build', label: 'สร้างเมือง & เครื่องมือ', icon: Hammer },
    { id: 'districts', label: '13 สถานที่', icon: MapPin },
    { id: 'shop', label: `ร้านของฉัน (${dreamState.myShopItems.length})`, icon: Store },
  ];

  const handleCreateListing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemTitle.trim()) return;
    onAddShopListing({
      titleTh: newItemTitle,
      categoryTh: newItemCat,
      priceCoins: newItemPrice,
    });
    setNewItemTitle('');
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-slate-950/75 flex items-center justify-center p-2.5 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] rounded-2xl bg-[#0B1222] border border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <header className="shrink-0 px-4 py-3 bg-[#0F172A] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                {dreamState.townNameTh}
              </h2>
              <p className="text-[11px] text-slate-400 truncate font-mono tabular-nums">
                {townTierTitleTh} ({townPopulation}/{townNextPopulation} คน) · ความอบอุ่นห้อง {comfortScore}/200 · {coins.toLocaleString()} เหรียญ
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
            <span>ปิดเมนู</span>
          </button>
        </header>

        {/* Clean Categorized Tab Bar */}
        <nav className="shrink-0 px-3 py-2 bg-[#0D1527] border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`h-9 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-slate-900 border border-white/10 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Tab Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* TAB 1: DREAM TOWN HUB */}
          {activeTab === 'dream' && (
            <div className="space-y-4">
              {/* 4 Signature Dream Town Pillars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMyRoom3D();
                  }}
                  className="p-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-amber-400/35 hover:border-amber-400 text-left flex items-center gap-3.5 transition cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
                    <Home className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">ตกแต่งห้องในฝัน 3D</p>
                    <p className="text-xs text-slate-400">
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
                  className="p-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-emerald-400/35 hover:border-emerald-400 text-left flex items-center gap-3.5 transition cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 flex items-center justify-center shrink-0">
                    <Blocks className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">ที่ดินในฝันของฉัน (Voxel 3D)</p>
                    <p className="text-xs text-slate-400">
                      แปลง 16×16 ส่วนตัว ให้เพื่อนในโรงเรียนมาเยี่ยมชม
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('wardrobe')}
                  className="p-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-cyan-400/35 hover:border-cyan-400 text-left flex items-center gap-3.5 transition cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-cyan-500/20 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                    <Palette className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">แต่งตัวอวาตาร์ 3D</p>
                    <p className="text-xs text-slate-400">
                      เปลี่ยนทรงผม สีชุด หมวก3D และเป้สะพายหลัง
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('neighbors')}
                  className="p-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-rose-400/35 hover:border-rose-400 text-left flex items-center gap-3.5 transition cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-400/35 text-rose-300 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">เยี่ยมเพื่อนบ้าน & กดหัวใจ</p>
                    <p className="text-xs text-slate-400">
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
                  className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left space-y-1 cursor-pointer"
                >
                  <Blocks className="w-4 h-4 text-emerald-300" />
                  <p className="text-xs font-bold text-white">ที่ดินโรงเรียน 3D</p>
                  <p className="text-[10px] text-slate-400">พื้นที่รวมทั้งห้อง</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfileDrawer('quests');
                  }}
                  className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left space-y-1 cursor-pointer"
                >
                  <Award className="w-4 h-4 text-amber-300" />
                  <p className="text-xs font-bold text-white">
                    ภารกิจรายวัน {totalReadyQuests > 0 ? `(${totalReadyQuests})` : ''}
                  </p>
                  <p className="text-[10px] text-slate-400">รับเหรียญ XP & Gems</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfileDrawer('overview');
                  }}
                  className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left space-y-1 cursor-pointer"
                >
                  <Backpack className="w-4 h-4 text-indigo-300" />
                  <p className="text-xs font-bold text-white">โปรไฟล์ & สถานะ</p>
                  <p className="text-[10px] text-slate-400">อาชีพ การเงิน เครดิต</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfileDrawer('shop');
                  }}
                  className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left space-y-1 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-cyan-300" />
                  <p className="text-xs font-bold text-white">แลกรางวัล ({gems} Gems)</p>
                  <p className="text-[10px] text-slate-400">กรอบ & สิทธิพิเศษจริง</p>
                </button>
              </div>

              {/* Town Branding Customization */}
              <div className="p-4 rounded-2xl bg-slate-900 border border-white/10 space-y-3">
                <p className="text-xs font-bold text-white">ตั้งชื่อ Dream Town & คำขวัญเมือง</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={editingTownName}
                    onChange={(e) => setEditingTownName(e.target.value)}
                    placeholder="ชื่อ Dream Town ของคุณ"
                    className="h-9 px-3 rounded-xl bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-indigo-400"
                  />
                  <input
                    type="text"
                    value={editingMotto}
                    onChange={(e) => setEditingMotto(e.target.value)}
                    placeholder="คำขวัญเมือง..."
                    className="h-9 px-3 rounded-xl bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onRenameTown(editingTownName, editingMotto)}
                  className="h-8 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                >
                  บันทึกชื่อเมือง
                </button>
              </div>

              {onOpenSchoolLogin && (
                <div className="p-3.5 rounded-2xl bg-slate-900 border border-indigo-400/25 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">เชื่อมต่อบัญชีโรงเรียน</p>
                    <p className="text-[11px] text-slate-400">
                      เข้าสู่ระบบด้วยบัญชีนักเรียนหรือครูเพื่อซิงค์ข้อมูลกับโรงเรียน
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSchoolLogin();
                    }}
                    className="h-9 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>เข้าสู่ระบบ</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: NEIGHBORS & SOCIAL */}
          {activeTab === 'neighbors' && (
            <div className="space-y-3">
              {neighbors.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-slate-900 border border-white/10 text-xs text-slate-400">
                  ยังไม่มีข้อมูลเพื่อนบ้านในโรงเรียนนี้
                </div>
              ) : (
                neighbors.map((n) => {
                  const isShopOpen = openNeighborShopId === n.id;
                  return (
                    <div
                      key={n.id}
                      className="p-4 rounded-2xl bg-slate-900 border border-white/10 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-11 h-11 rounded-xl border border-white/20 flex items-center justify-center text-white font-bold text-sm shrink-0"
                            style={{ backgroundColor: n.wardrobe.outfitColor }}
                          >
                            {n.nameTh.slice(0, 2)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-white truncate">{n.townNameTh}</h4>
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                  n.isRealClassmate
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {n.isRealClassmate ? 'เพื่อนในโรงเรียน' : 'ชาวเมือง Cozy'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 truncate">
                              {n.nameTh} · {n.careerNameTh} · {n.homeNameTh} · ห้องอบอุ่น {n.comfortScore}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleHeartNeighbor(n.id)}
                            className={`h-8 px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1 cursor-pointer tabular-nums ${
                              n.likedByMe
                                ? 'bg-rose-600 border-rose-400 text-white'
                                : 'bg-slate-800 hover:bg-slate-700 border-white/10 text-rose-300'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${n.likedByMe ? 'fill-white' : ''}`} />
                            <span>{n.heartsCount}</span>
                          </button>

                          <button
                            type="button"
                            disabled={n.helpedToday}
                            onClick={() => onHelpNeighbor(n.id)}
                            className="h-8 px-2.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 disabled:opacity-45 border border-emerald-400/35 text-emerald-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            {n.helpedToday ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>ช่วยแล้ววันนี้</span>
                              </>
                            ) : (
                              <>
                                <HandHeart className="w-3.5 h-3.5" />
                                <span>ช่วยดูแล (+15 🪙)</span>
                              </>
                            )}
                          </button>

                          {n.shopItems.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenNeighborShopId((prev) => (prev === n.id ? null : n.id))
                              }
                              className="h-8 px-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Store className="w-3.5 h-3.5" />
                              <span>ร้าน ({n.shopItems.length})</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onVisitNeighborPlot(n);
                            }}
                            className="h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                          >
                            เยี่ยมที่ดิน 3D
                          </button>
                        </div>
                      </div>

                      {isShopOpen && n.shopItems.length > 0 && (
                        <div className="pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {n.shopItems.map((item) => (
                            <div
                              key={item.id}
                              className="p-2.5 rounded-xl bg-slate-950 border border-white/10 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate">{item.titleTh}</p>
                                <p className="text-[10px] text-slate-400">{item.categoryTh}</p>
                              </div>
                              <button
                                type="button"
                                disabled={coins < item.priceCoins}
                                onClick={() => onBuyNeighborShopItem(n, item)}
                                className="h-7 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 text-xs font-bold cursor-pointer shrink-0 tabular-nums"
                              >
                                ซื้อ {item.priceCoins} 🪙
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 3: AVATAR WARDROBE */}
          {activeTab === 'wardrobe' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-900 border border-white/10 space-y-3">
                <p className="text-xs font-bold text-white">ทรงผม (Hair Style)</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {WARDROBE_HAIR_STYLES.map((hs) => {
                    const active = dreamState.wardrobe.hairStyle === hs.id;
                    return (
                      <button
                        key={hs.id}
                        type="button"
                        onClick={() => onUpdateWardrobe({ hairStyle: hs.id })}
                        className={`h-9 px-3 rounded-xl border text-xs font-bold cursor-pointer transition ${
                          active
                            ? 'bg-indigo-600 border-indigo-400 text-white'
                            : 'bg-slate-950 border-white/10 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {hs.nameTh}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900 border border-white/10 space-y-3">
                <p className="text-xs font-bold text-white">หมวก & เครื่องประดับศีรษะ 3D</p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {WARDROBE_HATS.map((hat) => {
                    const active = dreamState.wardrobe.hatId === hat.id;
                    return (
                      <button
                        key={hat.id}
                        type="button"
                        onClick={() => onUpdateWardrobe({ hatId: hat.id })}
                        className={`h-9 px-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                          active
                            ? 'bg-amber-500 border-amber-400 text-slate-950'
                            : 'bg-slate-950 border-white/10 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {hat.nameTh}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-slate-900 border border-white/10 space-y-2.5">
                  <p className="text-xs font-bold text-white">สีผม</p>
                  <div className="flex flex-wrap gap-2">
                    {WARDROBE_HAIR_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.nameTh}
                        onClick={() => onUpdateWardrobe({ hairColor: c.hex })}
                        className={`w-8 h-8 rounded-lg border-2 cursor-pointer transition ${
                          dreamState.wardrobe.hairColor === c.hex
                            ? 'border-white scale-110'
                            : 'border-white/20'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-900 border border-white/10 space-y-2.5">
                  <p className="text-xs font-bold text-white">สีเสื้อชุดตัวละคร</p>
                  <div className="flex flex-wrap gap-2">
                    {WARDROBE_OUTFIT_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.nameTh}
                        onClick={() => onUpdateWardrobe({ outfitColor: c.hex })}
                        className={`w-8 h-8 rounded-lg border-2 cursor-pointer transition ${
                          dreamState.wardrobe.outfitColor === c.hex
                            ? 'border-white scale-110'
                            : 'border-white/20'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-900 border border-white/10 space-y-2.5">
                  <p className="text-xs font-bold text-white">สีเป้สะพายหลัง</p>
                  <div className="flex flex-wrap gap-2">
                    {WARDROBE_OUTFIT_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.nameTh}
                        onClick={() => onUpdateWardrobe({ backpackColor: c.hex })}
                        className={`w-8 h-8 rounded-lg border-2 cursor-pointer transition ${
                          dreamState.wardrobe.backpackColor === c.hex
                            ? 'border-white scale-110'
                            : 'border-white/20'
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
                <p className="text-xs font-bold text-slate-300 mb-2">โหมดการเล่น & สร้างเมือง 3D</p>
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
                        className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 cursor-pointer transition ${
                          active
                            ? 'bg-indigo-600/25 border-indigo-400 text-white'
                            : 'bg-slate-900 border-white/10 hover:bg-slate-800 text-slate-200'
                        }`}
                      >
                        <Icon className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-bold">{item.title}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-300 mb-2">เครื่องมือเสริม & เวลาในเมือง</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={onToggleCameraPreset}
                    className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-bold text-cyan-300 flex items-center gap-2 cursor-pointer"
                  >
                    <Video className="w-4 h-4 shrink-0" />
                    <span>กล้อง: {cameraPreset === 'diorama' ? 'ไดโอรามา' : 'ตามตัว'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleTouchPad}
                    className={`h-10 px-3 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer ${
                      showTouchPad
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                        : 'bg-slate-900 hover:bg-slate-800 border-white/10 text-slate-300'
                    }`}
                  >
                    <Navigation className="w-4 h-4 shrink-0" />
                    <span>ปุ่มเดินบนจอ: {showTouchPad ? 'เปิด' : 'ปิด'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleAmbience}
                    className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-bold text-slate-200 flex items-center gap-2 cursor-pointer"
                  >
                    {ambienceOn ? (
                      <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span>เสียงเมือง: {ambienceOn ? 'เปิด' : 'ปิด'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onCycleTime}
                    className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-bold text-amber-300 flex items-center gap-2 cursor-pointer"
                  >
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>
                      วันที่ {dayNumber} · {timeLabelTh}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onAdvanceDay();
                      onClose();
                    }}
                    className="h-10 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-2 cursor-pointer"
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
                    className="h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-bold text-emerald-300 flex items-center gap-2 cursor-pointer"
                  >
                    <Receipt className="w-4 h-4 shrink-0" />
                    <span>งบประมาณ & บิลรายวัน</span>
                  </button>
                </div>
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
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: zone.accentHex }}
                      />
                      <p className="text-xs font-bold text-white">{zone.labelTh}</p>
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
                          className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 hover:border-indigo-400/50 text-left flex items-center gap-2.5 cursor-pointer transition"
                        >
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                            style={{ backgroundColor: `${lm.accentHex}33`, color: lm.accentHex }}
                          >
                            {zone.id === 'arcade' ? (
                              <Gamepad2 className="w-4 h-4" />
                            ) : zone.id === 'business' ? (
                              <Building2 className="w-4 h-4" />
                            ) : (
                              <MapPin className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{lm.shortNameTh}</p>
                            <p className="text-[10px] text-slate-400 truncate">{lm.subtitleTh}</p>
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
                className="p-4 rounded-2xl bg-slate-900 border border-white/10 space-y-3"
              >
                <p className="text-xs font-bold text-white">เปิดหน้าร้านใน Dream Town ของฉัน</p>
                <p className="text-[11px] text-slate-400">
                  เพื่อนร่วมโรงเรียนสามารถเข้ามาเลือกซื้อสินค้าของคุณได้จากแท็บ “เพื่อนบ้าน”
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    placeholder="ชื่อสินค้า เช่น ชานมไข่มุกโฮมเมด"
                    className="sm:col-span-2 h-9 px-3 rounded-xl bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                  <select
                    value={newItemCat}
                    onChange={(e) =>
                      setNewItemCat(e.target.value as DreamShopListing['categoryTh'])
                    }
                    className="h-9 px-2.5 rounded-xl bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="ของตกแต่ง">ของตกแต่ง</option>
                    <option value="อาหาร & เครื่องดื่ม">อาหาร & เครื่องดื่ม</option>
                    <option value="ผลผลิตฟาร์ม">ผลผลิตฟาร์ม</option>
                    <option value="งานคราฟต์">งานคราฟต์</option>
                  </select>
                  <input
                    type="number"
                    min={10}
                    max={2000}
                    value={newItemPrice}
                    onChange={(e) => setNewItemPrice(Number(e.target.value) || 50)}
                    className="h-9 px-3 rounded-xl bg-slate-950 border border-white/15 text-xs font-mono text-amber-300 focus:outline-none focus:border-amber-400"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>วางขายสินค้า</span>
                </button>
              </form>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-300">
                  รายการที่กำลังวางขาย ({dreamState.myShopItems.length}/12)
                </p>
                {dreamState.myShopItems.length === 0 ? (
                  <div className="p-6 text-center rounded-2xl bg-slate-900 border border-white/10 text-xs text-slate-400">
                    ยังไม่มีสินค้าในร้านของคุณ ลองเพิ่มรายการแรกด้านบนเลย!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {dreamState.myShopItems.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{item.titleTh}</p>
                          <p className="text-[10px] text-slate-400 font-mono tabular-nums">
                            {item.categoryTh} · {item.priceCoins} เหรียญ
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveShopListing(item.id)}
                          className="h-8 w-8 rounded-lg bg-rose-950/90 hover:bg-rose-900 border border-rose-500/40 text-rose-200 flex items-center justify-center cursor-pointer shrink-0"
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
