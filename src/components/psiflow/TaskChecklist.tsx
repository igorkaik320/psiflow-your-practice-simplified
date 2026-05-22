import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

export type TaskItem = { id: string; text: string; done: boolean };

export function parseTasks(raw: any): TaskItem[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    const s = raw.trim();
    if (!s) return [];
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
    // texto legado: cada linha vira uma tarefa
    return s.split("\n").filter(Boolean).map((t, i) => ({
      id: `legacy-${i}-${Date.now()}`, text: t, done: false,
    }));
  }
  return [];
}

export function serializeTasks(tasks: TaskItem[]): string {
  return tasks.length ? JSON.stringify(tasks) : "";
}

export function TaskChecklist({ value, onChange, readOnly = false }: {
  value: TaskItem[]; onChange: (v: TaskItem[]) => void; readOnly?: boolean;
}) {
  const [draft, setDraft] = useState("");

  const add = () => {
    const t = draft.trim();
    if (!t) return;
    onChange([...value, { id: crypto.randomUUID(), text: t, done: false }]);
    setDraft("");
  };
  const toggle = (id: string) => onChange(value.map((t) => t.id === id ? { ...t, done: !t.done } : t));
  const remove = (id: string) => onChange(value.filter((t) => t.id !== id));

  return (
    <div className="space-y-2">
      {value.length === 0 && !readOnly && (
        <p className="text-xs text-muted-foreground italic">Nenhuma tarefa adicionada.</p>
      )}
      <ul className="space-y-1.5">
        {value.map((t) => (
          <li key={t.id} className="flex items-start gap-2 rounded-md border bg-card p-2">
            <Checkbox checked={t.done} onCheckedChange={() => toggle(t.id)} className="mt-0.5" />
            <span className={`flex-1 text-sm ${t.done ? "line-through text-muted-foreground" : ""}`}>{t.text}</span>
            {!readOnly && (
              <button type="button" onClick={() => remove(t.id)}
                className="text-muted-foreground hover:text-destructive shrink-0">
                <X className="h-4 w-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {!readOnly && (
        <div className="flex gap-2">
          <Input value={draft} onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
            placeholder="Nova tarefa para o paciente..." />
          <Button type="button" size="sm" onClick={add} variant="secondary">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}