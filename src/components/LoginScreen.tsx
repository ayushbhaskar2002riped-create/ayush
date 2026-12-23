import React, { useState } from "react";
import { ArrowRight, KeyRound, Lock, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { AyushAvatar } from "./AyushAvatar";
import { BrandLogo } from "./BrandLogo";
import type { UserPreferences } from "../types";

interface LoginScreenProps {
  prefs: UserPreferences;
  onUnlock: (updates: Partial<UserPreferences>) => void;
}

const LOGIN_BG_IMAGE = "/src/assets/images/twilight_workspace_bg_1797955471919.jpg";

export function LoginScreen({ prefs, onUnlock }: LoginScreenProps) {
  const hasSavedPin = Boolean(prefs.pin && prefs.pin.trim().length > 0);
  const [name, setName] = useState(prefs.userName || "Ayush");
  const [pinInput, setPinInput] = useState("");
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [error, setError] = useState("");
  const [imgFailed, setImgFailed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedName = name.trim() || "Ayush";
    if (hasSavedPin) {
      if (pinInput.trim() !== prefs.pin.trim()) {
        setError("That PIN doesn't match yet — give it another shot.");
        return;
      }
      onUnlock({ userName: trimmedName });
      return;
    }

    if (showPinSetup && pinInput.trim()) {
      if (pinInput.trim().length < 4) {
        setError("Pick a quick PIN or password with at least 4 characters.");
        return;
      }
      onUnlock({ userName: trimmedName, pin: pinInput.trim() });
      return;
    }

    onUnlock({ userName: trimmedName });
  };

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-12 bg-slate-100">
      {/* Left Twilight showcase */}
      <div className="relative lg:col-span-6 flex flex-col justify-between p-8 sm:p-10 lg:p-14 bg-slate-900 text-white overflow-hidden min-h-[280px] lg:min-h-screen">
        {!imgFailed ? (
          <img
            src={LOGIN_BG_IMAGE}
            alt="Calm twilight workspace overlooking dusk sky"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_75%_65%,rgba(245,158,11,0.32),transparent_45%),radial-gradient(circle_at_20%_25%,rgba(59,130,246,0.36),transparent_50%),linear-gradient(160deg,#0f172a,#1e293b)]"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-900/68 to-slate-950/75"
        />

        <div className="relative z-10">
          <BrandLogo tone="light" />
        </div>

        <div className="relative z-10 my-8 lg:my-0 max-w-lg">
          <p className="text-xs font-medium tracking-wide text-amber-300/95 mb-3">
            Personal workspace • Twilight &amp; Soft Daylight
          </p>
          <h1
            className="font-display font-bold tracking-tight text-white leading-[1.12] mb-4"
            style={{ fontSize: "clamp(1.85rem, 3.2vw, 2.85rem)", textWrap: "balance" }}
          >
            Welcome home, {prefs.userName || "Ayush"}. Your day just got lighter.
          </h1>
          <p className="text-slate-200/90 text-[15px] leading-relaxed max-w-md mb-6">
            A loyal, witty AI wingman inspired by JARVIS — built for morning pep talks, clear career roadmaps, hands-free voice chat, and your daily mission checklist.
          </p>

          <div className="hidden sm:flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Remembers past chats locally
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              Private browser memory
            </span>
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-300/80 flex items-center justify-between gap-4">
          <span>Developed by Ayush</span>
          <span className="hidden sm:inline">Powered by Gemini</span>
        </div>
      </div>

      {/* Right Soft Daylight sign-in panel */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-[#F1F5F9]">
        <div className="w-full max-w-[430px] bg-white rounded-2xl border border-slate-200/90 shadow-[0_12px_40px_rgba(15,23,42,0.06)] p-7 sm:p-9 anim-fade-up">
          <div className="flex flex-col items-center text-center mb-7">
            <AyushAvatar mood="smiling" size="xl" className="mb-4" />
            <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              {hasSavedPin ? `Unlock AyushAI OS` : `Hey ${name.trim() || "Ayush"}!`}
            </h2>
            <p className="text-sm text-slate-500 mt-1.5 max-w-[300px]">
              {hasSavedPin
                ? "Enter your quick PIN to jump back into your saved chats and checklist."
                : "Your personal cockpit is pre-configured and ready whenever you are."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Profile name
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ayush"
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[#F8FAFC] border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
                />
              </div>
            </div>

            {hasSavedPin ? (
              <div>
                <label
                  htmlFor="login-pin"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Quick PIN or password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-pin"
                    type="password"
                    autoFocus
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="Enter your saved PIN"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[#F8FAFC] border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
                  />
                </div>
              </div>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setShowPinSetup((v) => !v);
                    setError("");
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  {showPinSetup ? "Skip PIN setup for now" : "Optional: Add a quick PIN lock"}
                </button>
                {showPinSetup && (
                  <div className="mt-2.5 relative anim-fade-up">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      value={pinInput}
                      onChange={(e) => {
                        setPinInput(e.target.value);
                        if (error) setError("");
                      }}
                      placeholder="Choose a 4+ digit PIN or password"
                      className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[#F8FAFC] border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
                    />
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      Saved locally in your browser. You can change or clear it anytime in Settings.
                    </p>
                  </div>
                )}
              </div>
            )}

            {error && (
              <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200/80 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-display font-semibold text-sm shadow-[0_6px_20px_rgba(59,130,246,0.3)] transition-all cursor-pointer"
            >
              <span>{hasSavedPin ? "Unlock Workspace" : "Enter AyushAI OS"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 pt-5 border-t border-slate-100 text-center text-[11px] text-slate-400">
            Conversations, preferences &amp; checklist stay saved right in this browser.
          </p>
        </div>
      </div>
    </div>
  );
}
