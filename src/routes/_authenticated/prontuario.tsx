import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, ClipboardList } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { fmtDateTime, initials } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { EvolucaoFormDialog } from "@/components/psiflow/EvolucaoFormDialog";
import { TaskChecklist, parseTasks, serializeTasks } from "@/components/psiflow/TaskChecklist";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/prontuario")({ component: Page });

function Page() {
  const [pacientes, setPacientes] = useState<any[]>([]);
  const [evos, setEvos] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const load = async () => {
    const [{ data: p }, { data: e }] = await Promise.all([
      supabase.from("pacientes").select("id, nome, status").order("nome"),
      supabase.from("evolucoes").select("*").order("data_sessao", { ascending: false }),
    ]);
    setPacientes(p ?? []); setEvos(e ?? []);
  };
  useEffect(() => { load(); }, []);

  const filteredPac = useMemo(() => pacientes.filter((p) => p.nome.toLowerCase().includes(q.toLowerCase())), [pacientes, q]);
  const filteredEvos = useMemo(() => selectedId ? evos.filter((e) => e.paciente_id === selectedId) : evos, [evos, selectedId]);
  const selectedPac = pacientes.find((p) => p.id === selectedId);

  const updateTasks = async (evoId: string, newTasks: any[]) => {
    const serialized = serializeTasks(newTasks);
    setEvos((prev) => prev.map((e) => e.id === evoId ? { ...e, tarefas: serialized } : e));
    const { error } = await supabase.from("evolucoes").update({ tarefas: serialized }).eq("id", evoId);
    if (error) toast.error("Erro ao salvar tarefa");
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Prontuário</h1>
        <Button onClick={() => { setEditing(null); setOpen(true); }} className="bg-gradient-primary text-primary-foreground">
          <Plus className="h-4 w-4 mr-1" />Nova evolução
        </Button>
      </div>

      <div className="grid md:grid-cols-[280px_1fr] gap-4">
        <Card className="shadow-soft h-fit">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Pacientes</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar..." className="pl-8 h-8" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <button
              onClick={() => setSelectedId(null)}
              className={`w-full text-left px-2 py-1.5 rounded text-sm ${!selectedId ? "bg-primary/10 text-primary font-medium" : "hover:bg-accent"}`}
            >Todos ({evos.length})</button>
            <div className="max-h-[60vh] overflow-y-auto space-y-1">
              {filteredPac.map((p) => {
                const count = evos.filter((e) => e.paciente_id === p.id).length;
                return (
                  <button key={p.id} onClick={() => setSelectedId(p.id)}
                    className={`w-full text-left px-2 py-1.5 rounded flex items-center justify-between text-sm ${selectedId === p.id ? "bg-primary/10 text-primary font-medium" : "hover:bg-accent"}`}>
                    <span className="truncate">{p.nome}</span>
                    <Badge variant="outline" className="ml-1 text-xs">{count}</Badge>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3">
          {selectedPac && (
            <Card><CardContent className="p-3 flex items-center gap-3">
              <Avatar><AvatarFallback className="bg-secondary text-secondary-foreground">{initials(selectedPac.nome)}</AvatarFallback></Avatar>
              <div className="font-medium">{selectedPac.nome}</div>
            </CardContent></Card>
          )}
          {filteredEvos.length === 0 && (
            <Card><CardContent className="p-10 text-center text-muted-foreground">
              <ClipboardList className="h-10 w-10 mx-auto mb-2 opacity-40" />
              Nenhuma evolução registrada.
            </CardContent></Card>
          )}
          {filteredEvos.map((e) => {
            const pac = pacientes.find((p) => p.id === e.paciente_id);
            const tarefas = parseTasks(e.tarefas);
            return (
              <Card key={e.id} className="shadow-soft">
                <CardHeader className="pb-2 cursor-pointer hover:bg-accent/30 rounded-t-lg"
                  onClick={() => { setEditing(e); setOpen(true); }}>
                  <CardTitle className="text-base flex items-center justify-between">
                    <span>{pac?.nome ?? "—"}</span>
                    <span className="text-xs font-normal text-muted-foreground">{fmtDateTime(e.data_sessao)}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-3">
                  <p className="whitespace-pre-wrap">{e.conteudo}</p>
                  {e.intervencoes && <p className="text-muted-foreground"><strong className="text-foreground">Intervenções:</strong> {e.intervencoes}</p>}
                  {tarefas.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">Tarefas</div>
                      <TaskChecklist value={tarefas} onChange={(v) => updateTasks(e.id, v)} readOnly />
                    </div>
                  )}
                  {e.observacoes_proxima && <p className="text-muted-foreground"><strong className="text-foreground">Próxima sessão:</strong> {e.observacoes_proxima}</p>}
                  <div className="flex gap-2 pt-1 flex-wrap">
                    <Badge variant="outline">{e.modalidade}</Badge>
                    <Badge variant="outline">{e.duracao}min</Badge>
                    {e.humor && <Badge variant="outline">Humor: {e.humor}/10</Badge>}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <EvolucaoFormDialog open={open} onOpenChange={setOpen} onSaved={load} pacienteId={selectedId ?? undefined} evolucao={editing} />
    </div>
  );
}