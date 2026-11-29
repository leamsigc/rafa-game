import React from "react";
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUpFromLine,
  ArrowDownToLine,
  RotateCw,
  RotateCcw,
  Check,
  Move3d,
  Package,
} from "lucide-react";
import { useT } from "../i18n/I18nContext";

interface EditModeBarProps {
  selectedName: string | null;
  onMove: (dx: number, dz: number) => void;
  onMoveY: (dy: number) => void;
  onRotate: (axis: "x" | "y" | "z") => void;
  onDone: () => void;
  /** Bought playground items available in the toy box. */
  inventory?: { id: string; name: string; icon: string; owned: boolean; placed: boolean }[];
  onSpawn?: (id: string) => void;
}

const PRETTY_NAMES: Record<string, string> = {
  bed: "🛏️ Bed",
  toy: "🧸 House toy",
  toycorner: "📦 Toy corner",
  lamp: "💡 Lamp",
  dresser: "🗄️ Dresser",
  bookshelf: "📚 Bookshelf",
  fridge: "❄️ Fridge",
  counters: "🍳 Counters",
  shelf: "🫙 Shelves",
  bowls: "🥣 Bowls",
  hurdle: "🏁 Agility course",
  noticeboard: "📋 Notice board",
  tabletop: "♟️ Game table",
  playground_swing: "🪑 Swing",
  playground_slide: "🛝 Slide",
};

export const EditModeBar: React.FC<EditModeBarProps> = ({
  selectedName,
  onMove,
  onMoveY,
  onRotate,
  onDone,
  inventory = [],
  onSpawn,
}) => {
  const t = useT();
  const padBtn =
    "p-3 rounded-2xl bg-white/90 hover:bg-white active:bg-[#A7C957] text-[#386641] shadow-md border border-[#386641]/20 transition-all active:scale-95 cursor-pointer touch-none select-none";
  return (
    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-40 pointer-events-auto">
      <div className="bg-[#1f2937]/90 backdrop-blur-md border border-white/15 rounded-3xl px-4 py-3 shadow-2xl text-[#F2E8CF] max-w-[94vw]">
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="text-xs font-black flex items-center gap-1.5">
            <Move3d className="w-4 h-4 text-[#A7C957]" />
            {t("Edit mode:")}{" "}
            {selectedName
              ? t(PRETTY_NAMES[selectedName]?.replace(/^[^A-Za-z]+/, "") || (selectedName.startsWith("tree") ? "Tree" : selectedName))
              : t("tap anything (park + rooms)")}
          </span>
          <button
            onClick={onDone}
            className="px-3 py-1.5 rounded-full text-xs font-black bg-[#A7C957] hover:bg-[#97b949] text-[#1d3325] flex items-center gap-1 transition cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> {t("Done")}
          </button>
        </div>

        {/* Toy box: take bought playground items out and place them */}
        {inventory.length > 0 && (
          <div className="mb-2 rounded-2xl bg-white/10 border border-white/10 px-2.5 py-2">
            <div className="flex items-center gap-1.5 mb-1.5 text-[10px] font-black uppercase tracking-wider text-white/70">
              <Package className="w-3.5 h-3.5 text-[#A7C957]" /> {t("Toy box — tap to take out")}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {inventory.map((item) => {
                const isOwned = item.owned;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSpawn?.(item.id)}
                    title={
                      isOwned
                        ? item.placed
                          ? t("Select the placed {name}", { name: t(item.name) })
                          : t("Take the {name} out of the box", { name: t(item.name) })
                        : t("Buy the {name} in the city Shop", { name: t(item.name) })
                    }
                    className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black flex items-center gap-1 transition-all active:scale-95 cursor-pointer border ${
                      isOwned
                        ? item.placed
                          ? "bg-[#A7C957] text-[#1d3325] border-[#A7C957]"
                          : "bg-white/90 text-[#386641] border-white/40 hover:bg-white"
                        : "bg-white/5 text-white/45 border-white/10"
                    }`}
                  >
                    <span className="text-sm">{item.icon}</span>
                    {t(item.name)}
                    <span className="text-[8px] font-bold opacity-70">
                      {!isOwned ? t("· Shop") : item.placed ? t("· out") : t("· take out")}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center justify-center gap-4">
          {/* Move pad */}
          <div className="grid grid-cols-3 gap-1">
            <span />
            <button className={padBtn} onClick={() => onMove(0, -0.25)} aria-label={t("Move forward")}>
              <ChevronUp className="w-5 h-5" />
            </button>
            <span />
            <button className={padBtn} onClick={() => onMove(-0.25, 0)} aria-label={t("Move left")}>
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button className={padBtn} onClick={() => onMove(0, 0.25)} aria-label={t("Move back")}>
              <ChevronDown className="w-5 h-5" />
            </button>
            <button className={padBtn} onClick={() => onMove(0.25, 0)} aria-label={t("Move right")}>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Lift pad (Y axis) */}
          <div className="flex flex-col gap-1">
            <button className={padBtn} onClick={() => onMoveY(0.25)} aria-label={t("Lift up")} title={t("Lift up (Y axis)")}>
              <ArrowUpFromLine className="w-5 h-5" />
            </button>
            <button className={padBtn} onClick={() => onMoveY(-0.25)} aria-label={t("Lower down")} title={t("Lower down (Y axis)")}>
              <ArrowDownToLine className="w-5 h-5" />
            </button>
          </div>

          {/* Rotate pad */}
          <div className="grid grid-cols-2 gap-1">
            <button className={padBtn} onClick={() => onRotate("y")} aria-label={t("Spin around")} title={t("Spin (Y axis)")}>
              <RotateCw className="w-5 h-5" />
            </button>
            <button className={padBtn} onClick={() => onRotate("x")} aria-label={t("Tilt forward")} title={t("Tilt (X axis)")}>
              <span className="text-sm font-black">X</span>
            </button>
            <button className={padBtn} onClick={() => onRotate("z")} aria-label={t("Tilt sideways")} title={t("Tilt (Z axis)")}>
              <span className="text-sm font-black">Z</span>
            </button>
            <button
              className={padBtn}
              onClick={() => {
                onRotate("y");
                onRotate("y");
                onRotate("y");
              }}
              aria-label={t("Spin back")}
              title={t("Spin back")}
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        <p className="mt-2 text-center text-[10px] text-white/60 font-semibold leading-relaxed">
          {t("👆 Drag moves • double-tap spins • two-finger tap tilts • pinch lifts/lowers • hold nudges up")}
          <br />
          {t("⌨️ Arrows move • Shift+Up/Down spins (Y) • Shift+Left/Right tilts (X/Z)")}
        </p>
      </div>
    </div>
  );
};
