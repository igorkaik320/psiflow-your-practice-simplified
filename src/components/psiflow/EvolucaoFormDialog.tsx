import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toInputDateTime } from "@/lib/format";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { TaskChecklist, parseTasks, serializeTasks, type TaskItem } from "./TaskChecklist";

export function EvolucaoFormDialog({ open, onOpenChange, onSaved, pacienteId, pacienteNome, evolucao }: {
  open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void;
  pacienteId?: string; pacienteNome?: string; evolucao?: any;
}) {
  const { user } = useAuth();
  const [pacientes, setPacientes] = useState<any[]>([]);
  const [form, setForm] = useState<any>({});
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!open) return;
    if (!pacienteId) supabase.from("pacientes").select("id, nome").order("nome").then(({ data }) => setPacientes(data ?? []));
    setForm(evolucao ? { ...evolucao, data_sessao: evolucao.data_sessao?.slice(0, 16) } : {
      paciente_id: pacienteId ?? "",
      data_sessao: toInputDateTime(new Date()),
      modalidade: "presencial", duracao: 50, humor: 5,
      conteudo: "", intervencoes: "", tarefas: "", observacoes_proxima: "",
    });
    setTasks(parseTasks(evolucao?.tarefas));
  }, [open, evolucao, pacienteId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.paciente_id) return toast.error("Selecione um paciente");
    setLoading(true);
    const payload = {
      ...form, psicologo_id: user.id,
      tarefas: serializeTasks(tasks),
      data_sessao: new Date(form.data_sessao).toISOString(),
      duracao: Number(form.duracao) || 50,
      humor: Number(form.humor) || null,
    };
    const res = evolucao?.id
      ? await supabase.from("evolucoes").update(payload).eq("id", evolucao.id)
      : await supabase.from("evolucoes").insert(payload);
    if (!res.error) {
      await supabase.from("pacientes").update({ ultimo_atendimento: payload.data_sessao.slice(0, 10) }).eq("id", form.paciente_id);
    }
    setLoading(false);
    if (res.error) return toast.error(res.error.message);
    toast.success("Evolução salva!");
    onOpenChange(false); onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{evolucao ? "Editar" : "Nova"} evolução {pacienteNome ? `— ${pacienteNome}` : ""}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {!pacienteId && (
            <div className="space-y-2"><Label>Paciente *</Label>
              <Select value={form.paciente_id || ""} onValueChange={(v) => set("paciente_id", v)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{pacientes.map((p) => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Data/hora *</Label>
              <Input required type="datetime-local" value={form.data_sessao || ""} onChange={(e) => set("data_sessao", e.target.value)} /></div>
            <div className="space-y-2"><Label>Duração (min)</Label>
              <Input type="number" value={form.duracao || 50} onChange={(e) => set("duracao", e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Modalidade</Label>
              <Select value={form.modalidade || "presencial"} onValueChange={(v) => set("modalidade", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="presencial">Presencial</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                </SelectContent>
              </Select></div>
            <div className="space-y-2"><Label>Humor do paciente (1-10): {form.humor || 5}</Label>
              <Input type="range" min="1" max="10" value={form.humor || 5} onChange={(e) => set("humor", e.target.value)} /></div>
          </div>
          <div className="space-y-2"><Label>Conteúdo da sessão *</Label>
            <Textarea required rows={5} value={form.conteudo || ""} onChange={(e) => set("conteudo", e.target.value)} /></div>
          <div className="space-y-2"><Label>Intervenções utilizadas</Label>
            <Textarea rows={2} value={form.intervencoes || ""} onChange={(e) => set("intervencoes", e.target.value)} /></div>
          <div className="space-y-2"><Label>Tarefas para o paciente</Label>
            <TaskChecklist value={tasks} onChange={setTasks} />
          </div>
          <div className="space-y-2"><Label>Observações para próxima sessão</Label>
            <Textarea rows={2} value={form.observacoes_proxima || ""} onChange={(e) => set("observacoes_proxima", e.target.value)} /></div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={loading} className="bg-gradient-primary text-primary-foreground">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}