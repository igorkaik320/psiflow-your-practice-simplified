import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Pencil, Trash2, Download, FilePlus, CalendarPlus, DollarSign } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { calcAge, fmtDate, fmtDateTime, fmtMoney, initials } from "@/lib/format";
import { PacienteFormDialog } from "@/components/psiflow/PacienteFormDialog";
import { EvolucaoFormDialog } from "@/components/psiflow/EvolucaoFormDialog";
import { AgendamentoFormDialog } from "@/components/psiflow/AgendamentoFormDialog";
import { LancamentoFormDialog } from "@/components/psiflow/LancamentoFormDialog";
import { TaskChecklist, parseTasks, serializeTasks } from "@/components/psiflow/TaskChecklist";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/pacientes/$id")({ component: Page });

function Page() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const [p, setP] = useState<any>(null);
  const [evo, setEvo] = useState<any[]>([]);
  const [ag, setAg] = useState<any[]>([]);
  const [fin, setFin] = useState<any[]>([]);
  const [editOpen, setEditOpen] = useState(false);
  const [evoOpen, setEvoOpen] = useState(false);
  const [agOpen, setAgOpen] = useState(false);
  const [finOpen, setFinOpen] = useState(false);

  const load = async () => {
    const [{ data: pac }, { data: e }, { data: a }, { data: f }] = await Promise.all([
      supabase.from("pacientes").select("*").eq("id", id).maybeSingle(),
      supabase.from("evolucoes").select("*").eq("paciente_id", id).order("data_sessao", { ascending: false }),
      supabase.from("agendamentos").select("*").eq("paciente_id", id).order("data_inicio", { ascending: false }),
      supabase.from("lancamentos").select("*").eq("paciente_id", id).order("data_vencimento", { ascending: false }),
    ]);
    setP(pac); setEvo(e ?? []); setAg(a ?? []); setFin(f ?? []);
  };
  useEffect(() => { load(); }, [id]);

  const updateTasks = async (evoId: string, newTasks: any[]) => {
    const serialized = serializeTasks(newTasks);
    setEvo((prev) => prev.map((e) => e.id === evoId ? { ...e, tarefas: serialized } : e));
    await supabase.from("evolucoes").update({ tarefas: serialized }).eq("id", evoId);
  };

  const exportar = () => {
    const blob = new Blob([JSON.stringify({ paciente: p, evolucoes: evo, agendamentos: ag, lancamentos: fin }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${p?.nome.replace(/\s/g, "_")}_dados.json`; a.click();
    URL.revokeObjectURL(url);
    toast.success("Dados exportados");
  };

  const excluir = async () => {
    if (!confirm("Excluir paciente e anonimizar todos os seus dados? Esta ação não pode ser desfeita.")) return;
    await supabase.from("evolucoes").delete().eq("paciente_id", id);
    await supabase.from("agendamentos").delete().eq("paciente_id", id);
    await supabase.from("lancamentos").delete().eq("paciente_id", id);
    const { error } = await supabase.from("pacientes").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Paciente excluído");
    nav({ to: "/pacientes" });
  };

  if (!p) return <div className="p-8 text-center text-muted-foreground">Carregando...</div>;

  const totalPago = fin.filter((x) => x.status === "pago").reduce((s, x) => s + Number(x.valor), 0);
  const totalPend = fin.filter((x) => x.status !== "pago").reduce((s, x) => s + Number(x.valor), 0);

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <Link to="/pacientes" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4 mr-1" /> Voltar para pacientes
      </Link>

      <Card className="shadow-soft">
        <CardContent className="flex flex-wrap items-start justify-between gap-4 p-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16"><AvatarFallback className="bg-gradient-primary text-primary-foreground text-lg">{initials(p.nome)}</AvatarFallback></Avatar>
            <div>
              <h1 className="text-2xl font-bold">{p.nome}</h1>
              <div className="text-sm text-muted-foreground flex flex-wrap gap-3 mt-1">
                {p.data_nascimento && <span>{calcAge(p.data_nascimento)} anos</span>}
                {p.telefone && <span>{p.telefone}</span>}
                {p.email && <span>{p.email}</span>}
              </div>
              <div className="flex gap-2 mt-2">
                <Badge className={p.status === "ativo" ? "bg-success text-success-foreground" : ""} variant={p.status === "ativo" ? "default" : "secondary"}>{p.status}</Badge>
                <Badge variant="outline">{p.tipo_atendimento}</Badge>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}><Pencil className="h-4 w-4 mr-1" />Editar</Button>
            <Button size="sm" variant="outline" onClick={exportar}><Download className="h-4 w-4 mr-1" />Exportar</Button>
            <Button size="sm" variant="destructive" onClick={excluir}><Trash2 className="h-4 w-4 mr-1" />Excluir</Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="dados">
        <TabsList>
          <TabsTrigger value="dados">Dados</TabsTrigger>
          <TabsTrigger value="evolucoes">Evoluções ({evo.length})</TabsTrigger>
          <TabsTrigger value="agenda">Agenda ({ag.length})</TabsTrigger>
          <TabsTrigger value="financeiro">Financeiro</TabsTrigger>
        </TabsList>

        <TabsContent value="dados" className="space-y-2">
          <Card><CardContent className="grid sm:grid-cols-2 gap-3 p-6 text-sm">
            <Info label="CPF" value={p.cpf} />
            <Info label="Nascimento" value={fmtDate(p.data_nascimento)} />
            <Info label="Telefone" value={p.telefone} />
            <Info label="Email" value={p.email} />
            <Info label="Endereço" value={p.endereco} />
            <Info label="Como conheceu" value={p.como_conheceu} />
            <Info label="Convênio" value={p.convenio} />
            <Info label="Valor sessão" value={fmtMoney(p.valor_sessao)} />
            <div className="sm:col-span-2"><Info label="Observações" value={p.observacoes} /></div>
            <div className="sm:col-span-2 text-xs text-muted-foreground pt-2 border-t">
              {p.lgpd_consentimento ? "✓ Consentimento LGPD registrado" : "⚠ Sem consentimento LGPD"}
            </div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="evolucoes" className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setEvoOpen(true)} className="bg-gradient-primary text-primary-foreground"><FilePlus className="h-4 w-4 mr-1" />Nova evolução</Button>
          </div>
          {evo.length === 0 && <Card><CardContent className="p-8 text-center text-muted-foreground">Sem evoluções registradas.</CardContent></Card>}
          {evo.map((s) => {
            const tarefas = parseTasks(s.tarefas);
            return (
              <Card key={s.id} className="shadow-soft">
                <CardHeader className="pb-2"><CardTitle className="text-base flex items-center justify-between">
                  <span>{fmtDateTime(s.data_sessao)} — {s.modalidade}</span>
                  <Badge variant="outline">{s.duracao}min</Badge>
                </CardTitle></CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <p className="whitespace-pre-wrap">{s.conteudo}</p>
                  {s.intervencoes && <p><strong>Intervenções:</strong> {s.intervencoes}</p>}
                  {tarefas.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">Tarefas</div>
                      <TaskChecklist value={tarefas} onChange={(v) => updateTasks(s.id, v)} readOnly />
                    </div>
                  )}
                  {s.observacoes_proxima && <p className="text-muted-foreground"><strong>Próxima:</strong> {s.observacoes_proxima}</p>}
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        <TabsContent value="agenda" className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setAgOpen(true)} className="bg-gradient-primary text-primary-foreground"><CalendarPlus className="h-4 w-4 mr-1" />Novo agendamento</Button>
          </div>
          {ag.length === 0 && <Card><CardContent className="p-8 text-center text-muted-foreground">Sem agendamentos.</CardContent></Card>}
          <div className="grid gap-2">
            {ag.map((a) => (
              <Card key={a.id}><CardContent className="p-3 flex justify-between items-center text-sm">
                <div><div className="font-medium">{fmtDateTime(a.data_inicio)}</div>
                  <div className="text-xs text-muted-foreground">{a.modalidade} · {a.duracao}min · {fmtMoney(a.valor)}</div></div>
                <Badge variant="outline">{a.status}</Badge>
              </CardContent></Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="financeiro" className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Pago</div><div className="text-xl font-bold text-success">{fmtMoney(totalPago)}</div></CardContent></Card>
            <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">A receber</div><div className="text-xl font-bold text-warning">{fmtMoney(totalPend)}</div></CardContent></Card>
          </div>
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setFinOpen(true)} className="bg-gradient-primary text-primary-foreground"><DollarSign className="h-4 w-4 mr-1" />Novo lançamento</Button>
          </div>
          <div className="grid gap-2">
            {fin.map((l) => (
              <Card key={l.id}><CardContent className="p-3 flex justify-between items-center text-sm">
                <div><div className="font-medium">{l.descricao}</div>
                  <div className="text-xs text-muted-foreground">Venc: {fmtDate(l.data_vencimento)}</div></div>
                <div className="text-right">
                  <div className="font-semibold">{fmtMoney(l.valor)}</div>
                  <Badge className={l.status === "pago" ? "bg-success text-success-foreground" : ""} variant={l.status === "pago" ? "default" : "secondary"}>{l.status}</Badge>
                </div>
              </CardContent></Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <PacienteFormDialog open={editOpen} onOpenChange={setEditOpen} onSaved={load} paciente={p} />
      <EvolucaoFormDialog open={evoOpen} onOpenChange={setEvoOpen} onSaved={load} pacienteId={id} pacienteNome={p.nome} />
      <AgendamentoFormDialog open={agOpen} onOpenChange={setAgOpen} onSaved={load} />
      <LancamentoFormDialog open={finOpen} onOpenChange={setFinOpen} onSaved={load} pacienteId={id} />
    </div>
  );
}

function Info({ label, value }: { label: string; value: any }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div>
      <div className="font-medium">{value || "—"}</div>
    </div>
  );
}