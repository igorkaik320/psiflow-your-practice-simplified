import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { AgendamentoFormDialog } from "@/components/psiflow/AgendamentoFormDialog";
import { fmtMoney, fmtTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/agenda")({ component: Page });

function startOfWeek(d: Date) {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  const day = x.getDay(); // 0 = sun
  x.setDate(x.getDate() - day);
  return x;
}

function Page() {
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));
  const [items, setItems] = useState<any[]>([]);
  const [pacientes, setPacientes] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [slotDate, setSlotDate] = useState<Date | undefined>();
  const [editing, setEditing] = useState<any>(null);

  const weekEnd = useMemo(() => { const d = new Date(anchor); d.setDate(d.getDate() + 7); return d; }, [anchor]);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(anchor); d.setDate(d.getDate() + i); return d; }), [anchor]);

  const load = async () => {
    const [{ data: a }, { data: p }] = await Promise.all([
      supabase.from("agendamentos").select("*")
        .gte("data_inicio", anchor.toISOString())
        .lt("data_inicio", weekEnd.toISOString())
        .order("data_inicio"),
      supabase.from("pacientes").select("id, nome").order("nome"),
    ]);
    setItems(a ?? []); setPacientes(p ?? []);
  };
  useEffect(() => { load(); }, [anchor]);

  const dayLabel = (d: Date) => d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
  const itemsByDay = (d: Date) => items.filter((i) => {
    const x = new Date(i.data_inicio); return x.toDateString() === d.toDateString();
  });

  const statusColor: Record<string, string> = {
    agendado: "bg-primary/10 text-primary border-primary/30",
    confirmado: "bg-success/10 text-success border-success/30",
    realizado: "bg-secondary/30 text-secondary-foreground border-secondary",
    cancelado: "bg-muted text-muted-foreground line-through",
    faltou: "bg-warning/10 text-warning border-warning/30",
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Agenda</h1>
        <Button onClick={() => { setEditing(null); setSlotDate(new Date()); setOpen(true); }} className="bg-gradient-primary text-primary-foreground">
          <Plus className="h-4 w-4 mr-1" />Novo agendamento
        </Button>
      </div>

      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="sm" onClick={() => { const d = new Date(anchor); d.setDate(d.getDate() - 7); setAnchor(d); }}><ChevronLeft className="h-4 w-4" /></Button>
        <div className="text-sm font-medium">
          {anchor.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} —{" "}
          {new Date(weekEnd.getTime() - 86400000).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setAnchor(startOfWeek(new Date()))}>Hoje</Button>
          <Button variant="outline" size="sm" onClick={() => { const d = new Date(anchor); d.setDate(d.getDate() + 7); setAnchor(d); }}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="grid md:grid-cols-7 gap-2">
        {days.map((d) => {
          const today = d.toDateString() === new Date().toDateString();
          return (
            <Card key={d.toISOString()} className={`min-h-[180px] p-2 shadow-soft cursor-pointer ${today ? "ring-2 ring-primary" : ""}`}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest("[data-event]")) return;
                const slot = new Date(d); slot.setHours(9, 0, 0, 0);
                setEditing(null); setSlotDate(slot); setOpen(true);
              }}>
              <div className={`text-xs font-medium uppercase mb-2 ${today ? "text-primary" : "text-muted-foreground"}`}>{dayLabel(d)}</div>
              <div className="space-y-1">
                {itemsByDay(d).map((i) => {
                  const pac = pacientes.find((p) => p.id === i.paciente_id);
                  return (
                    <div key={i.id} data-event
                      onClick={() => { setEditing(i); setOpen(true); }}
                      className={`text-xs p-1.5 rounded border cursor-pointer hover:opacity-80 ${statusColor[i.status] ?? "bg-muted"}`}>
                      <div className="font-medium">{fmtTime(i.data_inicio)}</div>
                      <div className="truncate">{pac?.nome ?? "—"}</div>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-4">
        <h3 className="font-medium mb-2 text-sm">Resumo da semana</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <Stat label="Total de sessões" value={items.length} />
          <Stat label="Confirmadas" value={items.filter((i) => i.status === "confirmado").length} />
          <Stat label="Realizadas" value={items.filter((i) => i.status === "realizado").length} />
          <Stat label="Valor previsto" value={fmtMoney(items.reduce((s, i) => s + Number(i.valor || 0), 0))} />
        </div>
      </Card>

      <AgendamentoFormDialog open={open} onOpenChange={setOpen} onSaved={load} initialDate={slotDate} agendamento={editing} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: any }) {
  return <div><div className="text-xs text-muted-foreground">{label}</div><div className="font-semibold text-base">{value}</div></div>;
}

function Badge_({ children, className }: any) { return <span className={`inline-flex px-2 py-0.5 rounded text-xs ${className}`}>{children}</span>; }
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _ = Badge;