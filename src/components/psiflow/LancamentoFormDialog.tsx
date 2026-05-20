import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export function LancamentoFormDialog({ open, onOpenChange, onSaved, lancamento, pacienteId }: {
  open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void;
  lancamento?: any; pacienteId?: string;
}) {
  const { user } = useAuth();
  const [pacientes, setPacientes] = useState<any[]>([]);
  const [form, setForm] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!open) return;
    supabase.from("pacientes").select("id, nome").order("nome").then(({ data }) => setPacientes(data ?? []));
    setForm(lancamento ? { ...lancamento } : {
      paciente_id: pacienteId ?? "",
      descricao: "", valor: 0,
      data_vencimento: new Date().toISOString().slice(0, 10),
      status: "pendente", forma_pagamento: "pix", observacoes: "",
    });
  }, [open, lancamento, pacienteId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    const payload: any = {
      psicologo_id: user.id,
      paciente_id: form.paciente_id || null,
      descricao: form.descricao, valor: Number(form.valor) || 0,
      data_vencimento: form.data_vencimento, status: form.status,
      forma_pagamento: form.forma_pagamento || null,
      observacoes: form.observacoes || null,
      data_pagamento: form.status === "pago" ? (form.data_pagamento || new Date().toISOString().slice(0, 10)) : null,
    };
    const res = lancamento?.id
      ? await supabase.from("lancamentos").update(payload).eq("id", lancamento.id)
      : await supabase.from("lancamentos").insert(payload);
    setLoading(false);
    if (res.error) return toast.error(res.error.message);
    toast.success("Lançamento salvo!");
    onOpenChange(false); onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{lancamento ? "Editar" : "Novo"} lançamento</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2"><Label>Paciente</Label>
            <Select value={form.paciente_id || "none"} onValueChange={(v) => set("paciente_id", v === "none" ? "" : v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sem paciente</SelectItem>
                {pacientes.map((p) => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2"><Label>Descrição *</Label>
            <Input required value={form.descricao || ""} onChange={(e) => set("descricao", e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Valor (R$) *</Label>
              <Input required type="number" step="0.01" value={form.valor || 0} onChange={(e) => set("valor", e.target.value)} /></div>
            <div className="space-y-2"><Label>Vencimento *</Label>
              <Input required type="date" value={form.data_vencimento || ""} onChange={(e) => set("data_vencimento", e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => set("status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="pago">Pago</SelectItem>
                  <SelectItem value="atrasado">Atrasado</SelectItem>
                </SelectContent>
              </Select></div>
            <div className="space-y-2"><Label>Forma de pagamento</Label>
              <Select value={form.forma_pagamento || ""} onValueChange={(v) => set("forma_pagamento", v)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pix">PIX</SelectItem>
                  <SelectItem value="dinheiro">Dinheiro</SelectItem>
                  <SelectItem value="cartao">Cartão</SelectItem>
                  <SelectItem value="transferencia">Transferência</SelectItem>
                </SelectContent>
              </Select></div>
          </div>
          <div className="space-y-2"><Label>Observações</Label>
            <Textarea value={form.observacoes || ""} onChange={(e) => set("observacoes", e.target.value)} /></div>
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