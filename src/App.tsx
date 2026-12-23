import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ListTodo,
  Menu,
  Mic,
  MicOff,
  Plus,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AyushAvatar } from "./components/AyushAvatar";
import { BrandLogo } from "./components/BrandLogo";
import { ChecklistPanel } from "./components/ChecklistPanel";
import { LoginScreen } from "./components/LoginScreen";
import { MessageContent } from "./components/MessageContent";
import { SettingsModal } from "./components/SettingsModal";
import { Sidebar } from "./components/Sidebar";
import type {
  AvatarMood,
  ChatMessage,
  ChatSession,
  ChecklistItem,
  SuggestedTask,
  TaskCategory,
  TaskPriority,
  ToastNotice,
  UserPreferences,
} from "./types";
import {
  cleanTextForSpeech,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  pickPreferredVoice,
} from "./utils/speech";
import {
  clearChatMemory,
  createNewSession,
  getTimeOfDay,
  loadActiveSessionId,
  loadAuth,
  loadChecklist,
  loadPrefs,
  loadSessions,
  saveActiveSessionId,
  saveAuth,
  saveChecklist,
  savePrefs,
  saveSessions,
} from "./utils/storage";

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

const QUICK_ACTIONS = [
  {
    id: "pep-talk",
    label: "☀️ Morning Pep Talk",
    prompt:
      "Give me an energetic, warm, witty morning pep talk to fire me up for today! Acknowledge where I'm at on my checklist and end with one sharp focus move.",
  },
  {
    id: "career-roadmap",
    label: "🚀 Career Roadmap",
    prompt:
      "Act as my Career Path Guide! Based on my current goals, build me a clear step-by-step roadmap with practical milestones I can actually execute over the next 30 to 90 days.",
  },
  {
    id: "simplify-task",
    label: "🧠 Simplify a Task",
    prompt:
      "Help me simplify a tough task right now! Ask me what feels overwhelming OR pick my top open mission on my checklist and break it down into tiny, painless 15-minute steps.",
  },
];

const MOOD_LABELS: Record<AvatarMood, string> = {
  smiling: "Ready to help",
  listening: "Listening to you...",
  thinking: "Thinking...",
  speaking: "Speaking aloud...",
  celebrating: "Awesome win!",
};

function makeTaskKey(t: SuggestedTask): string {
  return `${t.title.trim().toLowerCase()}|${t.category}`;
}

function makeSessionTitleFromText(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "New Chat";
  return cleaned.length > 32 ? `${cleaned.slice(0, 32)}…` : cleaned;
}

