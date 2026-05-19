import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/psiflow/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { maskPhone } from "@/lib/format";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/signup")({ component: Signup });

function Signup() {
  const [form, setForm] = useState({ nome: "", crp: "", especialidade: "", telefone: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 6) return toast.error("A senha deve ter ao menos 6 caracteres");
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: { nome: form.nome, crp: form.crp, especialidade: form.especialidade, telefone: form.telefone },
      },
    });
    setLoading(false);
    if (error) {
      if (error.message.includes("registered")) return toast.error("Este email já está cadastrado");
      return toast.error(error.message);
    }
    toast.success("Conta criada! Verifique seu email para confirmar.");
    navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-soft p-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center"><Logo size={36} /></div>
        <Card className="shadow-elegant border-0">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Criar conta</CardTitle>
            <CardDescription>Comece a organizar sua clínica</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Nome completo *</Label>
                <Input required value={form.nome} onChange={(e) => set("nome", e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>CRP *</Label>
                  <Input required value={form.crp} onChange={(e) => set("crp", e.target.value)} placeholder="06/12345" />
                </div>
                <div className="space-y-2">
                  <Label>Telefone *</Label>
                  <Input required value={form.telefone} onChange={(e) => set("telefone", maskPhone(e.target.value))} placeholder="(11) 99999-9999" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Especialidade</Label>
                <Input value={form.especialidade} onChange={(e) => set("especialidade", e.target.value)} placeholder="Ex: Terapia Cognitivo-Comportamental" />
              </div>
              <div className="space-y-2">
                <Label>Email *</Label>
                <Input required type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Senha *</Label>
                <Input required type="password" minLength={6} value={form.password} onChange={(e) => set("password", e.target.value)} />
              </div>
              <Button type="submit" className="w-full bg-gradient-primary text-primary-foreground hover:opacity-90" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Criar conta
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Já tem conta?{" "}
                <Link to="/login" className="text-primary font-medium hover:underline">Entrar</Link>
              </p>
            </form>
          </CardContent>
        </Card>
        <p className="text-center text-xs text-muted-foreground">Dados protegidos conforme a LGPD</p>
      </div>
    </div>
  );
}
