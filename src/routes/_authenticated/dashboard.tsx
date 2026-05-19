import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Users, Calendar, DollarSign, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { fmtMoney, fmtTime, initials } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard")({ component: Dashboard });

function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ ativos: 0, sessoesMes: 0, receitaMes: 0, proximas: 0 });
  const [chartData, setChartData] = useState<{ semana: string; sessoes: number }[]>([]);
  const [proximas, setProximas] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const inicioMes = new Date(); inicioMes.setDate(1); inicioMes.setHours(0,0,0,0);
      const fimMes = new Date(inicioMes); fimMes.setMonth(fimMes.getMonth() + 1);
      const hoje = new Date(); hoje.setHours(0,0,0,0);
      const fimAmanha = new Date(hoje); fimAmanha.setDate(fimAmanha.getDate() + 2);

      const [{ count: ativos }, { count: sessoesMes }, lanc, prox] = await Promise.all([
        supabase.from("pacientes").select("id", { count: "exact", head: true }).eq("status", "ativo"),
        supabase.from("agendamentos").select("id", { count: "exact", head: true })
          .gte("data_inicio", inicioMes.toISOString()).lt("data_inicio", fimMes.toISOString())
          .eq("status", "realizado"),
        supabase.from("lancamentos").select("valor").eq("status", "pago")
          .gte("data_vencimento", inicioMes.toISOString().slice(0,10))
          .lt("data_vencimento", fimMes.toISOString().slice(0,10)),
        supabase.from("agendamentos").select("id,data_inicio,paciente_id,pacientes(nome)")
          .gte("data_inicio", hoje.toISOString()).lt("data_inicio", fimAmanha.toISOString())
          .order("data_inicio").limit(5),
      ]);

      const receitaMes = (lanc.data ?? []).reduce((s, r: any) => s + Number(r.valor), 0);
      setStats({
        ativos: ativos ?? 0,
        sessoesMes: sessoesMes ?? 0,
        receitaMes,
        proximas: (prox.data ?? []).length,
      });
      setProximas(prox.data ?? []);

      // Chart: last 4 weeks
      const start = new Date(); start.setDate(start.getDate() - 28); start.setHours(0,0,0,0);
      const { data: all } = await supabase.from("agendamentos").select("data_inicio")
        .gte("data_inicio", start.toISOString()).eq("status", "realizado");
      const buckets = [0,0,0,0];
      (all ?? []).forEach((r: any) => {
        const diff = Math.floor((new Date(r.data_inicio).getTime() - start.getTime()) / (7*24*60*60*1000));
        if (diff >= 0 && diff < 4) buckets[diff]++;
      });
      setChartData(buckets.map((s, i) => ({ semana: `Sem ${i + 1}`, sessoes: s })));
    })();
  }, [user]);

  const cards = [
    { label: "Pacientes ativos", value: stats.ativos, icon: Users, color: "text-primary" },
    { label: "Sessões no mês", value: stats.sessoesMes, icon: Calendar, color: "text-chart-3" },
    { label: "Receita do mês", value: fmtMoney(stats.receitaMes), icon: DollarSign, color: "text-success" },
    { label: "Próximas sessões", value: stats.proximas, icon: TrendingUp, color: "text-primary-glow" },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Olá 👋</h1>
        <p className="text-muted-foreground">Resumo da sua clínica hoje</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className="shadow-soft">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{c.label}</CardTitle>
              <c.icon className={`h-5 w-5 ${c.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{c.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 shadow-soft">
          <CardHeader><CardTitle>Sessões por semana</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="semana" className="text-xs" />
                  <YAxis className="text-xs" allowDecimals={false} />
                  <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                  <Bar dataKey="sessoes" fill="var(--primary)" radius={[6,6,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader><CardTitle>Próximas consultas</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {proximas.length === 0 && <p className="text-sm text-muted-foreground">Sem consultas próximas.</p>}
            {proximas.map((p: any) => (
              <div key={p.id} className="flex items-center gap-3">
                <Avatar className="h-9 w-9"><AvatarFallback className="bg-secondary text-secondary-foreground text-xs">{initials(p.pacientes?.nome ?? "?")}</AvatarFallback></Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{p.pacientes?.nome ?? "Paciente"}</p>
                  <p className="text-xs text-muted-foreground">{new Date(p.data_inicio).toLocaleDateString("pt-BR")} · {fmtTime(p.data_inicio)}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
