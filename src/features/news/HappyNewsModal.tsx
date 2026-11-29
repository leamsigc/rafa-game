import React, { useMemo } from "react";
import { X, Newspaper } from "lucide-react";
import { getToday } from "../journal/dayJournal";
import { makeHeadlines, type NewsContext } from "./happyNewsData";
import { useLanguage, useT } from "../i18n/I18nContext";

interface HappyNewsModalProps {
  context: Omit<NewsContext, "today">;
  onClose: () => void;
}

/** The town newspaper — headlines are generated from the trainer's own save. */
export const HappyNewsModal: React.FC<HappyNewsModalProps> = ({ context, onClose }) => {
  const t = useT();
  const language = useLanguage();
  const today = useMemo(() => getToday(), []);
  const articles = useMemo(
    () => makeHeadlines({ ...context, today: today.counts && Object.keys(today.counts).length ? today : null }, t),
    [context, today, t]
  );

  return (
    <div className="fixed inset-0 z-[63] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 animate-in fade-in duration-150">
      <div className="w-full max-w-2xl max-h-[94vh] overflow-y-auto no-scrollbar rounded-sm border-4 border-[#d9cdb4] bg-[#f6efdd] p-4 sm:p-7 shadow-2xl text-[#2d2a22]" style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.015) 0px, rgba(0,0,0,0.015) 1px, transparent 1px, transparent 4px)" }}>
        <div className="flex items-start justify-between gap-3 border-b-4 border-double border-[#2d2a22] pb-3">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-[#6b6250]">
              <Newspaper className="w-3.5 h-3.5" /> {t("Est. this morning")}
            </div>
            <h2 className="mt-1 text-3xl sm:text-5xl font-black tracking-tight" style={{ fontFamily: "Georgia, serif" }}>
              Happy News
            </h2>
            <p className="mt-1 text-xs font-bold text-[#6b6250]">
              {t("THE GOOD DOG TRIBUNE")} · {new Date().toLocaleDateString(language, { month: "long", day: "numeric", year: "numeric" })}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-[#2d2a22]/10 p-2 hover:bg-[#2d2a22]/20 active:scale-95 transition-all cursor-pointer"
            aria-label={t("Close")}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {articles.map((a, i) => (
            <article
              key={a.id}
              className={`relative rounded-sm border border-[#c9bda2] bg-white/40 p-3 sm:p-4 ${i === 0 ? "sm:col-span-2 bg-white/70" : ""}`}
            >
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#8a5a2b]">
                <span>{a.emoji}</span> {t(a.section)}
              </div>
              <h3 className={`font-black leading-tight ${i === 0 ? "text-xl sm:text-3xl" : "text-base sm:text-lg"}`} style={{ fontFamily: "Georgia, serif" }}>
                {t(a.headline)}
              </h3>
              <p className={`mt-1.5 text-[#4a4538] leading-relaxed ${i === 0 ? "text-sm" : "text-xs"}`}>
                {t(a.body)}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-5 border-t-2 border-dashed border-[#c9bda2] pt-3 text-center text-[11px] font-bold text-[#6b6250]">
          {t('🐾 Published by Happy himself · "Every day is front-page news."')}
        </div>
      </div>
    </div>
  );
};
