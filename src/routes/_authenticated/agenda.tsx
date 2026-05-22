import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { AgendamentoFormDialog } from "@/components/psiflow/AgendamentoFormDialog";
import { fmtMoney, fmtTime, fmtDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/agenda")({ component: Page });

function startOfWeek(d: Date) {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  const day = x.getDay(); // 0 = sun
  x.setDate(x.getDate() - day);
  return x;
}
function startOfMonth(d: Date) { const x = new Date(d.getFullYear(), d.getMonth(), 1); x.setHours(0, 0, 0, 0); return x; }
function startOfDay(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

type View = "dia" | "semana" | "mes";

function Page() {
  const [view, setView] = useState<View>("semana");
  const [anchor, setAnchor] = useState<Date>(() => startOfWeek(new Date()));
  const [items, setItems] = useState<any[]>([]);
  const [pacientes, setPacientes] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [slotDate, setSlotDate] = useState<Date | undefined>();
  const [editing, setEditing] = useState<any>(null);

  // intervalo de busca conforme a visualização
  const range = useMemo(() => {
    if (view === "dia") {
      const start = startOfDay(anchor);
      const end = new Date(start); end.setDate(end.getDate() + 1);
      return { start, end };
    }
    if (view === "semana") {
      const start = startOfWeek(anchor);
      const end = new Date(start); end.setDate(end.getDate() + 7);
      return { start, end };
    }
    // mês: começa no domingo antes do dia 1 e termina no sábado após o último dia
    const first = startOfMonth(anchor);
    const start = startOfWeek(first);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
    const end = new Date(startOfWeek(last)); end.setDate(end.getDate() + 7);
    return { start, end };
  }, [view, anchor]);

  const load = async () => {
    const [{ data: a }, { data: p }] = await Promise.all([
      supabase.from("agendamentos").select("*")
        .gte("data_inicio", range.start.toISOString())
        .lt("data_inicio", range.end.toISOString())
        .order("data_inicio"),
      supabase.from("pacientes").select("id, nome").order("nome"),
    ]);
    setItems(a ?? []); setPacientes(p ?? []);
  };
  useEffect(() => { load(); }, [view, anchor]);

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

  const goPrev = () => {
    const d = new Date(anchor);
    if (view === "dia") d.setDate(d.getDate() - 1);
    else if (view === "semana") d.setDate(d.getDate() - 7);
    else d.setMonth(d.getMonth() - 1);
    setAnchor(d);
  };
  const goNext = () => {
    const d = new Date(anchor);
    if (view === "dia") d.setDate(d.getDate() + 1);
    else if (view === "semana") d.setDate(d.getDate() + 7);
    else d.setMonth(d.getMonth() + 1);
    setAnchor(d);
  };
  const goToday = () => {
    setAnchor(view === "semana" ? startOfWeek(new Date()) : view === "mes" ? startOfMonth(new Date()) : startOfDay(new Date()));
  };
  const switchView = (v: View) => {
    setView(v);
    setAnchor(v === "semana" ? startOfWeek(anchor) : v === "mes" ? startOfMonth(anchor) : startOfDay(anchor));
  };

  const periodLabel = () => {
    if (view === "dia") return anchor.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
    if (view === "semana") {
      const end = new Date(range.end.getTime() - 86400000);
      return `${range.start.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} — ${end.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}`;
    }
    return anchor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Agenda</h1>
        <div className="flex items-center gap-2 flex-wrap">
          <Tabs value={view} onValueChange={(v) => switchView(v as View)}>
            <TabsList>
              <TabsTrigger value="dia">Dia</TabsTrigger>
              <TabsTrigger value="semana">Semana</TabsTrigger>
              <TabsTrigger value="mes">Mês</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button onClick={() => { setEditing(null); setSlotDate(new Date()); setOpen(true); }} className="bg-gradient-primary text-primary-foreground">
            <Plus className="h-4 w-4 mr-1" />Novo
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="sm" onClick={goPrev}><ChevronLeft className="h-4 w-4" /></Button>
        <div className="text-sm font-medium capitalize">{periodLabel()}</div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={goToday}>Hoje</Button>
          <Button variant="outline" size="sm" onClick={goNext}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>

      {view === "dia" && (
        <DayView date={anchor} items={items} pacientes={pacientes} statusColor={statusColor}
          onSlotClick={(d: Date) => { setEditing(null); setSlotDate(d); setOpen(true); }}
          onItemClick={(i: any) => { setEditing(i); setOpen(true); }} />
      )}

      {view === "semana" && (
        <div className="grid md:grid-cols-7 gap-2">
          {Array.from({ length: 7 }, (_, i) => { const d = new Date(range.start); d.setDate(d.getDate() + i); return d; }).map((d) => {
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
      )}

      {view === "mes" && (
        <MonthView monthAnchor={startOfMonth(anchor)} rangeStart={range.start} rangeEnd={range.end}
          items={items} pacientes={pacientes} statusColor={statusColor}
          onDayClick={(d: Date) => { const slot = new Date(d); slot.setHours(9, 0, 0, 0); setEditing(null); setSlotDate(slot); setOpen(true); }}
          onItemClick={(i: any) => { setEditing(i); setOpen(true); }} />
      )}

      <Card className="p-4">
        <h3 className="font-medium mb-2 text-sm">Resumo do período</h3>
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

function DayView({ date, items, pacientes, statusColor, onSlotClick, onItemClick }: any) {
  const hours = Array.from({ length: 13 }, (_, i) => i + 7); // 7h às 19h
  const dayItems = items.filter((i: any) => new Date(i.data_inicio).toDateString() === date.toDateString());
  return (
    <Card className="p-2 shadow-soft">
      <div className="divide-y">
        {hours.map((h) => {
          const slot = new Date(date); slot.setHours(h, 0, 0, 0);
          const hourItems = dayItems.filter((i: any) => new Date(i.data_inicio).getHours() === h);
          return (
            <div key={h} className="flex gap-3 py-2 min-h-[56px]">
              <div className="w-14 text-xs text-muted-foreground pt-1">{String(h).padStart(2, "0")}:00</div>
              <div className="flex-1 space-y-1 cursor-pointer rounded hover:bg-accent/40 px-2"
                onClick={(e) => { if ((e.target as HTMLElement).closest("[data-event]")) return; onSlotClick(slot); }}>
                {hourItems.length === 0 && <div className="text-xs text-muted-foreground/60 italic pt-1">+ adicionar</div>}
                {hourItems.map((i: any) => {
                  const pac = pacientes.find((p: any) => p.id === i.paciente_id);
                  return (
                    <div key={i.id} data-event onClick={() => onItemClick(i)}
                      className={`text-sm p-2 rounded border cursor-pointer hover:opacity-80 ${statusColor[i.status]}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{fmtTime(i.data_inicio)} · {pac?.nome ?? "—"}</span>
                        <Badge variant="outline" className="text-[10px]">{i.status}</Badge>
                      </div>
                      <div className="text-xs opacity-80">{i.modalidade} · {i.duracao}min</div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function MonthView({ monthAnchor, rangeStart, rangeEnd, items, pacientes, statusColor, onDayClick, onItemClick }: any) {
  const cells: Date[] = [];
  for (let d = new Date(rangeStart); d < rangeEnd; d.setDate(d.getDate() + 1)) cells.push(new Date(d));
  const weekdays = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
  return (
    <div>
      <div className="grid grid-cols-7 gap-1 mb-1 text-[10px] font-semibold text-muted-foreground text-center">
        {weekdays.map((w) => <div key={w}>{w}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d) => {
          const dayItems = items.filter((i: any) => new Date(i.data_inicio).toDateString() === d.toDateString());
          const isCurrentMonth = d.getMonth() === monthAnchor.getMonth();
          const today = d.toDateString() === new Date().toDateString();
          return (
            <Card key={d.toISOString()} onClick={(e) => { if ((e.target as HTMLElement).closest("[data-event]")) return; onDayClick(d); }}
              className={`min-h-[90px] p-1.5 shadow-soft cursor-pointer flex flex-col gap-1
              ${today ? "ring-2 ring-primary" : ""} ${!isCurrentMonth ? "opacity-40 bg-muted/30" : ""}`}>
              <div className={`text-xs font-medium ${today ? "text-primary" : "text-muted-foreground"}`}>{d.getDate()}</div>
              <div className="space-y-0.5 overflow-hidden">
                {dayItems.slice(0, 3).map((i: any) => {
                  const pac = pacientes.find((p: any) => p.id === i.paciente_id);
                  return (
                    <div key={i.id} data-event onClick={() => onItemClick(i)}
                      className={`text-[10px] px-1 py-0.5 rounded border truncate cursor-pointer hover:opacity-80 ${statusColor[i.status]}`}>
                      {fmtTime(i.data_inicio)} {pac?.nome ?? "—"}
                    </div>
                  );
                })}
                {dayItems.length > 3 && <div className="text-[10px] text-muted-foreground">+{dayItems.length - 3} mais</div>}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}