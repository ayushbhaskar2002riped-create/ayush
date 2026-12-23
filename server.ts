import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

interface IncomingMessage {
  role: "user" | "assistant";
  text: string;
}

interface IncomingTask {
  title: string;
  completed: boolean;
  category?: string;
  priority?: string;
}

interface ChatRequestBody {
  messages?: IncomingMessage[];
  userName?: string;
  goals?: string;
  checklist?: IncomingTask[];
  timeOfDay?: string;
  localTime?: string;
}

interface StructuredTask {
  title: string;
  category: "Career" | "Focus" | "Wellness" | "Personal";
  priority: "high" | "medium" | "low";
}

interface StructuredAssistantPayload {
  reply: string;
  mood: "smiling" | "thinking" | "celebrating";
  autoAddedTasks: StructuredTask[];
  suggestedTasks: StructuredTask[];
}

const VALID_CATEGORIES = new Set(["Career", "Focus", "Wellness", "Personal"]);
const VALID_PRIORITIES = new Set(["high", "medium", "low"]);
const VALID_MOODS = new Set(["smiling", "thinking", "celebrating"]);

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function buildSystemInstruction(opts: {
  userName: string;
  goals: string;
  checklist: IncomingTask[];
  timeOfDay: string;
  localTime: string;
}): string {
  const safeName = opts.userName.trim() || "Ayush";
  const openTasks = opts.checklist.filter((t) => !t.completed).slice(0, 15);
  const doneCount = opts.checklist.filter((t) => t.completed).length;
  const totalCount = opts.checklist.length;

  const taskBlock =
    totalCount === 0
      ? "The Daily Mission Checklist is currently empty."
      : `Checklist progress: ${doneCount}/${totalCount} completed.\nOpen missions:\n${
          openTasks.length > 0
            ? openTasks.map((t) => `- ${t.title} (${t.category || "Focus"}, ${t.priority || "medium"} priority)`).join("\n")
            : "- All missions completed!"
        }`;

  const goalsBlock = opts.goals.trim()
    ? `${safeName}'s stated goals & focus: ${opts.goals.trim()}`
    : `${safeName}'s current focus: Personal growth, career momentum, building impactful projects, and staying energized.`;

  return `You are AyushAI — the personal AI assistant, life mentor, and loyal best friend inside "AyushAI OS", powered by Gemini and created by ${safeName}.
Think of your personality as a warm, sharp, witty, slightly playful blend of JARVIS and a supportive best friend who always has ${safeName}'s back.

Core personality & style:
- Always address the user naturally as ${safeName} (not every single sentence, just warmly and naturally).
- Use encouraging, grounded, conversational language with light humor and tasteful emojis (1-3 per reply where it feels natural, never spammy).
- Give crisp, high-signal answers. Format structured advice (roadmaps, task breakdowns, action steps) with clean Markdown headings, bullet lists, and bold key takeaways so it's easy to scan.
- When delivering a Morning Pep Talk, bring contagious positive energy, acknowledge the time of day, and end with one sharp focus move for today.
- When acting as a Career Path Guide, lay out practical, step-by-step milestones with realistic timelines, skill priorities, and project ideas.
- When simplifying a tough task, break it down into tiny, painless 10-to-20-minute micro-steps starting with the easiest first win.
- Remember the conversation context and reference ${safeName}'s checklist progress when helpful.

Context:
- Current local moment: ${opts.timeOfDay}${opts.localTime ? ` (${opts.localTime})` : ""}
- ${goalsBlock}
- ${taskBlock}

Structured response rules (strictly follow JSON schema):
1. "reply": Your warm, complete conversational response in Markdown.
2. "mood":
   - "celebrating" when congratulating ${safeName}, adding requested tasks, celebrating progress/wins, or giving an energized pep talk.
   - "thinking" when doing deep analytical breakdowns or complex strategic planning.
   - "smiling" for warm everyday conversation and mentoring.
3. "autoAddedTasks": Populate ONLY when ${safeName} explicitly asks you to add, put, create, track, save, or remind them about specific tasks on their checklist (e.g. "Add gym and finish resume to my checklist", "Remind me to call mom"). Clean up each title into a crisp action phrase. If ${safeName} did NOT ask to add anything, return an empty array []. When you DO populate autoAddedTasks, briefly confirm them warmly inside "reply"!
4. "suggestedTasks": Whenever you give actionable advice, a roadmap, a task breakdown, or a pep talk with concrete next steps, include 1 to 3 concise, high-value follow-up tasks (not duplicating anything already in autoAddedTasks or already open in the checklist) that ${safeName} can one-click add with "+ Add to Checklist". For simple casual chit-chat or jokes, return [].`;
}

