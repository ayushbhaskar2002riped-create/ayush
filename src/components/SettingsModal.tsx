import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  KeyRound,
  RotateCcw,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import type { UserPreferences } from "../types";

interface SettingsModalProps {
  open: boolean;
  prefs: UserPreferences;
  voices: SpeechSynthesisVoice[];
  onClose: () => void;
  onSavePrefs: (next: UserPreferences) => void;
  onNewSession: () => void;
  onClearAllMemory: () => void;
  onTestVoice: (voiceName: string, rate: number) => void;
}

export function SettingsModal({
  open,
  prefs,
  voices,
  onClose,
  onSavePrefs,
  onNewSession,
  onClearAllMemory,
  onTestVoice,
}: SettingsModalProps) {
  const [userName, setUserName] = useState(prefs.userName);
  const [goals, setGoals] = useState(prefs.goals);
  const [pin, setPin] = useState(prefs.pin);
  const [voiceEnabled, setVoiceEnabled] = useState(prefs.voiceEnabled);
  const [voiceName, setVoiceName] = useState(prefs.voiceName);
  const [speechRate, setSpeechRate] = useState(prefs.speechRate);
  const [autoSendVoice, setAutoSendVoice] = useState(prefs.autoSendVoice);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const displayedVoices = englishVoices.length > 0 ? englishVoices : voices;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePrefs({
      userName: userName.trim() || "Ayush",
      goals: goals.trim(),
      pin: pin.trim(),
      voiceEnabled,
      voiceName,
      speechRate,
      autoSendVoice,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden anim-fade-up">
        <div className="flex items-center justify-between px-6 py-4 bg-[#1E293B] text-white shrink-0">
          <div>
            <h2 id="settings-title" className="font-display font-bold text-base">
              Preferences &amp; Memory
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Personalize how AyushAI talks, remembers, and protects your workspace
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto scroll-daylight p-6 space-y-6">
          {/* Profile & Goals */}
          <section className="space-y-3.5">
            <h3 className="font-display font-semibold text-sm text-slate-900">
              Personal Profile &amp; Mentor Context
            </h3>
            <div>
              <label htmlFor="pref-name" className="block text-xs font-medium text-slate-600 mb-1">
                What should I call you?
              </label>
              <input
                id="pref-name"
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F8FAFC] border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="pref-goals" className="block text-xs font-medium text-slate-600 mb-1">
                Current goals &amp; career focus
              </label>
              <textarea
                id="pref-goals"
                rows={3}
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
                placeholder="e.g., Land a senior full-stack role, ship side projects, stay consistent with gym..."
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F8FAFC] border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 resize-none"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                AyushAI uses this to tailor your pep talks, task breakdowns, and career roadmaps.
              </p>
            </div>
          </section>

          <hr className="border-slate-200/80" />

          {/* Voice Settings */}
          <section className="space-y-3.5">
            <h3 className="font-display font-semibold text-sm text-slate-900 flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-blue-600" />
              Voice &amp; Speech Controls
            </h3>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-slate-800">Auto-speak replies</p>
                <p className="text-xs text-slate-500">
                  Read AyushAI responses aloud automatically using browser speech
                </p>
              </div>
              <input
                type="checkbox"
                checked={voiceEnabled}
                onChange={(e) => setVoiceEnabled(e.target.checked)}
                className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-slate-800">Hands-free voice send</p>
                <p className="text-xs text-slate-500">
                  Automatically send your message once you finish speaking
                </p>
              </div>
              <input
                type="checkbox"
                checked={autoSendVoice}
                onChange={(e) => setAutoSendVoice(e.target.checked)}
                className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
              />
            </label>

            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label htmlFor="pref-voice" className="block text-xs font-medium text-slate-600 mb-1">
                  Assistant voice
                </label>
                <select
                  id="pref-voice"
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#F8FAFC] border border-slate-200 text-slate-800 focus:outline-none focus:border-blue-500"
                >
                  <option value="">Auto (best natural English voice)</option>
                  {displayedVoices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="pref-rate" className="text-xs font-medium text-slate-600">
                    Speaking pace
                  </label>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {speechRate.toFixed(2)}x
                  </span>
                </div>
                <input
                  id="pref-rate"
                  type="range"
                  min={0.8}
                  max={1.35}
                  step={0.05}
                  value={speechRate}
                  onChange={(e) => setSpeechRate(Number(e.target.value))}
                  className="w-full accent-blue-600 mt-1.5 cursor-pointer"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => onTestVoice(voiceName, speechRate)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Test voice preview
            </button>
          </section>

          <hr className="border-slate-200/80" />

          {/* Quick PIN Lock */}
          <section className="space-y-2.5">
            <h3 className="font-display font-semibold text-sm text-slate-900 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-500" />
              Quick PIN Lock (Optional)
            </h3>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Leave blank for instant unlock, or set a PIN"
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F8FAFC] border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
            />
            <p className="text-[11px] text-slate-400">
              Stored locally in your browser so only you unlock AyushAI OS on this device.
            </p>
          </section>

          <hr className="border-slate-200/80" />

          {/* Memory Management */}
          <section className="space-y-3">
            <h3 className="font-display font-semibold text-sm text-slate-900">
              Chat Sessions &amp; Memory
            </h3>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onNewSession();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                New Session
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200/80 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear All Memory
                </button>
              ) : (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span className="text-xs font-medium text-red-800">Erase all saved chats?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllMemory();
                      setConfirmClear(false);
                      onClose();
                    }}
                    className="text-xs font-bold text-red-700 hover:underline cursor-pointer"
                  >
                    Yes, clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-xs font-medium text-slate-600 hover:underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </section>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-[0_4px_14px_rgba(59,130,246,0.28)] transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Save Preferences
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
