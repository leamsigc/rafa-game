import React, { useEffect, useRef, useState } from "react";
import { X, SprayCan, RotateCcw, Check, Palette } from "lucide-react";
import type { CarDesign, SprayMark } from "./types";
import { useT } from "../i18n/I18nContext";

interface CarCustomizerProps {
  design: CarDesign;
  onSave: (design: CarDesign) => void;
  onClose: () => void;
}

const BODY_COLORS = [
  "#ff2d55", "#f59e0b", "#22c55e", "#3b82f6",
  "#8b5cf6", "#ec4899", "#14b8a6", "#f8fafc",
  "#1e293b", "#ef4444",
];
const ACCENT_COLORS = ["#7dd3fc", "#fde047", "#f9a8d4", "#a7f3d0", "#ffffff", "#111827"];
const SPRAY_COLORS = [
  "#ffffff", "#111827", "#ff2d55", "#f59e0b", "#22c55e",
  "#3b82f6", "#8b5cf6", "#ec4899", "#22d3ee", "#fde047",
];

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export const CarCustomizer: React.FC<CarCustomizerProps> = ({ design, onSave, onClose }) => {
  const t = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [body, setBody] = useState(design.body);
  const [accent, setAccent] = useState(design.accent);
  const [marks, setMarks] = useState<SprayMark[]>(design.marks);
  const [spray, setSpray] = useState("#ffffff");
  const [size, setSize] = useState(14);
  const drawing = useRef(false);

  const redraw = React.useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0f172a");
    bg.addColorStop(1, "#1e293b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    const cx = W / 2;
    const cy = H / 2;
    const bw = W * 0.52;
    const bh = H * 0.78;

    // wheels (top-down)
    ctx.fillStyle = "#0b0b12";
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.fillRect(cx + sx * (bw / 2) - 12, cy + sy * (bh / 2) - 34, 24, 68);
      }
    }
    // body
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = body;
    roundRect(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 42);
    ctx.fill();
    ctx.restore();
    // accent stripe
    ctx.fillStyle = accent;
    roundRect(ctx, cx - bw * 0.22, cy - bh / 2 + 8, bw * 0.44, bh - 16, 24);
    ctx.fill();
    // windshield + roof window
    ctx.fillStyle = "rgba(160,220,255,0.75)";
    roundRect(ctx, cx - bw * 0.34, cy - bh * 0.32, bw * 0.68, bh * 0.22, 14);
    ctx.fill();
    ctx.fillStyle = "rgba(160,220,255,0.55)";
    roundRect(ctx, cx - bw * 0.3, cy + bh * 0.12, bw * 0.6, bh * 0.18, 12);
    ctx.fill();
    // outline
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 3;
    roundRect(ctx, cx - bw / 2, cy - bh / 2, bw, bh, 42);
    ctx.stroke();

    // spray marks
    for (const m of marks) {
      const x = m.x * W;
      const y = m.y * H;
      const r = (m.r / 100) * (W * 0.12);
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, m.color);
      grad.addColorStop(0.65, m.color + "cc");
      grad.addColorStop(1, m.color + "00");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [body, accent, marks]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  const pointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };

  const paint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const { x, y } = pointerPos(e);
    setMarks((prev) => {
      if (prev.length >= 200) return prev;
      const last = prev[prev.length - 1];
      if (last && Math.hypot(last.x - x, last.y - y) < 0.008) return prev;
      return [...prev, { x, y, r: size, color: spray }];
    });
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm p-3">
      <div className="w-full max-w-3xl max-h-[94vh] overflow-y-auto rounded-3xl border border-cyan-400/30 bg-[#0b1220] shadow-2xl text-white">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-400/15"><SprayCan className="w-6 h-6 text-cyan-300" /></div>
            <div>
              <h2 className="text-xl font-black leading-tight">{t("Happy's Garage")}</h2>
              <p className="text-[11px] text-white/50">{t("Custom paint & spray — tap or drag on the car")}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10 transition-colors" aria-label={t("Close")}>
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <canvas
              ref={canvasRef}
              width={420}
              height={620}
              className="w-full rounded-2xl border border-white/15 touch-none cursor-crosshair"
              onPointerDown={(e) => {
                drawing.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                paint(e);
              }}
              onPointerMove={paint}
              onPointerUp={() => (drawing.current = false)}
              onPointerLeave={() => (drawing.current = false)}
            />
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => setMarks([])}
                className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" /> {t("Clear spray")}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold text-white/60 mb-2 flex items-center gap-2"><Palette className="w-4 h-4" /> {t("Body color")}</p>
              <div className="flex flex-wrap gap-2">
                {BODY_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setBody(c)}
                    className={`w-9 h-9 rounded-full border-2 transition-transform ${body === c ? "border-white scale-110" : "border-white/25"}`}
                    style={{ background: c }}
                    aria-label={t("Body {color}", { color: c })}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-white/60 mb-2">{t("Accent stripe")}</p>
              <div className="flex flex-wrap gap-2">
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setAccent(c)}
                    className={`w-8 h-8 rounded-full border-2 transition-transform ${accent === c ? "border-white scale-110" : "border-white/25"}`}
                    style={{ background: c }}
                    aria-label={t("Accent {color}", { color: c })}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-white/60 mb-2 flex items-center gap-2"><SprayCan className="w-4 h-4" /> {t("Spray color")}</p>
              <div className="flex flex-wrap gap-2">
                {SPRAY_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setSpray(c)}
                    className={`w-8 h-8 rounded-full border-2 transition-transform ${spray === c ? "border-white scale-110" : "border-white/25"}`}
                    style={{ background: c }}
                    aria-label={t("Spray {color}", { color: c })}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-white/60 mb-2">{t("Spray size: {n}", { n: size })}</p>
              <input
                type="range"
                min="6"
                max="36"
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>

            <button
              onClick={() => onSave({ body, accent, marks })}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 hover:brightness-110 font-black flex items-center justify-center gap-2 shadow-lg"
            >
              <Check className="w-5 h-5" /> {t("Save my car")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