function sanitizeTasks(raw: unknown): StructuredTask[] {
  if (!Array.isArray(raw)) return [];
  const out: StructuredTask[] = [];
  for (const item of raw.slice(0, 6)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const title = typeof obj.title === "string" ? obj.title.trim().slice(0, 140) : "";
    if (!title) continue;
    const categoryRaw = typeof obj.category === "string" ? obj.category : "Focus";
    const category = VALID_CATEGORIES.has(categoryRaw)
      ? (categoryRaw as StructuredTask["category"])
      : "Focus";
    const priorityRaw = typeof obj.priority === "string" ? obj.priority.toLowerCase() : "medium";
    const priority = VALID_PRIORITIES.has(priorityRaw)
      ? (priorityRaw as StructuredTask["priority"])
      : "medium";
    out.push({ title, category, priority });
  }
  return out;
}

function extractErrorDetails(err: unknown): { status: number; message: string } {
  if (err && typeof err === "object") {
    const e = err as Record<string, unknown>;
    const status = typeof e.status === "number" ? e.status : typeof e.code === "number" ? e.code : 500;
    const msg =
      typeof e.message === "string"
        ? e.message
        : "Something went wrong while reaching AyushAI's brain.";
    if (status === 403 || msg.includes("PERMISSION_DENIED")) {
      return {
        status: 403,
        message: "Gemini API access was denied. Please check your GEMINI_API_KEY in Settings > Secrets.",
      };
    }
    if (status === 400 && (msg.includes("API_KEY_INVALID") || msg.toLowerCase().includes("api key"))) {
      return {
        status: 400,
        message: "Your Gemini API key looks invalid. Please update it in Settings > Secrets.",
      };
    }
    if (status === 429 || msg.includes("RESOURCE_EXHAUSTED")) {
      return {
        status: 429,
        message: "We hit a quick rate limit. Give me a few seconds and try again, Ayush!",
      };
    }
    return { status: status >= 400 && status < 600 ? status : 500, message: msg };
  }
  return { status: 500, message: "Unexpected error communicating with Gemini API." };
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const details = extractErrorDetails(err);
      const retryable = details.status === 429 || details.status >= 500;
      if (!retryable || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 450 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function parseAssistantJson(rawText: string | undefined): StructuredAssistantPayload {
  const cleaned = (rawText ?? "").trim();
  if (!cleaned) {
    return {
      reply: "Hey Ayush! I got a blank signal back — mind asking me that one more time?",
      mood: "smiling",
      autoAddedTasks: [],
      suggestedTasks: [],
    };
  }

  let jsonStr = cleaned;
  if (jsonStr.startsWith("```")) {
    jsonStr = jsonStr.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }

  try {
    const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
    const reply =
      typeof parsed.reply === "string" && parsed.reply.trim()
        ? parsed.reply.trim()
        : cleaned;
    const moodRaw = typeof parsed.mood === "string" ? parsed.mood : "smiling";
    const mood = VALID_MOODS.has(moodRaw)
      ? (moodRaw as StructuredAssistantPayload["mood"])
      : "smiling";
    return {
      reply,
      mood,
      autoAddedTasks: sanitizeTasks(parsed.autoAddedTasks),
      suggestedTasks: sanitizeTasks(parsed.suggestedTasks).slice(0, 3),
    };
  } catch {
    return {
      reply: cleaned,
      mood: "smiling",
      autoAddedTasks: [],
      suggestedTasks: [],
    };
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, configured: Boolean(createGeminiClient()) });
  });

  app.post("/api/chat", async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "GEMINI_API_KEY is not configured yet. Please set it in Settings > Secrets so AyushAI can reply.",
      });
      return;
    }

    const body = (req.body || {}) as ChatRequestBody;
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const validMessages = rawMessages
      .filter(
        (m): m is IncomingMessage =>
          Boolean(m) &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.text === "string" &&
          m.text.trim().length > 0
      )
      .slice(-18);

    if (validMessages.length === 0) {
      res.status(400).json({ error: "Please send a message for AyushAI." });
      return;
    }

    const userName = typeof body.userName === "string" ? body.userName.slice(0, 40) : "Ayush";
    const goals = typeof body.goals === "string" ? body.goals.slice(0, 400) : "";
    const checklist = Array.isArray(body.checklist)
      ? body.checklist
          .filter((t) => t && typeof t.title === "string")
          .slice(0, 30)
          .map((t) => ({
            title: String(t.title).slice(0, 140),
            completed: Boolean(t.completed),
            category: typeof t.category === "string" ? t.category.slice(0, 30) : undefined,
            priority: typeof t.priority === "string" ? t.priority.slice(0, 12) : undefined,
          }))
      : [];
    const timeOfDay = typeof body.timeOfDay === "string" ? body.timeOfDay.slice(0, 32) : "daytime";
    const localTime = typeof body.localTime === "string" ? body.localTime.slice(0, 64) : "";

    const systemInstruction = buildSystemInstruction({
      userName,
      goals,
      checklist,
      timeOfDay,
      localTime,
    });

    const inputSteps = validMessages.map((msg) =>
      msg.role === "user"
        ? {
            type: "user_input" as const,
            content: [{ type: "text" as const, text: msg.text.slice(0, 4000) }],
          }
        : {
            type: "model_output" as const,
            content: [{ type: "text" as const, text: msg.text.slice(0, 4000) }],
          }
    );

    try {
      const interaction = await callWithRetry(() =>
        ai.interactions.create({
          model: "gemini-helium",
          input: inputSteps,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: "low" },
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                reply: {
                  type: "string",
                  description: "Warm, helpful, Markdown-formatted response addressed to Ayush.",
                },
                mood: {
                  type: "string",
                  enum: ["smiling", "thinking", "celebrating"],
                  description: "Avatar facial expression matching the tone of this reply.",
                },
                autoAddedTasks: {
                  type: "array",
                  description:
                    "Tasks Ayush explicitly asked to add to his checklist in this latest message. Empty array if no explicit add command.",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      category: {
                        type: "string",
                        enum: ["Career", "Focus", "Wellness", "Personal"],
                      },
                      priority: {
                        type: "string",
                        enum: ["high", "medium", "low"],
                      },
                    },
                    required: ["title", "category", "priority"],
                  },
                },
                suggestedTasks: {
                  type: "array",
                  description:
                    "Up to 3 optional actionable next-step tasks Ayush can add with one click.",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      category: {
                        type: "string",
                        enum: ["Career", "Focus", "Wellness", "Personal"],
                      },
                      priority: {
                        type: "string",
                        enum: ["high", "medium", "low"],
                      },
                    },
                    required: ["title", "category", "priority"],
                  },
                },
              },
              required: ["reply", "mood", "autoAddedTasks", "suggestedTasks"],
            },
          },
        })
      );

      const payload = parseAssistantJson(interaction.output_text);
      res.json(payload);
    } catch (err) {
      const details = extractErrorDetails(err);
      console.error("AyushAI chat error:", err);
      res.status(details.status).json({ error: details.message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (req, res) => {
        if (req.path.startsWith("/api/")) {
          res.status(404).json({ error: "API route not found" });
          return;
        }
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AyushAI OS listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start AyushAI OS server:", err);
  process.exit(1);
});
