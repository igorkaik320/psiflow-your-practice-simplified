import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toInputDateTime } from "@/lib/format";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";

export function AgendamentoFormDialog({ open, onOpenChange, onSaved, initialDate, agendamento }: {
  open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void;
  initialDate?: Date; agendamento?: any;
}) {
  const { user } = useAuth();
  const [pacientes, setPacientes] = useState<any[]>([]);
  const [form, setForm] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!open) return;
    supabase.from("pacientes").select("id, nome, valor_sessao").order("nome").then(({ data }) => setPacientes(data ?? []));
    if (agendamento) {
      setForm({
        ...agendamento,
        data_inicio: agendamento.data_inicio?.slice(0, 16),
        recorrente: false, // never edit recorrência
      });
    } else {
      const start = initialDate ?? new Date();
      setForm({
        paciente_id: "",
        data_inicio: toInputDateTime(start),
        duracao: 50, modalidade: "presencial", status: "agendado", valor: 0,
        recorrente: false, frequencia_recorrencia: "semanal", repeticoes: 4,
        observacoes: "",
      });
    }
  }, [open, agendamento, initialDate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.paciente_id) return toast.error("Selecione um paciente");
    setLoading(true);
    const inicio = new Date(form.data_inicio);
    const dur = Number(form.duracao) || 50;
    const fim = new Date(inicio.getTime() + dur * 60000);
    const base: any = {
      psicologo_id: user.id, paciente_id: form.paciente_id,
      data_inicio: inicio.toISOString(), data_fim: fim.toISOString(),
      duracao: dur, modalidade: form.modalidade, status: form.status,
      valor: Number(form.valor) || 0, observacoes: form.observacoes || null,
    };

    let res;
    if (agendamento?.id) {
      res = await supabase.from("agendamentos").update(base).eq("id", agendamento.id);
    } else if (form.recorrente) {
      const grupo = crypto.randomUUID();
      const reps = Math.max(1, Math.min(52, Number(form.repeticoes) || 4));
      const step = form.frequencia_recorrencia === "quinzenal" ? 14 : form.frequencia_recorrencia === "mensal" ? 30 : 7;
      const rows = Array.from({ length: reps }, (_, i) => {
        const di = new Date(inicio); di.setDate(di.getDate() + i * step);
        const df = new Date(di.getTime() + dur * 60000);
        return { ...base, data_inicio: di.toISOString(), data_fim: df.toISOString(),
          recorrente: true, frequencia_recorrencia: form.frequencia_recorrencia, recorrencia_grupo: grupo };
      });
      res = await supabase.from("agendamentos").insert(rows);
    } else {
      res = await supabase.from("agendamentos").insert(base);
    }
    setLoading(false);
    if (res.error) return toast.error(res.error.message);
    toast.success("Agendamento salvo!");
    onOpenChange(false); onSaved();
  };

  const remover = async () => {
    if (!agendamento?.id) return;
    if (!confirm("Excluir este agendamento?")) return;
    const { error } = await supabase.from("agendamentos").delete().eq("id", agendamento.id);
    if (error) return toast.error(error.message);
    toast.success("Excluído");
    onOpenChange(false); onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{agendamento ? "Editar" : "Novo"} agendamento</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2"><Label>Paciente *</Label>
            <Select value={form.paciente_id || ""} onValueChange={(v) => {
              set("paciente_id", v);
              const p = pacientes.find((x) => x.id === v);
              if (p && !form.valor) set("valor", p.valor_sessao || 0);
            }}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>{pacientes.map((p) => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Data e hora *</Label>
              <Input required type="datetime-local" value={form.data_inicio || ""} onChange={(e) => set("data_inicio", e.target.value)} /></div>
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
            <div className="space-y-2"><Label>Status</Label>
              <Select value={form.status || "agendado"} onValueChange={(v) => set("status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="agendado">Agendado</SelectItem>
                  <SelectItem value="confirmado">Confirmado</SelectItem>
                  <SelectItem value="realizado">Realizado</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                  <SelectItem value="faltou">Faltou</SelectItem>
                </SelectContent>
              </Select></div>
          </div>
          <div className="space-y-2"><Label>Valor (R$)</Label>
            <Input type="number" step="0.01" value={form.valor || 0} onChange={(e) => set("valor", e.target.value)} /></div>
          {!agendamento && (
            <>
              <div className="flex items-center justify-between rounded-md border p-3">
                <Label>Sessão recorrente</Label>
                <Switch checked={!!form.recorrente} onCheckedChange={(c) => set("recorrente", c)} />
              </div>
              {form.recorrente && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Frequência</Label>
                    <Select value={form.frequencia_recorrencia} onValueChange={(v) => set("frequencia_recorrencia", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="semanal">Semanal</SelectItem>
                        <SelectItem value="quinzenal">Quinzenal</SelectItem>
                        <SelectItem value="mensal">Mensal</SelectItem>
                      </SelectContent>
                    </Select></div>
                  <div className="space-y-2"><Label>Repetições</Label>
                    <Input type="number" min="1" max="52" value={form.repeticoes} onChange={(e) => set("repeticoes", e.target.value)} /></div>
                </div>
              )}
            </>
          )}
          <div className="space-y-2"><Label>Observações</Label>
            <Textarea value={form.observacoes || ""} onChange={(e) => set("observacoes", e.target.value)} /></div>
          <DialogFooter className="gap-2 sm:gap-0">
            {agendamento && (
              <Button type="button" variant="destructive" size="sm" onClick={remover} className="mr-auto">
                <Trash2 className="h-4 w-4 mr-1" />Excluir
              </Button>
            )}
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