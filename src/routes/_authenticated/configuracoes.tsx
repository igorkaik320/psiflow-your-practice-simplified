import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { maskPhone } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/configuracoes")({ component: Page });

const DIAS = [
  { v: "dom", l: "Dom" }, { v: "seg", l: "Seg" }, { v: "ter", l: "Ter" },
  { v: "qua", l: "Qua" }, { v: "qui", l: "Qui" }, { v: "sex", l: "Sex" }, { v: "sab", l: "Sáb" },
];

function Page() {
  const { user } = useAuth();
  const [form, setForm] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => setForm(data ?? {}));
  }, [user]);

  const toggleDia = (d: string) => {
    const arr: string[] = form.dias_atendimento ?? [];
    set("dias_atendimento", arr.includes(d) ? arr.filter((x) => x !== d) : [...arr, d]);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    const payload = {
      nome: form.nome || "", crp: form.crp || "", especialidade: form.especialidade || "",
      telefone: form.telefone || "", endereco: form.endereco || "", chave_pix: form.chave_pix || "",
      duracao_padrao: Number(form.duracao_padrao) || 50,
      valor_padrao: Number(form.valor_padrao) || 0,
      hora_inicio: form.hora_inicio || "08:00",
      hora_fim: form.hora_fim || "20:00",
      dias_atendimento: form.dias_atendimento ?? ["seg", "ter", "qua", "qui", "sex"],
      template_recibo: form.template_recibo ?? "",
      template_declaracao: form.template_declaracao ?? "",
      template_atestado: form.template_atestado ?? "",
      template_relatorio_identificacao: form.template_relatorio_identificacao ?? "",
    };
    const { error } = await supabase.from("profiles").update(payload).eq("id", user.id);
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Configurações salvas!");
  };

  return (
    <form onSubmit={save} className="space-y-4 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold">Configurações</h1>

      <Card className="shadow-soft"><CardHeader><CardTitle>Perfil profissional</CardTitle></CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-2 sm:col-span-2"><Label>Nome completo</Label>
            <Input value={form.nome ?? ""} onChange={(e) => set("nome", e.target.value)} /></div>
          <div className="space-y-2"><Label>CRP</Label>
            <Input value={form.crp ?? ""} onChange={(e) => set("crp", e.target.value)} placeholder="06/12345" /></div>
          <div className="space-y-2"><Label>Especialidade</Label>
            <Input value={form.especialidade ?? ""} onChange={(e) => set("especialidade", e.target.value)} /></div>
          <div className="space-y-2"><Label>Telefone</Label>
            <Input value={form.telefone ?? ""} onChange={(e) => set("telefone", maskPhone(e.target.value))} /></div>
          <div className="space-y-2"><Label>Chave PIX</Label>
            <Input value={form.chave_pix ?? ""} onChange={(e) => set("chave_pix", e.target.value)} /></div>
          <div className="space-y-2 sm:col-span-2"><Label>Endereço do consultório</Label>
            <Input value={form.endereco ?? ""} onChange={(e) => set("endereco", e.target.value)} /></div>
        </CardContent>
      </Card>

      <Card className="shadow-soft"><CardHeader><CardTitle>Padrões de atendimento</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Duração padrão (min)</Label>
              <Input type="number" value={form.duracao_padrao ?? 50} onChange={(e) => set("duracao_padrao", e.target.value)} /></div>
            <div className="space-y-2"><Label>Valor padrão (R$)</Label>
              <Input type="number" step="0.01" value={form.valor_padrao ?? 0} onChange={(e) => set("valor_padrao", e.target.value)} /></div>
            <div className="space-y-2"><Label>Hora início</Label>
              <Input type="time" value={form.hora_inicio?.slice(0, 5) ?? "08:00"} onChange={(e) => set("hora_inicio", e.target.value)} /></div>
            <div className="space-y-2"><Label>Hora fim</Label>
              <Input type="time" value={form.hora_fim?.slice(0, 5) ?? "20:00"} onChange={(e) => set("hora_fim", e.target.value)} /></div>
          </div>
          <div className="space-y-2"><Label>Dias de atendimento</Label>
            <div className="flex flex-wrap gap-2">
              {DIAS.map((d) => {
                const on = (form.dias_atendimento ?? []).includes(d.v);
                return (
                  <button type="button" key={d.v} onClick={() => toggleDia(d.v)}
                    className={`px-3 py-1.5 rounded-md border text-sm transition-colors ${on ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-accent"}`}>
                    {d.l}
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <Button type="submit" disabled={loading} className="bg-gradient-primary text-primary-foreground">
        {loading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
        Salvar configurações
      </Button>

      <Card className="shadow-soft"><CardHeader><CardTitle>Modelos de documentos</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Placeholders disponíveis: <code>{"{paciente_nome}"}</code>, <code>{"{paciente_cpf}"}</code>, <code>{"{paciente_cpf_inline}"}</code> (vira ", CPF xxx," se houver), <code>{"{valor}"}</code>, <code>{"{valor_extenso}"}</code>, <code>{"{data}"}</code>, <code>{"{referente}"}</code>, <code>{"{hora_inicio}"}</code>, <code>{"{hora_fim}"}</code>, <code>{"{finalidade}"}</code>, <code>{"{psicologo_nome}"}</code>, <code>{"{crp}"}</code>.
          </p>
          <div className="space-y-2"><Label>Modelo — Recibo</Label>
            <Textarea rows={4} value={form.template_recibo ?? ""} onChange={(e) => set("template_recibo", e.target.value)} /></div>
          <div className="space-y-2"><Label>Modelo — Declaração</Label>
            <Textarea rows={4} value={form.template_declaracao ?? ""} onChange={(e) => set("template_declaracao", e.target.value)} /></div>
          <div className="space-y-2"><Label>Modelo — Atestado</Label>
            <Textarea rows={4} value={form.template_atestado ?? ""} onChange={(e) => set("template_atestado", e.target.value)} /></div>
          <div className="space-y-2"><Label>Modelo — Identificação do Relatório</Label>
            <Textarea rows={4} value={form.template_relatorio_identificacao ?? ""} onChange={(e) => set("template_relatorio_identificacao", e.target.value)} /></div>
          <p className="text-xs text-muted-foreground">Use o botão <strong>Salvar configurações</strong> acima para gravar as alterações nos modelos.</p>
        </CardContent>
      </Card>
    </form>
  );
}