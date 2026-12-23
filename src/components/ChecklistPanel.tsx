import React, { useState } from "react";
import {
  Check,
  CheckCircle2,
  ListTodo,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { ChecklistItem, TaskCategory, TaskPriority } from "../types";

interface ChecklistPanelProps {
  items: ChecklistItem[];
  onAdd: (title: string, category: TaskCategory, priority: TaskPriority) => void;
  onToggle: (id: string) => void;
  onEdit: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onClearCompleted: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const CATEGORIES: TaskCategory[] = ["Focus", "Career", "Wellness", "Personal"];
const PRIORITIES: TaskPriority[] = ["high", "medium", "low"];

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

const PRIORITY_TEXT_CLASS: Record<TaskPriority, string> = {
  high: "text-amber-700",
  medium: "text-blue-700",
  low: "text-slate-500",
};

export function ChecklistPanel({
  items,
  onAdd,
  onToggle,
  onEdit,
  onDelete,
  onClearCompleted,
  mobileOpen,
  onCloseMobile,
}: ChecklistPanelProps) {
  const [newTitle, setNewTitle] = useState("");
  const [category, setCategory] = useState<TaskCategory>("Focus");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [filter, setFilter] = useState<"all" | "active" | "done">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");

  const totalCount = items.length;
  const doneCount = items.filter((t) => t.completed).length;
  const progressPct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);
  const allDone = totalCount > 0 && doneCount === totalCount;

  const filteredItems = items.filter((item) => {
    if (filter === "active") return !item.completed;
    if (filter === "done") return item.completed;
    return true;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTitle.trim();
    if (!cleaned) return;
    onAdd(cleaned, category, priority);
    setNewTitle("");
  };

  const startEdit = (item: ChecklistItem) => {
    setEditingId(item.id);
    setEditingValue(item.title);
  };

  const saveEdit = () => {
    if (editingId && editingValue.trim()) {
      onEdit(editingId, editingValue.trim());
    }
    setEditingId(null);
    setEditingValue("");
  };

  const panelBody = (
    <div className="flex flex-col h-full bg-[#F8FAFC] border-l border-slate-200/90 text-slate-900">
      {/* Header */}
      <div className="px-5 pt-5 pb-4 bg-white border-b border-slate-200/80">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ListTodo className="w-4 h-4 text-blue-600 shrink-0" />
              <h2 className="font-display font-bold text-[15px] text-slate-900 truncate">
                Ayush&apos;s Daily Mission Checklist
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {doneCount} of {totalCount} completed · {progressPct}%
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close checklist"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Progress Bar */}
        <div className="mt-3.5 h-2 w-full rounded-full bg-slate-200/80 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ease-out ${
              allDone
                ? "bg-gradient-to-r from-amber-400 via-amber-500 to-blue-500"
                : "bg-gradient-to-r from-blue-500 to-blue-600"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {allDone && (
          <div className="mt-3 flex items-center gap-2 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200/80 rounded-xl px-3 py-2 anim-fade-up">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>100% cleared, Ayush! Take a victory bow.</span>
          </div>
        )}
      </div>

      {/* Quick Add Task Form */}
      <form onSubmit={handleSubmit} className="px-4 py-3.5 bg-white/70 border-b border-slate-200/70 space-y-2.5">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add a mission for today..."
            className="flex-1 min-w-0 px-3 py-2 text-sm rounded-xl bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-all"
          />
          <button
            type="submit"
            disabled={!newTitle.trim()}
            aria-label="Add task"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Task category"
            value={category}
            onChange={(e) => setCategory(e.target.value as TaskCategory)}
            className="flex-1 min-w-0 text-xs font-medium text-slate-600 bg-slate-100/90 hover:bg-slate-100 rounded-lg px-2.5 py-1.5 border border-transparent focus:border-blue-400 focus:outline-none cursor-pointer"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Task priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className="flex-1 min-w-0 text-xs font-medium text-slate-600 bg-slate-100/90 hover:bg-slate-100 rounded-lg px-2.5 py-1.5 border border-transparent focus:border-blue-400 focus:outline-none cursor-pointer"
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]} priority
              </option>
            ))}
          </select>
        </div>
      </form>

      {/* Filter Tabs */}
      <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg">
          {(["all", "active", "done"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors capitalize cursor-pointer whitespace-nowrap ${
                filter === tab
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {doneCount > 0 && (
          <button
            type="button"
            onClick={onClearCompleted}
            className="text-[11px] font-medium text-slate-500 hover:text-red-600 transition-colors cursor-pointer whitespace-nowrap"
          >
            Clear done
          </button>
        )}
      </div>

      {/* Task List */}
      <div className="flex-1 overflow-y-auto scroll-daylight px-4 pb-4 space-y-2">
        {filteredItems.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
            <p className="text-sm font-medium text-slate-600">
              {filter === "done"
                ? "Nothing checked off yet"
                : filter === "active"
                  ? "Every active mission is done!"
                  : "Your checklist is clear"}
            </p>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Add a task above, or tell AyushAI in chat: &ldquo;Add gym to my checklist.&rdquo;
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                className={`group rounded-xl border px-3 py-2.5 transition-all ${
                  item.completed
                    ? "bg-slate-50/90 border-slate-200/70"
                    : "bg-white border-slate-200/90 hover:border-blue-300/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggle(item.id)}
                    aria-label={item.completed ? "Mark incomplete" : "Mark complete"}
                    className={`mt-0.5 flex items-center justify-center w-5 h-5 rounded-full border transition-all shrink-0 cursor-pointer ${
                      item.completed
                        ? "bg-blue-600 border-blue-600 text-white"
                        : "border-slate-300 hover:border-blue-500 bg-white"
                    }`}
                  >
                    {item.completed && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>

                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          autoFocus
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveEdit();
                            if (e.key === "Escape") {
                              setEditingId(null);
                              setEditingValue("");
                            }
                          }}
                          className="flex-1 min-w-0 text-sm px-2 py-1 rounded-md border border-blue-400 bg-white text-slate-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-700 px-1.5 py-1 cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <>
                        <p
                          onDoubleClick={() => startEdit(item)}
                          className={`text-[13.5px] leading-snug break-words cursor-text ${
                            item.completed ? "line-through text-slate-400" : "text-slate-800 font-medium"
                          }`}
                        >
                          {item.title}
                        </p>
                        <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 mt-1 text-[11px] text-slate-400">
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className={PRIORITY_TEXT_CLASS[item.priority]}>
                            {PRIORITY_LABEL[item.priority]}
                          </span>
                          {(item.source === "ai-auto" || item.source === "ai-suggested") && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-blue-600">AyushAI</span>
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        aria-label="Edit task"
                        className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label="Delete task"
                        className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Subtle footer tip */}
      <div className="px-4 py-3 border-t border-slate-200/80 bg-white text-[11px] text-slate-500 leading-snug">
        Tip: Say <span className="font-medium text-slate-700">&ldquo;Add [task] to my checklist&rdquo;</span> in chat and I&apos;ll sync it here automatically.
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop right sidebar */}
      <aside className="hidden lg:block w-[332px] xl:w-[360px] shrink-0 h-full">
        {panelBody}
      </aside>

      {/* Mobile collapsible drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close checklist drawer backdrop"
            onClick={onCloseMobile}
            className="flex-1 bg-slate-950/45 backdrop-blur-[1px] cursor-pointer"
          />
          <div className="w-[88vw] max-w-[360px] h-full shadow-2xl">{panelBody}</div>
        </div>
      )}
    </>
  );
}
