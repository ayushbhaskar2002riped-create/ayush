import {
  Lock,
  MessageSquare,
  Plus,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import type { ChatSession } from "../types";

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string;
  userName: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string) => void;
  onOpenSettings: () => void;
  onLockWorkspace: () => void;
}

function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    if (isToday) {
      return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    }
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

export function Sidebar({
  sessions,
  activeSessionId,
  userName,
  mobileOpen,
  onCloseMobile,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  onOpenSettings,
  onLockWorkspace,
}: SidebarProps) {
  const sorted = [...sessions].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#1E293B] text-slate-100 border-r border-slate-700/60">
      {/* Brand header */}
      <div className="px-4 py-4 flex items-center justify-between gap-2 border-b border-slate-700/60">
        <BrandLogo tone="light" />
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="md:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary New Chat action */}
      <div className="p-3.5">
        <button
          type="button"
          onClick={() => {
            onNewSession();
            onCloseMobile();
          }}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-[0_4px_14px_rgba(59,130,246,0.28)] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Saved Conversations */}
      <div className="px-4 pb-2 flex items-center justify-between">
        <span className="text-[11px] font-medium text-slate-400">
          Saved Memory
        </span>
        <span className="text-[11px] font-mono tabular-nums text-slate-400">
          {sessions.length}
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto scroll-twilight px-2.5 pb-3 space-y-1">
        {sorted.map((session) => {
          const isActive = session.id === activeSessionId;
          return (
            <div
              key={session.id}
              className={`group flex items-center gap-2 px-3 py-2.5 rounded-xl transition-colors ${
                isActive
                  ? "bg-slate-700/80 text-white"
                  : "text-slate-300 hover:bg-slate-700/40 hover:text-white"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelectSession(session.id);
                  onCloseMobile();
                }}
                className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
              >
                <MessageSquare
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? "text-amber-400" : "text-slate-400"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium truncate leading-tight">
                    {session.title}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                    {formatShortDate(session.updatedAt)} · {session.messages.length} msgs
                  </p>
                </div>
              </button>

              {sessions.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteSession(session.id)}
                  aria-label={`Delete ${session.title}`}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-md text-slate-400 hover:text-red-300 hover:bg-slate-600/60 transition-all cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom utilities & branding footer */}
      <div className="p-3 border-t border-slate-700/60 space-y-1 bg-[#172132]">
        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-200 hover:bg-slate-700/60 transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4 text-slate-400" />
          <span>Settings &amp; Memory</span>
        </button>

        <button
          type="button"
          onClick={onLockWorkspace}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-700/60 hover:text-white transition-colors cursor-pointer"
        >
          <Lock className="w-4 h-4 text-slate-400" />
          <span>Switch / Lock ({userName})</span>
        </button>

        <div className="pt-2.5 mt-1 border-t border-slate-700/50 px-3 flex items-center justify-between text-[11px] text-slate-400">
          <span className="font-medium text-slate-300/90">Developed by Ayush</span>
          <span className="text-amber-300/80">✦</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:block w-[264px] shrink-0 h-full">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="w-[82vw] max-w-[280px] h-full shadow-2xl">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={onCloseMobile}
            className="flex-1 bg-slate-950/50 backdrop-blur-[1px] cursor-pointer"
          />
        </div>
      )}
    </>
  );
}
