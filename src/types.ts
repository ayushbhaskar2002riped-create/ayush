export type AvatarMood = "smiling" | "listening" | "thinking" | "speaking" | "celebrating";

export type TaskCategory = "Career" | "Focus" | "Wellness" | "Personal";
export type TaskPriority = "high" | "medium" | "low";

export interface ChecklistItem {
  id: string;
  title: string;
  completed: boolean;
  category: TaskCategory;
  priority: TaskPriority;
  createdAt: string;
  source?: "user" | "ai-auto" | "ai-suggested";
}

export interface SuggestedTask {
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  mood?: "smiling" | "thinking" | "celebrating";
  suggestedTasks?: SuggestedTask[];
  autoAddedTasks?: SuggestedTask[];
  addedSuggestionKeys?: string[];
  isError?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface UserPreferences {
  userName: string;
  goals: string;
  pin: string; // optional quick PIN / passcode stored locally
  voiceEnabled: boolean; // auto-read AI responses aloud
  voiceName: string;
  speechRate: number;
  autoSendVoice: boolean;
}

export interface AuthState {
  isAuthenticated: boolean;
  lastLoginAt: string | null;
}

export interface ToastNotice {
  id: string;
  message: string;
  tone: "blue" | "amber" | "green" | "red";
}
