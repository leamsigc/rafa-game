import React from "react";
import { X, Gamepad2, Landmark, Trees, MessageCircle } from "lucide-react";
import { useT } from "../i18n/I18nContext";

interface FlagQuestionModalProps {
  dogName: string;
  onPlay: () => void;
  onTownHall: () => void;
  onPark: () => void;
  onChat: () => void;
  onClose: () => void;
}

/** Happy's answer when the trainer taps the waving flag over City Hall. */
export const FlagQuestionModal: React.FC<FlagQuestionModalProps> = ({
  dogName, onPlay, onTownHall, onPark, onChat, onClose,
}) => {
  const t = useT();
  const choices = [
    { icon: Gamepad2, label: "Play a game", hint: "Let's have some fun!", action: onPlay, color: "from-violet-600 to-fuchsia-600" },
    { icon: Landmark, label: "Visit the Town Hall", hint: "Bruno has a tutorial for you", action: onTownHall, color: "from-amber-600 to-yellow-600" },
    { icon: Trees, label: "Walk in the park", hint: "Back to the fresh air", action: onPark, color: "from-emerald-600 to-green-700" },
    { icon: MessageCircle, label: "Just chat", hint: "Tell me anything, woof!", action: onChat, color: "from-sky-600 to-blue-700" },
  ];

  return (
    <div className="fixed inset-0 z-[62] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-md rounded-3xl border-2 border-[#A7C957]/50 bg-[#F2E8CF] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="text-3xl">🐾🚩</div>
            <div>
              <h2 className="text-lg font-black text-[#386641]">{t("Woof! What do you want to do?")}</h2>
              <p className="text-xs text-[#386641]/60">
                {t("{name} is wagging his tail by the flag.", { name: dogName })}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-[#386641]/10 p-2 text-[#386641] hover:bg-[#386641]/20 active:scale-95 transition-all cursor-pointer"
            aria-label={t("Close")}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {choices.map(({ icon: Icon, label, hint, action, color }) => (
            <button
              key={label}
              onClick={() => { action(); onClose(); }}
              className={`flex items-center gap-3 rounded-2xl bg-gradient-to-br ${color} px-4 py-3 text-left text-white shadow-lg active:scale-95 transition-all cursor-pointer`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span>
                <span className="block text-sm font-black leading-tight">{t(label)}</span>
                <span className="block text-[11px] text-white/75 leading-tight">{t(hint)}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
