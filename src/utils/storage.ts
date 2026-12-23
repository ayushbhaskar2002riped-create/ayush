import type { AuthState, ChatMessage, ChatSession, ChecklistItem, UserPreferences } from "../types";

const KEYS = {
  auth: "ayushai_os_auth_v1",
  prefs: "ayushai_os_prefs_v1",
  sessions: "ayushai_os_sessions_v1",
  activeSessionId: "ayushai_os_active_session_v1",
  checklist: "ayushai_os_checklist_v1",
};

export const DEFAULT_PREFS: UserPreferences = {
  userName: "Ayush",
  goals: "Build awesome software projects, grow my career step by step, and stay consistent every day.",
  pin: "",
  voiceEnabled: true,
  voiceName: "",
  speechRate: 1.02,
  autoSendVoice: true,
};

export const STARTER_CHECKLIST: ChecklistItem[] = [
  {
    id: "starter-1",
    title: "Define top 3 focus priorities for today",
    completed: false,
    category: "Focus",
    priority: "high",
    createdAt: new Date().toISOString(),
    source: "user",
  },
  {
    id: "starter-2",
    title: "Spend 30 mins leveling up one career skill",
    completed: false,
    category: "Career",
    priority: "medium",
    createdAt: new Date().toISOString(),
    source: "user",
  },
  {
    id: "starter-3",
    title: "Hydrate & take a 10-min screen-free walk",
    completed: false,
    category: "Wellness",
    priority: "low",
    createdAt: new Date().toISOString(),
    source: "user",
  },
];

export function createGreetingMessage(userName = "Ayush"): ChatMessage {
  return {
    id: `msg-welcome-${Date.now()}`,
    role: "assistant",
    text: `Welcome back, **${userName}**! Ready to crush today? ✨\n\nI'm your personal **AyushAI** wingman — think JARVIS energy, zero stiffness, and 100% in your corner. Whether you want a quick pep talk, a clear career roadmap, help untangling a tough task, or just want me to manage your checklist (try saying *"Add finish my project plan to my checklist"*), I've got you.\n\nWhat's our first move?`,
    timestamp: new Date().toISOString(),
    mood: "smiling",
    suggestedTasks: [],
    autoAddedTasks: [],
    addedSuggestionKeys: [],
  };
}

export function createNewSession(userName = "Ayush"): ChatSession {
  const now = new Date().toISOString();
  return {
    id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: "Today's Mission",
    createdAt: now,
    updatedAt: now,
    messages: [createGreetingMessage(userName)],
  };
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors gracefully
  }
}

export function loadAuth(): AuthState {
  return safeRead<AuthState>(KEYS.auth, {
    isAuthenticated: false,
    lastLoginAt: null,
  });
}

export function saveAuth(auth: AuthState): void {
  safeWrite(KEYS.auth, auth);
}

export function loadPrefs(): UserPreferences {
  const saved = safeRead<Partial<UserPreferences>>(KEYS.prefs, {});
  return { ...DEFAULT_PREFS, ...saved };
}

export function savePrefs(prefs: UserPreferences): void {
  safeWrite(KEYS.prefs, prefs);
}

export function loadChecklist(): ChecklistItem[] {
  try {
    const raw = window.localStorage.getItem(KEYS.checklist);
    if (raw === null) {
      return STARTER_CHECKLIST;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : STARTER_CHECKLIST;
  } catch {
    return STARTER_CHECKLIST;
  }
}

export function saveChecklist(items: ChecklistItem[]): void {
  safeWrite(KEYS.checklist, items);
}

export function loadSessions(userName = "Ayush"): ChatSession[] {
  const saved = safeRead<ChatSession[]>(KEYS.sessions, []);
  if (Array.isArray(saved) && saved.length > 0) {
    return saved;
  }
  return [createNewSession(userName)];
}

export function saveSessions(sessions: ChatSession[]): void {
  safeWrite(KEYS.sessions, sessions);
}

export function loadActiveSessionId(): string | null {
  try {
    return window.localStorage.getItem(KEYS.activeSessionId);
  } catch {
    return null;
  }
}

export function saveActiveSessionId(id: string): void {
  try {
    window.localStorage.setItem(KEYS.activeSessionId, id);
  } catch {
    // ignore
  }
}

export function clearChatMemory(): void {
  try {
    window.localStorage.removeItem(KEYS.sessions);
    window.localStorage.removeItem(KEYS.activeSessionId);
  } catch {
    // ignore
  }
}

export function getTimeOfDay(): { label: string; localTime: string } {
  const now = new Date();
  const hour = now.getHours();
  let label = "daytime";
  if (hour < 5) label = "late night";
  else if (hour < 12) label = "morning";
  else if (hour < 17) label = "afternoon";
  else if (hour < 21) label = "evening";
  else label = "night";

  const localTime = now.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  return { label, localTime };
}
