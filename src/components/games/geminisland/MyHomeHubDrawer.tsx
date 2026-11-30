import React from 'react';
import {
  ArrowUpRight,
  Blocks,
  Car,
  Check,
  Coins,
  Heart,
  Home,
  Paintbrush,
  Palette,
  PawPrint,
  Shirt,
  Sparkles,
  Sprout,
  X,
} from 'lucide-react';
import {
  CITY_PETS,
  HOME_TIERS,
  interactWithCityPet,
  VEHICLE_TIERS,
  type CityActionResult,
  type LifeCityState,
} from '../../../lib/lifeCityEngine';
import {
  EXTERIOR_DECOR_CATALOG,
  HOUSE_EXTERIOR_COLORS,
  type DreamTownState,
  type ExteriorDecorId,
} from '../../../lib/dreamTownEngine';
import type { SchoolFarmState } from '../../../lib/schoolFarmEngine';

interface MyHomeHubDrawerProps {
  ownerName: string;
  cityState: LifeCityState;
  farmState: SchoolFarmState;
  dreamTownState?: DreamTownState;
  coins?: number;
  roomComfortScore: number;
  readyCropsCount: number;
  onClose: () => void;
  onOpenInteriorRoom: () => void;
  onOpenBackyardFarm: () => void;
  onOpenVoxelYard: () => void;
  onOpenWardrobe: () => void;
  onOpenHomeUpgrades: () => void;
  onBuyOrToggleExteriorDecor?: (decorId: ExteriorDecorId) => void;
  onBuyOrSelectHouseColor?: (colorHex: string) => void;
  onRunCityAction: (result: CityActionResult) => void;
}

