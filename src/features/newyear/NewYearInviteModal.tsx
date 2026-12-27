import React from "react";
import { useT } from "../i18n/I18nContext";

interface NewYearInviteModalProps {
  /** Player said yes — point them at the hallway phone. */
  onInvite: () => void;
  /** Player deferred — never nag again. */
  onLater: () => void;
}

/**
 * First-load prompt of the New Year countdown week: Happy asks whether he
 * should invite friends over, and points at the phone on the hallway shelf.
 */
export const NewYearInviteModal: React.FC<NewYearInviteModalProps> = ({ onInvite, onLater }) => {
  const t = useT();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-md rounded-3xl border-4 border-indigo-400/40 bg-gradient-to-b from-indigo-950 to-purple-950 p-6 text-slate-100 shadow-2xl shadow-indigo-900/60 animate-in zoom-in-95 duration-200">
        <p className="text-center text-5xl" aria-hidden>
          🐶💬🎆
        </p>
        <h2 className="mt-3 text-center text-xl font-black">{t("Happy has news!")}</h2>
        <p className="mt-2 text-center text-sm leading-relaxed text-indigo-100">
          {t(
            "Woof! It's New Year week — the sky is always night and fireworks are popping! I want to celebrate with friends. Press the phone on the hallway shelf to call them!"
          )}
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            onClick={onInvite}
            className="flex-1 rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-bold text-emerald-950 transition hover:bg-emerald-400 active:scale-95"
          >
            📞 {t("Invite them!")}
          </button>
          <button
            onClick={onLater}
            className="flex-1 rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold transition hover:bg-white/20 active:scale-95"
          >
            {t("Maybe later")}
          </button>
        </div>
      </div>
    </div>
  );
};