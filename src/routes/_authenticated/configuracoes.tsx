import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
                  <label key={d.v} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md border cursor-pointer text-sm ${on ? "bg-primary text-primary-foreground border-primary" : "bg-background"}`}>
                    <Checkbox checked={on} onCheckedChange={() => toggleDia(d.v)} className="hidden" />
                    {d.l}
                  </label>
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
    </form>
  );
}