export const MyHomeHubDrawer: React.FC<MyHomeHubDrawerProps> = ({
  ownerName,
  cityState,
  farmState,
  dreamTownState,
  coins = farmState.coins,
  roomComfortScore,
  readyCropsCount,
  onClose,
  onOpenInteriorRoom,
  onOpenBackyardFarm,
  onOpenVoxelYard,
  onOpenWardrobe,
  onOpenHomeUpgrades,
  onBuyOrToggleExteriorDecor,
  onBuyOrSelectHouseColor,
  onRunCityAction,
}) => {
  const currentHome = HOME_TIERS.find((h) => h.id === cityState.homeId) || HOME_TIERS[0];
  const currentVehicle =
    VEHICLE_TIERS.find((v) => v.id === cityState.vehicleId) || VEHICLE_TIERS[0];
  const pet = cityState.petId !== 'none' ? CITY_PETS.find((p) => p.id === cityState.petId) : null;
  const plantedCount = farmState.tiles.filter((t) => t.kind === 'crop').length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ส่วนบ้านของเรา"
      className="fixed inset-0 z-40 bg-slate-950/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="game-panel w-full sm:max-w-xl max-h-[88dvh] rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col text-[#2C2218]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle (Mobile) */}
        <div className="sm:hidden flex justify-center pt-2 pb-1 bg-[#FFF7DF]">
          <span className="w-10 h-1 rounded-full bg-[#D7C19A]" />
        </div>

        {/* Clean Home Header */}
        <header className="game-header-bar px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 border-b-[3px] border-amber-800 text-white flex items-center justify-center shrink-0 shadow">
              <Home className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-[#2C2218] truncate">
                บ้านของ {ownerName}
              </h2>
              <p className="text-xs font-semibold text-[#6E5C46] truncate">
                {currentHome.nameTh} · {currentVehicle.nameTh} · อบอุ่น {roomComfortScore}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="กลับหน้าเมือง"
            className="game-btn-cream w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Unboxed Home Metrics Strip */}
          <div className="game-slot rounded-2xl px-3 py-2.5 grid grid-cols-3 divide-x divide-[#DEC99E] text-center">
            <div className="px-2">
              <p className="text-[11px] font-bold text-[#6E5C46]">ความสบายห้อง</p>
              <p className="text-sm font-black text-amber-700 font-mono tabular-nums mt-0.5">
                {roomComfortScore}
              </p>
            </div>
            <div className="px-2">
              <p className="text-[11px] font-bold text-[#6E5C46]">สวนหลังบ้าน</p>
              <p className="text-sm font-black text-emerald-700 font-mono tabular-nums mt-0.5">
                {readyCropsCount > 0 ? `สุก ${readyCropsCount} แปลง` : `${plantedCount} แปลง`}
              </p>
            </div>
            <div className="px-2">
              <p className="text-[11px] font-bold text-[#6E5C46]">อสังหาฯ ในเครือ</p>
              <p className="text-sm font-black text-sky-700 font-mono tabular-nums mt-0.5">
                {(cityState.ownedProperties || []).length}/4 แห่ง
              </p>
            </div>
          </div>

          {/* 4 Spatial Zones Inside Our Home */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onOpenInteriorRoom}
              className="game-card rounded-2xl p-4 text-left flex items-start gap-3 hover:-translate-y-0.5 transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Palette className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-sm font-black text-[#2C2218]">เข้าในบ้าน 3D</p>
                  <ArrowUpRight className="w-4 h-4 text-[#8B7355] shrink-0" />
                </div>
                <p className="text-xs text-[#6E5C46] mt-0.5 leading-relaxed">
                  วางเฟอร์นิเจอร์ เปลี่ยนสีผนังและพื้นห้อง 3D
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenBackyardFarm}
              className="game-card rounded-2xl p-4 text-left flex items-start gap-3 hover:-translate-y-0.5 transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Sprout className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-sm font-black text-[#2C2218]">สวน & ฟาร์มหลังบ้าน</p>
                  <ArrowUpRight className="w-4 h-4 text-[#8B7355] shrink-0" />
                </div>
                <p className="text-xs text-[#6E5C46] mt-0.5 leading-relaxed">
                  ปลูกพืช เลี้ยงปลา ชงกาแฟคาเฟ่ และส่งออเดอร์
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenVoxelYard}
              className="game-card rounded-2xl p-4 text-left flex items-start gap-3 hover:-translate-y-0.5 transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Blocks className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-sm font-black text-[#2C2218]">ลานบ้าน Voxel 3D</p>
                  <ArrowUpRight className="w-4 h-4 text-[#8B7355] shrink-0" />
                </div>
                <p className="text-xs text-[#6E5C46] mt-0.5 leading-relaxed">
                  ต่อบล็อกสร้างสวนส่วนตัวและต้อนรับเพื่อน
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenWardrobe}
              className="game-card rounded-2xl p-4 text-left flex items-start gap-3 hover:-translate-y-0.5 transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
                <Shirt className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-sm font-black text-[#2C2218]">ตู้เสื้อผ้า & ร้านบ้าน</p>
                  <ArrowUpRight className="w-4 h-4 text-[#8B7355] shrink-0" />
                </div>
                <p className="text-xs text-[#6E5C46] mt-0.5 leading-relaxed">
                  เปลี่ยนชุด ทรงผม หมวก และเปิดแผงขายของ
                </p>
              </div>
            </button>
          </div>

          {/* Exterior House Decor & Paint 3D Shop */}
          {dreamTownState && onBuyOrToggleExteriorDecor && onBuyOrSelectHouseColor && (
            <div className="game-slot rounded-2xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-black text-[#2C2218] flex items-center gap-1.5">
                  <Paintbrush className="w-4 h-4 text-amber-600" />
                  <span>แต่งภายนอกบ้าน 3D & ทาสีบ้าน ({ownerName.split(' ')[0]})</span>
                </p>
                <span className="text-[11px] font-mono font-black text-amber-800 inline-flex items-center gap-1 tabular-nums">
                  <Coins className="w-3.5 h-3.5 text-amber-500" />
                  {coins.toLocaleString()}
                </span>
              </div>

              {/* House Exterior Paint Colors */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-[#6E5C46]">สีหลังคา & ผนังหน้าบ้านบนแผนที่ 3D</p>
                <div className="flex flex-wrap gap-1.5">
                  {HOUSE_EXTERIOR_COLORS.map((col) => {
                    const isSelected = dreamTownState.houseColorHex === col.hex;
                    const isUnlocked =
                      col.costCoins === 0 || (dreamTownState.unlockedHouseColors || []).includes(col.hex);
                    return (
                      <button
                        key={col.hex}
                        type="button"
                        title={col.nameTh}
                        onClick={() => onBuyOrSelectHouseColor(col.hex)}
                        className={`h-8 px-2 rounded-xl flex items-center gap-1.5 text-[10px] font-black cursor-pointer transition ${
                          isSelected ? 'game-btn-amber' : 'game-btn-cream'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white shadow-sm shrink-0"
                          style={{ backgroundColor: col.hex }}
                        />
                        <span className="truncate max-w-[82px]">{col.nameTh.replace(/\s*\(เริ่มต้น\)/, '')}</span>
                        {isSelected ? (
                          <Check className="w-3 h-3 shrink-0" />
                        ) : !isUnlocked ? (
                          <span className="font-mono text-amber-700">{col.costCoins}🪙</span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Exterior 3D Yard Items */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-[#6E5C46] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ของแต่งหน้าบ้าน 3D (โชว์ให้ทุกคนเห็นบนแผนที่เมือง)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {EXTERIOR_DECOR_CATALOG.map((item) => {
                    const owned = (dreamTownState.ownedExteriorDecorIds || []).includes(item.id);
                    const equipped = (dreamTownState.equippedExteriorDecorIds || []).includes(item.id);
                    const canAfford = owned || coins >= item.costCoins;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyOrToggleExteriorDecor(item.id)}
                        className={`p-2.5 rounded-xl text-left flex items-center justify-between gap-2 transition cursor-pointer disabled:opacity-50 ${
                          equipped
                            ? 'game-btn-emerald'
                            : owned
                              ? 'game-btn-cream'
                              : 'game-card hover:-translate-y-0.5 text-[#2C2218]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-4 h-4 rounded shrink-0 border border-white shadow-sm"
                            style={{ backgroundColor: item.accentHex }}
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] font-black truncate">{item.nameTh}</p>
                            <p className={`text-[10px] truncate ${equipped ? 'text-emerald-50' : 'text-[#6E5C46]'}`}>
                              +{item.comfortPoints} อบอุ่น · {owned ? (equipped ? 'กำลังติดหน้าบ้าน' : 'มีแล้ว (ซ่อนอยู่)') : item.descTh}
                            </p>
                          </div>
                        </div>
                        <span className={`text-[10px] font-mono font-black shrink-0 tabular-nums whitespace-nowrap ${
                          equipped ? 'text-white' : owned ? 'text-emerald-700' : canAfford ? 'text-amber-800' : 'text-rose-600'
                        }`}>
                          {equipped ? 'แสดง 3D ✓' : owned ? 'ติดตั้งฟรี' : `${item.costCoins} 🪙`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Pet Quick Interaction & Home/EV Upgrade Row */}
          <div className="space-y-2.5 pt-1">
            {pet && (
              <div className="game-slot rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <PawPrint className="w-5 h-5 text-amber-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-black text-[#2C2218] truncate">{pet.nameTh}</p>
                    <p className="text-[11px] text-[#6E5C46] truncate">
                      {cityState.petInteractedToday
                        ? 'เล่นด้วยแล้ววันนี้ (ฟื้นพลังงานและลดเครียด)'
                        : `เล่นรับ +10⚡ · ลดเครียด -14% · +${pet.dailyWorkBonusCoins}🪙`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={cityState.petInteractedToday}
                  onClick={() => onRunCityAction(interactWithCityPet(cityState))}
                  className="game-btn-amber h-9 px-3.5 rounded-xl text-xs font-black disabled:opacity-45 cursor-pointer shrink-0 flex items-center gap-1"
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span>{cityState.petInteractedToday ? 'เล่นแล้ว' : 'ลูบหัวเล่น'}</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onOpenHomeUpgrades}
              className="game-btn-sky w-full h-11 px-4 rounded-2xl text-xs sm:text-sm font-black flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Car className="w-4 h-4 shrink-0" />
                <span>อัปเกรดตัวบ้าน 3D · รถ EV · สัตว์เลี้ยง & อสังหาฯ</span>
              </span>
              <ArrowUpRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