export default function App() {
  const [auth, setAuth] = useState(() => loadAuth());
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPrefs());
  const [sessions, setSessions] = useState<ChatSession[]>(() => loadSessions(loadPrefs().userName));
  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    const saved = loadActiveSessionId();
    const initialSessions = loadSessions(loadPrefs().userName);
    if (saved && initialSessions.some((s) => s.id === saved)) return saved;
    return initialSessions[0].id;
  });
  const [checklist, setChecklist] = useState<ChecklistItem[]>(() => loadChecklist());

  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [baseMood, setBaseMood] = useState<"smiling" | "celebrating">("smiling");
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileChecklistOpen, setMobileChecklistOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const celebrateTimerRef = useRef<number | null>(null);
  const latestVoiceTextRef = useRef<string>("");
  const sendMessageRef = useRef<(text: string) => void>(() => {});

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  // Derived expressive avatar mood
  const avatarMood: AvatarMood = isCelebrating
    ? "celebrating"
    : isListening
      ? "listening"
      : isSending
        ? "thinking"
        : isSpeaking
          ? "speaking"
          : baseMood;

  const pushToast = useCallback((message: string, tone: ToastNotice["tone"] = "blue") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const triggerCelebration = useCallback((durationMs = 2600) => {
    if (celebrateTimerRef.current) {
      window.clearTimeout(celebrateTimerRef.current);
    }
    setIsCelebrating(true);
    celebrateTimerRef.current = window.setTimeout(() => {
      setIsCelebrating(false);
      celebrateTimerRef.current = null;
    }, durationMs);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    saveAuth(auth);
  }, [auth]);

  useEffect(() => {
    savePrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveActiveSessionId(activeSessionId);
  }, [activeSessionId]);

  useEffect(() => {
    saveChecklist(checklist);
  }, [checklist]);

  // Load browser speech synthesis voices
  useEffect(() => {
    if (!isSpeechSynthesisSupported()) return;
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      setAvailableVoices(synth.getVoices());
    };
    loadVoices();
    synth.onvoiceschanged = loadVoices;
    return () => {
      synth.onvoiceschanged = null;
    };
  }, []);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages.length, isSending]);

  // Cleanup speech/recognition on unmount
  useEffect(() => {
    return () => {
      if (celebrateTimerRef.current) window.clearTimeout(celebrateTimerRef.current);
      if (isSpeechSynthesisSupported()) window.speechSynthesis.cancel();
      recognitionRef.current?.abort();
    };
  }, []);

  // Speech synthesis helpers
  const stopSpeaking = useCallback(() => {
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingMessageId(null);
  }, []);

  const speakText = useCallback(
    (
      rawText: string,
      messageId: string | null = null,
      overrideVoiceName?: string,
      overrideRate?: number
    ) => {
      if (!isSpeechSynthesisSupported()) return;
      const synth = window.speechSynthesis;
      synth.cancel();

      const cleaned = cleanTextForSpeech(rawText);
      if (!cleaned) return;

      const utterance = new SpeechSynthesisUtterance(cleaned);
      const voices = synth.getVoices().length > 0 ? synth.getVoices() : availableVoices;
      const selected = pickPreferredVoice(voices, overrideVoiceName ?? prefs.voiceName);
      if (selected) utterance.voice = selected;
      utterance.rate = overrideRate ?? prefs.speechRate ?? 1.02;
      utterance.pitch = 1.03;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setSpeakingMessageId(messageId);
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      };

      synth.speak(utterance);
    },
    [availableVoices, prefs.speechRate, prefs.voiceName]
  );

  // Checklist CRUD
  const addChecklistItem = useCallback(
    (
      title: string,
      category: TaskCategory = "Focus",
      priority: TaskPriority = "medium",
      source: ChecklistItem["source"] = "user",
      silent = false
    ) => {
      const cleaned = title.trim();
      if (!cleaned) return;
      const newItem: ChecklistItem = {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: cleaned,
        completed: false,
        category,
        priority,
        createdAt: new Date().toISOString(),
        source,
      };
      setChecklist((prev) => [newItem, ...prev]);
      if (!silent) {
        pushToast(`Added "${cleaned}" to checklist`, "blue");
      }
    },
    [pushToast]
  );

  const toggleChecklistItem = useCallback(
    (id: string) => {
      setChecklist((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, completed: !item.completed } : item
        );
        const toggled = next.find((t) => t.id === id);
        if (toggled?.completed) {
          const allDone = next.length > 0 && next.every((t) => t.completed);
          triggerCelebration(allDone ? 4200 : 2000);
          pushToast(
            allDone
              ? "Every mission cleared, Ayush! Incredible work!"
              : `Checked off "${toggled.title}"`,
            "amber"
          );
        }
        return next;
      });
    },
    [pushToast, triggerCelebration]
  );

  const editChecklistItem = useCallback((id: string, title: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, title } : item))
    );
  }, []);

  const deleteChecklistItem = useCallback((id: string) => {
    setChecklist((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearCompletedTasks = useCallback(() => {
    setChecklist((prev) => prev.filter((item) => !item.completed));
    pushToast("Cleared completed tasks", "blue");
  }, [pushToast]);

  // Add AI suggested task with one click
  const handleAddSuggestion = useCallback(
    (messageId: string, suggestion: SuggestedTask) => {
      const key = makeTaskKey(suggestion);
      addChecklistItem(suggestion.title, suggestion.category, suggestion.priority, "ai-suggested");
      setSessions((prev) =>
        prev.map((session) =>
          session.id !== activeSessionId
            ? session
            : {
                ...session,
                messages: session.messages.map((msg) =>
                  msg.id !== messageId
                    ? msg
                    : {
                        ...msg,
                        addedSuggestionKeys: Array.from(
                          new Set([...(msg.addedSuggestionKeys || []), key])
                        ),
                      }
                ),
              }
        )
      );
      triggerCelebration(1500);
    },
    [activeSessionId, addChecklistItem, triggerCelebration]
  );

  // Send message to Gemini server API
  const handleSendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isSending) return;

      stopSpeaking();
      const userMsg: ChatMessage = {
        id: `msg-user-${Date.now()}`,
        role: "user",
        text: trimmed,
        timestamp: new Date().toISOString(),
      };

      const targetSessionId = activeSession.id;
      const existingMsgs = activeSession.messages;
      const updatedMessages = [...existingMsgs, userMsg];
      const shouldRetitle =
        existingMsgs.length <= 1 && activeSession.title === "Today's Mission";

      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? {
                ...s,
                title: shouldRetitle ? makeSessionTitleFromText(trimmed) : s.title,
                updatedAt: new Date().toISOString(),
                messages: updatedMessages,
              }
            : s
        )
      );
      setInput("");
      setIsSending(true);

      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }

      try {
        const { label: timeOfDay, localTime } = getTimeOfDay();
        const apiMessages = updatedMessages
          .filter((m) => !m.isError)
          .slice(-16)
          .map((m) => ({ role: m.role, text: m.text }));

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: apiMessages,
            userName: prefs.userName || "Ayush",
            goals: prefs.goals,
            checklist: checklist.map((t) => ({
              title: t.title,
              completed: t.completed,
              category: t.category,
              priority: t.priority,
            })),
            timeOfDay,
            localTime,
          }),
        });

        const data = (await res.json()) as {
          error?: string;
          reply?: string;
          mood?: "smiling" | "thinking" | "celebrating";
          autoAddedTasks?: SuggestedTask[];
          suggestedTasks?: SuggestedTask[];
        };

        if (!res.ok) {
          throw new Error(data.error || "Couldn't reach AyushAI right now.");
        }

        const autoTasks = Array.isArray(data.autoAddedTasks) ? data.autoAddedTasks : [];
        const suggested = Array.isArray(data.suggestedTasks) ? data.suggestedTasks : [];

        // Auto-sync tasks requested in chat!
        if (autoTasks.length > 0) {
          const newItems: ChecklistItem[] = autoTasks.map((t, idx) => ({
            id: `task-ai-${Date.now()}-${idx}`,
            title: t.title,
            completed: false,
            category: t.category,
            priority: t.priority,
            createdAt: new Date().toISOString(),
            source: "ai-auto",
          }));
          setChecklist((prev) => [...newItems, ...prev]);
          triggerCelebration(3000);
          pushToast(
            autoTasks.length === 1
              ? `Auto-added "${autoTasks[0].title}" to your checklist!`
              : `Auto-added ${autoTasks.length} tasks to your checklist!`,
            "amber"
          );
        } else if (data.mood === "celebrating") {
          triggerCelebration(2400);
        }

        const assistantMsg: ChatMessage = {
          id: `msg-ai-${Date.now()}`,
          role: "assistant",
          text:
            data.reply ||
            `Got it, ${prefs.userName || "Ayush"}! Let me know what we're tackling next.`,
          timestamp: new Date().toISOString(),
          mood: data.mood || "smiling",
          autoAddedTasks: autoTasks,
          suggestedTasks: suggested,
          addedSuggestionKeys: [],
        };

        setBaseMood(data.mood === "celebrating" ? "celebrating" : "smiling");
        setSessions((prev) =>
          prev.map((s) =>
            s.id === targetSessionId
              ? {
                  ...s,
                  updatedAt: new Date().toISOString(),
                  messages: [...s.messages, assistantMsg],
                }
              : s
          )
        );

        if (prefs.voiceEnabled) {
          speakText(assistantMsg.text, assistantMsg.id);
        }
      } catch (err) {
        const errorText =
          err instanceof Error
            ? err.message
            : "Something hiccuped while talking to Gemini. Please try again.";
        const errMsg: ChatMessage = {
          id: `msg-err-${Date.now()}`,
          role: "assistant",
          text: errorText,
          timestamp: new Date().toISOString(),
          mood: "smiling",
          isError: true,
        };
        setSessions((prev) =>
          prev.map((s) =>
            s.id === targetSessionId
              ? {
                  ...s,
                  updatedAt: new Date().toISOString(),
                  messages: [...s.messages, errMsg],
                }
              : s
          )
        );
        pushToast("Could not reach AyushAI", "red");
      } finally {
        setIsSending(false);
      }
    },
    [
      activeSession,
      checklist,
      isSending,
      prefs.goals,
      prefs.userName,
      prefs.voiceEnabled,
      pushToast,
      speakText,
      stopSpeaking,
      triggerCelebration,
    ]
  );

  // Keep latest ref for speech recognition onend callback
  useEffect(() => {
    sendMessageRef.current = handleSendMessage;
  }, [handleSendMessage]);

  // Speech-to-Text (Web Speech API)
  const toggleListening = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      pushToast(
        "Voice input isn't supported in this browser — try Chrome or Edge!",
        "amber"
      );
      return;
    }

    stopSpeaking();

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRecCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRecCtor) return;

    const recognition = new SpeechRecCtor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    latestVoiceTextRef.current = "";

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = res[0]?.transcript || "";
        if (res.isFinal) {
          finalChunk += transcript;
        } else {
          interimChunk += transcript;
        }
      }
      if (finalChunk) {
        latestVoiceTextRef.current = (
          latestVoiceTextRef.current +
          " " +
          finalChunk
        ).trim();
      }
      const display = (latestVoiceTextRef.current + " " + interimChunk).trim();
      setInterimTranscript(display);
      setInput(display);
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      setInterimTranscript("");
      if (event.error === "not-allowed") {
        pushToast("Microphone access was blocked. Please allow mic permissions.", "red");
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        pushToast("Voice capture hiccuped — try tapping the mic again.", "amber");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      const captured = latestVoiceTextRef.current.trim();
      setInterimTranscript("");
      if (captured && prefs.autoSendVoice) {
        sendMessageRef.current(captured);
      }
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    setInterimTranscript("");
    try {
      recognition.start();
    } catch {
      setIsListening(false);
    }
  }, [isListening, prefs.autoSendVoice, pushToast, stopSpeaking]);

  // Session actions
  const handleNewSession = useCallback(() => {
    stopSpeaking();
    const fresh = createNewSession(prefs.userName || "Ayush");
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setBaseMood("smiling");
    pushToast("Started a fresh session", "blue");
  }, [prefs.userName, pushToast, stopSpeaking]);

  const handleDeleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => {
        if (prev.length <= 1) return prev;
        const remaining = prev.filter((s) => s.id !== id);
        if (activeSessionId === id && remaining.length > 0) {
          setActiveSessionId(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeSessionId]
  );

  const handleClearAllMemory = useCallback(() => {
    stopSpeaking();
    clearChatMemory();
    const fresh = createNewSession(prefs.userName || "Ayush");
    setSessions([fresh]);
    setActiveSessionId(fresh.id);
    setBaseMood("smiling");
    pushToast("Memory cleared — fresh slate, Ayush!", "amber");
  }, [prefs.userName, pushToast, stopSpeaking]);

  const handleUnlock = (updates: Partial<UserPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...updates }));
    setAuth({ isAuthenticated: true, lastLoginAt: new Date().toISOString() });
    triggerCelebration(2200);
  };

  const handleLockWorkspace = () => {
    stopSpeaking();
    setAuth((prev) => ({ ...prev, isAuthenticated: false }));
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 132)}px`;
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(input);
    }
  };

  const openTaskCount = checklist.filter((t) => !t.completed).length;

  if (!auth.isAuthenticated) {
    return <LoginScreen prefs={prefs} onUnlock={handleUnlock} />;
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#F1F5F9] text-slate-900">
      {/* Left Twilight Sidebar */}
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSession.id}
        userName={prefs.userName || "Ayush"}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectSession={(id) => {
          stopSpeaking();
          setActiveSessionId(id);
        }}
        onNewSession={handleNewSession}
        onDeleteSession={handleDeleteSession}
        onOpenSettings={() => setSettingsOpen(true)}
        onLockWorkspace={handleLockWorkspace}
      />

      {/* Center Soft Daylight Workspace */}
      <div className="flex-1 min-w-0 flex flex-col h-full">
        {/* Top Twilight Header */}
        <header className="h-[64px] px-4 sm:px-6 bg-[#1E293B] text-white border-b border-slate-700/70 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
              className="md:hidden p-2 -ml-1 rounded-lg text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="md:hidden">
              <BrandLogo compact tone="light" />
            </div>

            <div className="hidden md:flex items-center gap-3 min-w-0">
              <AyushAvatar mood={avatarMood} size="sm" />
              <div className="min-w-0">
                <h1 className="font-display font-semibold text-[15px] text-white truncate">
                  Welcome back, {prefs.userName || "Ayush"}! Ready to crush today?
                </h1>
                <p className="text-[11px] text-slate-300/90 flex items-center gap-1.5 truncate">
                  <span>{MOOD_LABELS[avatarMood]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{activeSession.title}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeaking}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop Speaking</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const next = !prefs.voiceEnabled;
                setPrefs((prev) => ({ ...prev, voiceEnabled: next }));
                if (!next) stopSpeaking();
                pushToast(
                  next ? "Voice replies turned on" : "Voice replies muted",
                  "blue"
                );
              }}
              title={prefs.voiceEnabled ? "Mute voice replies" : "Enable voice replies"}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                prefs.voiceEnabled
                  ? "bg-blue-500/20 text-blue-200 hover:bg-blue-500/30 border border-blue-400/30"
                  : "bg-slate-700/70 text-slate-300 hover:bg-slate-700 border border-slate-600/60"
              }`}
            >
              {prefs.voiceEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {prefs.voiceEnabled ? "Voice On" : "Voice Off"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileChecklistOpen(true)}
              aria-label="Open checklist"
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700/80 hover:bg-slate-700 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <ListTodo className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-mono tabular-nums">{openTaskCount}</span>
            </button>
          </div>
        </header>

        {/* Scrollable Chat Feed */}
        <main className="flex-1 overflow-y-auto scroll-daylight px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-3xl mx-auto space-y-5">
            {/* Compact mobile greeting strip with live expressive avatar */}
            <div className="md:hidden flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
              <AyushAvatar mood={avatarMood} size="md" />
              <div className="min-w-0">
                <p className="font-display font-bold text-sm text-slate-900">
                  Welcome back, {prefs.userName || "Ayush"}!
                </p>
                <p className="text-xs text-slate-500">{MOOD_LABELS[avatarMood]}</p>
              </div>
            </div>

            {activeSession.messages.map((msg) => {
              const isUser = msg.role === "user";
              const isMsgSpeaking = speakingMessageId === msg.id && isSpeaking;
              const addedSet = new Set(msg.addedSuggestionKeys || []);

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 anim-fade-up ${
                    isUser ? "justify-end" : "justify-start"
                  }`}
                >
                  {!isUser && (
                    <AyushAvatar
                      mood={
                        isMsgSpeaking
                          ? "speaking"
                          : msg.mood === "celebrating"
                            ? "celebrating"
                            : "smiling"
                      }
                      size="sm"
                      className="mt-1"
                    />
                  )}

                  <div
                    className={`flex flex-col max-w-[88%] sm:max-w-[80%] ${
                      isUser ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`rounded-2xl px-4 py-3.5 ${
                        isUser
                          ? "bg-[#1E293B] text-white rounded-br-md shadow-sm"
                          : msg.isError
                            ? "bg-red-50 text-red-900 border border-red-200 rounded-bl-md"
                            : "bg-[#F8FAFC] text-slate-800 border border-slate-200/90 rounded-bl-md shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
                      }`}
                    >
                      <MessageContent text={msg.text} isUser={isUser} />

                      {/* Auto-added tasks confirmation inside message card */}
                      {!isUser && msg.autoAddedTasks && msg.autoAddedTasks.length > 0 && (
                        <div className="mt-3.5 pt-3 border-t border-slate-200/80 space-y-1.5">
                          <p className="text-[11px] font-semibold text-amber-700 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                            Synced automatically to your Daily Mission Checklist
                          </p>
                          <ul className="space-y-1">
                            {msg.autoAddedTasks.map((t, idx) => (
                              <li
                                key={`${t.title}-${idx}`}
                                className="flex items-center gap-2 text-xs text-slate-700"
                              >
                                <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                <span className="font-medium">{t.title}</span>
                                <span className="text-slate-400">· {t.category}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* One-click "+ Add to Checklist" suggestions */}
                    {!isUser && msg.suggestedTasks && msg.suggestedTasks.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {msg.suggestedTasks.map((task, idx) => {
                          const key = makeTaskKey(task);
                          const alreadyAdded = addedSet.has(key);
                          return (
                            <button
                              key={`${key}-${idx}`}
                              type="button"
                              disabled={alreadyAdded}
                              onClick={() => handleAddSuggestion(msg.id, task)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer disabled:cursor-default ${
                                alreadyAdded
                                  ? "bg-amber-50 border-amber-200 text-amber-800"
                                  : "bg-white border-slate-200/90 text-slate-700 hover:border-blue-400 hover:text-blue-700 hover:bg-blue-50/60 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                              }`}
                            >
                              {alreadyAdded ? (
                                <Check className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              ) : (
                                <Plus className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              )}
                              <span>{alreadyAdded ? `Added: ${task.title}` : `Add to Checklist: ${task.title}`}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Quiet message footer: timestamp + Read Aloud */}
                    <div className="mt-1.5 px-1 flex items-center gap-2.5 text-[11px] text-slate-400">
                      <span className="tabular-nums">
                        {new Date(msg.timestamp).toLocaleTimeString(undefined, {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                      {!isUser && !msg.isError && (
                        <>
                          <span aria-hidden="true">·</span>
                          {isMsgSpeaking ? (
                            <button
                              type="button"
                              onClick={stopSpeaking}
                              className="inline-flex items-center gap-1 text-amber-600 hover:text-amber-700 font-medium cursor-pointer"
                            >
                              <Square className="w-2.5 h-2.5 fill-current" />
                              Stop
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => speakText(msg.text, msg.id)}
                              className="inline-flex items-center gap-1 text-slate-500 hover:text-blue-600 font-medium transition-colors cursor-pointer"
                            >
                              <Volume2 className="w-3 h-3" />
                              Listen
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Thinking Indicator */}
            {isSending && (
              <div className="flex items-start gap-3 anim-fade-up">
                <AyushAvatar mood="thinking" size="sm" className="mt-1" />
                <div className="rounded-2xl rounded-bl-md bg-[#F8FAFC] border border-slate-200/90 px-4 py-3.5 flex items-center gap-2.5 text-sm text-slate-600">
                  <span className="inline-flex gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce" />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce"
                      style={{ animationDelay: "0.14s" }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce"
                      style={{ animationDelay: "0.28s" }}
                    />
                  </span>
                  <span>Cooking up a sharp answer for you, {prefs.userName || "Ayush"}…</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </main>

        {/* Bottom Composer Dock */}
        <footer className="px-4 sm:px-6 lg:px-8 pt-3 pb-4 bg-white border-t border-slate-200/90 shrink-0">
          <div className="max-w-3xl mx-auto space-y-2.5">
            {/* Quick-action buttons above chat box */}
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  disabled={isSending}
                  onClick={() => handleSendMessage(action.prompt)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#F8FAFC] hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-xs font-medium text-slate-700 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {action.label}
                </button>
              ))}
            </div>

            {/* Active Voice Listening Strip */}
            {isListening && (
              <div className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800 anim-fade-up">
                <div className="flex items-center gap-2 min-w-0">
                  <Mic className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate font-medium">
                    {interimTranscript
                      ? `"${interimTranscript}"`
                      : "Listening... speak your command or task, Ayush"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={toggleListening}
                  className="font-semibold text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
                >
                  Done
                </button>
              </div>
            )}

            {/* Message Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(input);
              }}
              className="flex items-end gap-2 bg-[#F8FAFC] border border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 rounded-2xl p-2 transition-all"
            >
              <button
                type="button"
                onClick={toggleListening}
                aria-label={isListening ? "Stop listening" : "Start voice command"}
                title={isListening ? "Stop listening" : "Speak hands-free"}
                className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all shrink-0 cursor-pointer ${
                  isListening
                    ? "bg-amber-500 hover:bg-amber-600 text-white shadow-[0_0_16px_rgba(245,158,11,0.45)]"
                    : "bg-white hover:bg-blue-50 text-slate-600 hover:text-blue-600 border border-slate-200/80"
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={handleTextareaChange}
                onKeyDown={handleComposerKeyDown}
                placeholder={`Ask AyushAI anything, or say "Add workout to my checklist"...`}
                className="flex-1 min-w-0 max-h-[132px] py-2 px-1.5 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 resize-none focus:outline-none leading-relaxed"
              />

              <button
                type="submit"
                disabled={!input.trim() || isSending}
                aria-label="Send message"
                className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white shadow-[0_3px_12px_rgba(59,130,246,0.28)] disabled:shadow-none transition-all shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
              <span>Press Enter to send · Shift+Enter for newline</span>
              <span className="hidden sm:inline">Developed by Ayush</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Right Interactive Checklist Panel */}
      <ChecklistPanel
        items={checklist}
        onAdd={(title, category, priority) => addChecklistItem(title, category, priority, "user")}
        onToggle={toggleChecklistItem}
        onEdit={editChecklistItem}
        onDelete={deleteChecklistItem}
        onClearCompleted={clearCompletedTasks}
        mobileOpen={mobileChecklistOpen}
        onCloseMobile={() => setMobileChecklistOpen(false)}
      />

      {/* Settings & Memory Modal */}
      {settingsOpen && (
        <SettingsModal
          open={settingsOpen}
          prefs={prefs}
          voices={availableVoices}
          onClose={() => setSettingsOpen(false)}
          onSavePrefs={(next) => {
            setPrefs(next);
            pushToast("Preferences saved", "green");
          }}
          onNewSession={handleNewSession}
          onClearAllMemory={handleClearAllMemory}
          onTestVoice={(voiceName, rate) =>
            speakText(
              `Hey ${prefs.userName || "Ayush"}! Your AyushAI voice is dialed in and ready to roll.`,
              null,
              voiceName,
              rate
            )
          }
        />
      )}

      {/* Subtle Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-2 rounded-xl text-xs font-medium shadow-lg border anim-fade-up ${
                t.tone === "amber"
                  ? "bg-slate-900 text-amber-200 border-amber-500/40"
                  : t.tone === "green"
                    ? "bg-slate-900 text-emerald-200 border-emerald-500/40"
                    : t.tone === "red"
                      ? "bg-red-950 text-red-100 border-red-500/40"
                      : "bg-slate-900 text-blue-100 border-blue-500/40"
              }`}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
