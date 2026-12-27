import React from "react";

export interface FriendChat {
  name: string;
  emoji: string;
  text: string;
}

interface FriendChatBubbleProps {
  chat: FriendChat | null;
}

/**
 * A visiting friend's line, pinned to the BOTTOM of the screen where it's
 * easy to read: big type, their face and name on top, the line underneath.
 */
export const FriendChatBubble: React.FC<FriendChatBubbleProps> = ({ chat }) => {
  if (!chat) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-32 z-[80] flex justify-center px-4">
      <div className="w-full max-w-xl rounded-3xl border-4 border-sky-200 bg-white/95 px-5 py-4 shadow-2xl shadow-blue-950/40 backdrop-blur animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 text-2xl ring-2 ring-sky-300">
            {chat.emoji}
          </span>
          <span className="text-sm font-black uppercase tracking-widest text-sky-700">
            {chat.name}
          </span>
        </div>
        <p className="mt-2 text-xl font-extrabold leading-snug text-slate-900 sm:text-2xl">
          {chat.text}
        </p>
      </div>
    </div>
  );
};
