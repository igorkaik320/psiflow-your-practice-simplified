import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, TrendingUp, AlertCircle, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { LancamentoFormDialog } from "@/components/psiflow/LancamentoFormDialog";
import { fmtDate, fmtMoney } from "@/lib/format";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/financeiro")({ component: Page });

function Page() {
  const [items, setItems] = useState<any[]>([]);
  const [pacientes, setPacientes] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState("todos");
  const [filterMes, setFilterMes] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const load = async () => {
    const [{ data: l }, { data: p }] = await Promise.all([
      supabase.from("lancamentos").select("*").order("data_vencimento", { ascending: false }),
      supabase.from("pacientes").select("id, nome"),
    ]);
    setItems(l ?? []); setPacientes(p ?? []);
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => items.filter((i) => {
    if (filterStatus !== "todos" && i.status !== filterStatus) return false;
    if (filterMes && !i.data_vencimento?.startsWith(filterMes)) return false;
    return true;
  }), [items, filterStatus, filterMes]);

  const totals = useMemo(() => {
    const sum = (s: string) => items.filter((i) => i.data_vencimento?.startsWith(filterMes) && i.status === s).reduce((a, i) => a + Number(i.valor), 0);
    return { pago: sum("pago"), pendente: sum("pendente"), atrasado: sum("atrasado") };
  }, [items, filterMes]);

  const chartData = useMemo(() => {
    const buckets: Record<string, number> = {};
    items.filter((i) => i.status === "pago").forEach((i) => {
      const m = i.data_pagamento?.slice(0, 7) ?? i.data_vencimento?.slice(0, 7);
      if (m) buckets[m] = (buckets[m] || 0) + Number(i.valor);
    });
    return Object.entries(buckets).sort().slice(-6).map(([mes, valor]) => ({ mes: mes.slice(5) + "/" + mes.slice(2, 4), valor }));
  }, [items]);

  const togglePago = async (l: any) => {
    const novo = l.status === "pago" ? "pendente" : "pago";
    const { error } = await supabase.from("lancamentos").update({
      status: novo,
      data_pagamento: novo === "pago" ? new Date().toISOString().slice(0, 10) : null,
    }).eq("id", l.id);
    if (error) return toast.error(error.message);
    load();
  };

  const excluir = async (id: string) => {
    if (!confirm("Excluir lançamento?")) return;
    const { error } = await supabase.from("lancamentos").delete().eq("id", id);
    if (error) return toast.error(error.message);
    load();
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Financeiro</h1>
        <Button onClick={() => { setEditing(null); setOpen(true); }} className="bg-gradient-primary text-primary-foreground">
          <Plus className="h-4 w-4 mr-1" />Novo lançamento
        </Button>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <Stat icon={<CheckCircle2 className="h-5 w-5 text-success" />} label="Recebido no mês" value={fmtMoney(totals.pago)} />
        <Stat icon={<TrendingUp className="h-5 w-5 text-warning" />} label="A receber" value={fmtMoney(totals.pendente)} />
        <Stat icon={<AlertCircle className="h-5 w-5 text-destructive" />} label="Atrasado" value={fmtMoney(totals.atrasado)} />
      </div>

      {chartData.length > 0 && (
        <Card><CardContent className="p-4">
          <h3 className="font-medium mb-2 text-sm">Receita por mês (últimos 6)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData}>
              <XAxis dataKey="mes" className="text-xs" />
              <YAxis className="text-xs" />
              <Tooltip formatter={(v: any) => fmtMoney(Number(v))} />
              <Bar dataKey="valor" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent></Card>
      )}

      <div className="flex flex-wrap gap-2">
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            <SelectItem value="pago">Pago</SelectItem>
            <SelectItem value="pendente">Pendente</SelectItem>
            <SelectItem value="atrasado">Atrasado</SelectItem>
          </SelectContent>
        </Select>
        <input type="month" value={filterMes} onChange={(e) => setFilterMes(e.target.value)}
          className="h-9 px-3 rounded-md border border-input bg-transparent text-sm" />
      </div>

      <Card className="shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="text-left p-3">Descrição</th>
                <th className="text-left p-3 hidden md:table-cell">Paciente</th>
                <th className="text-left p-3">Vencimento</th>
                <th className="text-right p-3">Valor</th>
                <th className="text-left p-3">Status</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Nenhum lançamento.</td></tr>}
              {filtered.map((l) => {
                const pac = pacientes.find((p) => p.id === l.paciente_id);
                return (
                  <tr key={l.id} className="border-t hover:bg-accent/30">
                    <td className="p-3 font-medium">{l.descricao}</td>
                    <td className="p-3 hidden md:table-cell">{pac?.nome ?? "—"}</td>
                    <td className="p-3">{fmtDate(l.data_vencimento)}</td>
                    <td className="p-3 text-right font-semibold">{fmtMoney(l.valor)}</td>
                    <td className="p-3">
                      <button onClick={() => togglePago(l)}>
                        <Badge className={l.status === "pago" ? "bg-success text-success-foreground" : ""} variant={l.status === "pago" ? "default" : "secondary"}>{l.status}</Badge>
                      </button>
                    </td>
                    <td className="p-3 flex gap-1 justify-end">
                      <Button size="icon" variant="ghost" onClick={() => { setEditing(l); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => excluir(l.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <LancamentoFormDialog open={open} onOpenChange={setOpen} onSaved={load} lancamento={editing} />
    </div>
  );
}

function Stat({ icon, label, value }: any) {
  return <Card><CardContent className="p-4 flex items-center gap-3">{icon}<div><div className="text-xs text-muted-foreground">{label}</div><div className="text-xl font-bold">{value}</div></div></CardContent></Card>;
}