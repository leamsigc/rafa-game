import React from "react";
import { X, Ticket, Coins, ShoppingBag } from "lucide-react";
import { RacingLogo } from "./RacingLogo";
import { useT } from "../i18n/I18nContext";

interface RacingTicketModalProps {
  coins: number;
  tickets: number;
  onBuy: () => void;
  onClose: () => void;
}

export const TICKET_PRICE = 300;

export const RacingTicketModal: React.FC<RacingTicketModalProps> = ({
  coins,
  tickets,
  onBuy,
  onClose,
}) => {
  const t = useT();
  const affordable = coins >= TICKET_PRICE;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-3xl border-2 border-yellow-300/40 bg-[#0b1220] p-6 text-white shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <RacingLogo size={52} compact />
            <div>
              <h2 className="text-xl font-black">{t("Racing Cars")}</h2>
              <p className="text-[11px] text-white/50">{t("Tickets for Happy's Racing Car Island")}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10" aria-label={t("Close")}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 rounded-2xl border border-white/15 bg-white/5 p-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-bold"><Ticket className="w-5 h-5 text-yellow-300" /> {t("Your tickets")}</span>
            <span className="text-2xl font-black text-yellow-300">{tickets}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-white/60"><Coins className="w-4 h-4 text-amber-400" /> {t("Your coins")}</span>
            <span className="font-black">{coins}</span>
          </div>
        </div>

        <p className="mt-4 text-center text-sm text-white/70">
          {t("One ticket lets Happy fly to the island and enter a race with the flight-attendant dog.")}
        </p>

        <button
          onClick={onBuy}
          disabled={!affordable}
          className={`mt-5 w-full py-4 rounded-2xl font-black flex items-center justify-center gap-2 transition-all ${
            affordable
              ? "bg-gradient-to-r from-amber-400 to-yellow-500 text-[#1f2937] hover:brightness-110"
              : "bg-white/10 text-white/40 cursor-not-allowed"
          }`}
        >
          <ShoppingBag className="w-5 h-5" />
          {affordable
            ? t("Buy a ticket — {n} coins", { n: TICKET_PRICE })
            : t("Need {n} more coins", { n: TICKET_PRICE - coins })}
        </button>
      </div>
    </div>
  );
};
