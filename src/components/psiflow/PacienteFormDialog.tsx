import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { maskCPF, maskPhone } from "@/lib/format";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const empty = {
  nome: "", data_nascimento: "", cpf: "", telefone: "", email: "", endereco: "",
  como_conheceu: "", tipo_atendimento: "particular", convenio: "", valor_sessao: 0,
  status: "ativo", observacoes: "", lgpd_consentimento: false,
};

export function PacienteFormDialog({ open, onOpenChange, onSaved, paciente }: {
  open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void; paciente?: any;
}) {
  const { user } = useAuth();
  const [form, setForm] = useState<any>(empty);
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  useEffect(() => { if (open) setForm(paciente ? { ...empty, ...paciente } : empty); }, [open, paciente]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.lgpd_consentimento) return toast.error("É necessário o consentimento LGPD");
    if (!user) return;
    setLoading(true);
    const { id, created_at, updated_at, ultimo_atendimento, ...rest } = form;
    const payload: any = { ...rest, psicologo_id: user.id, valor_sessao: Number(form.valor_sessao) || 0 };
    if (!payload.data_nascimento) payload.data_nascimento = null;
    const res = paciente?.id
      ? await supabase.from("pacientes").update(payload).eq("id", paciente.id)
      : await supabase.from("pacientes").insert(payload);
    setLoading(false);
    if (res.error) return toast.error(res.error.message);
    toast.success("Paciente salvo!");
    onOpenChange(false); onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{paciente ? "Editar" : "Novo"} paciente</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2"><Label>Nome completo *</Label>
            <Input required value={form.nome} onChange={(e) => set("nome", e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Data de nascimento</Label>
              <Input type="date" value={form.data_nascimento || ""} onChange={(e) => set("data_nascimento", e.target.value)} /></div>
            <div className="space-y-2"><Label>CPF</Label>
              <Input value={form.cpf || ""} onChange={(e) => set("cpf", maskCPF(e.target.value))} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Telefone *</Label>
              <Input required value={form.telefone || ""} onChange={(e) => set("telefone", maskPhone(e.target.value))} /></div>
            <div className="space-y-2"><Label>Email</Label>
              <Input type="email" value={form.email || ""} onChange={(e) => set("email", e.target.value)} /></div>
          </div>
          <div className="space-y-2"><Label>Endereço</Label>
            <Input value={form.endereco || ""} onChange={(e) => set("endereco", e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Como conheceu</Label>
              <Select value={form.como_conheceu || ""} onValueChange={(v) => set("como_conheceu", v)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="indicacao">Indicação</SelectItem>
                  <SelectItem value="instagram">Instagram</SelectItem>
                  <SelectItem value="google">Google</SelectItem>
                  <SelectItem value="outro">Outro</SelectItem>
                </SelectContent>
              </Select></div>
            <div className="space-y-2"><Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => set("status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ativo">Ativo</SelectItem>
                  <SelectItem value="inativo">Inativo</SelectItem>
                  <SelectItem value="espera">Em espera</SelectItem>
                </SelectContent>
              </Select></div>
          </div>
          <div className="flex items-center justify-between rounded-md border p-3">
            <Label>Convênio</Label>
            <Switch checked={form.tipo_atendimento === "convenio"} onCheckedChange={(c) => set("tipo_atendimento", c ? "convenio" : "particular")} />
          </div>
          {form.tipo_atendimento === "convenio" && (
            <div className="space-y-2"><Label>Nome do convênio</Label>
              <Input value={form.convenio || ""} onChange={(e) => set("convenio", e.target.value)} /></div>
          )}
          <div className="space-y-2"><Label>Valor da sessão (R$)</Label>
            <Input type="number" step="0.01" value={form.valor_sessao || 0} onChange={(e) => set("valor_sessao", e.target.value)} /></div>
          <div className="space-y-2"><Label>Observações gerais</Label>
            <Textarea value={form.observacoes || ""} onChange={(e) => set("observacoes", e.target.value)} /></div>
          <div className="flex items-start gap-2 rounded-md border p-3 bg-muted/30">
            <Checkbox id="lgpd" checked={form.lgpd_consentimento} onCheckedChange={(c) => set("lgpd_consentimento", !!c)} />
            <Label htmlFor="lgpd" className="text-sm font-normal leading-relaxed cursor-pointer">
              O paciente autorizou o armazenamento de seus dados conforme a LGPD *
            </Label>
          </div>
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
