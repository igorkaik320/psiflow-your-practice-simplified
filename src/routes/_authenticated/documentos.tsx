import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FileDown, Receipt, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { fmtDate, fmtMoney } from "@/lib/format";
import jsPDF from "jspdf";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/documentos")({ component: Page });

function Page() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [pacientes, setPacientes] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => setProfile(data));
    supabase.from("pacientes").select("id, nome, cpf").order("nome").then(({ data }) => setPacientes(data ?? []));
  }, [user]);

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold">Documentos</h1>
      <p className="text-muted-foreground text-sm">Gere recibos e declarações em PDF para seus pacientes.</p>

      <Tabs defaultValue="recibo">
        <TabsList>
          <TabsTrigger value="recibo"><Receipt className="h-4 w-4 mr-1" />Recibo</TabsTrigger>
          <TabsTrigger value="declaracao"><FileText className="h-4 w-4 mr-1" />Declaração</TabsTrigger>
        </TabsList>

        <TabsContent value="recibo"><ReciboForm profile={profile} pacientes={pacientes} /></TabsContent>
        <TabsContent value="declaracao"><DeclaracaoForm profile={profile} pacientes={pacientes} /></TabsContent>
      </Tabs>
    </div>
  );
}

function header(doc: jsPDF, profile: any, title: string) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18); doc.setTextColor(99, 102, 241);
  doc.text(title, 105, 20, { align: "center" });
  doc.setTextColor(0, 0, 0); doc.setFontSize(10); doc.setFont("helvetica", "normal");
  doc.text(profile?.nome ?? "", 105, 28, { align: "center" });
  if (profile?.crp) doc.text(`CRP: ${profile.crp}`, 105, 33, { align: "center" });
  doc.setDrawColor(99, 102, 241); doc.setLineWidth(0.5);
  doc.line(20, 40, 190, 40);
}

function footer(doc: jsPDF, profile: any) {
  doc.setFontSize(9); doc.setTextColor(120);
  doc.text(`Emitido por ${profile?.nome ?? ""} via PsiFlow — ${fmtDate(new Date())}`, 105, 285, { align: "center" });
}

function ReciboForm({ profile, pacientes }: any) {
  const [pacienteId, setPacienteId] = useState("");
  const [valor, setValor] = useState(0);
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [referente, setReferente] = useState("Serviços de psicoterapia");

  const gerar = () => {
    const pac = pacientes.find((p: any) => p.id === pacienteId);
    if (!pac) return toast.error("Selecione um paciente");
    const doc = new jsPDF();
    header(doc, profile, "RECIBO");
    doc.setFontSize(11);
    const valorNum = Number(valor);
    const txt = `Recebi de ${pac.nome}${pac.cpf ? `, CPF ${pac.cpf},` : ""} a quantia de ${fmtMoney(valorNum)} (${extenso(valorNum)}), referente a ${referente}, prestados em ${fmtDate(data)}.`;
    const lines = doc.splitTextToSize(txt, 170);
    doc.text(lines, 20, 60);
    doc.text(`Valor: ${fmtMoney(valorNum)}`, 20, 100);
    doc.text(`Data: ${fmtDate(data)}`, 20, 110);
    doc.line(70, 200, 140, 200);
    doc.text(profile?.nome ?? "", 105, 208, { align: "center" });
    if (profile?.crp) doc.text(`CRP: ${profile.crp}`, 105, 214, { align: "center" });
    footer(doc, profile);
    doc.save(`recibo_${pac.nome.replace(/\s/g, "_")}_${data}.pdf`);
  };

  return (
    <Card className="shadow-soft"><CardHeader><CardTitle>Recibo de pagamento</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2"><Label>Paciente *</Label>
          <Select value={pacienteId} onValueChange={setPacienteId}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>{pacientes.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2"><Label>Valor (R$)</Label>
            <Input type="number" step="0.01" value={valor} onChange={(e) => setValor(Number(e.target.value))} /></div>
          <div className="space-y-2"><Label>Data</Label>
            <Input type="date" value={data} onChange={(e) => setData(e.target.value)} /></div>
        </div>
        <div className="space-y-2"><Label>Referente a</Label>
          <Input value={referente} onChange={(e) => setReferente(e.target.value)} /></div>
        <Button onClick={gerar} className="w-full bg-gradient-primary text-primary-foreground">
          <FileDown className="h-4 w-4 mr-1" />Gerar PDF
        </Button>
      </CardContent>
    </Card>
  );
}

function DeclaracaoForm({ profile, pacientes }: any) {
  const [pacienteId, setPacienteId] = useState("");
  const [texto, setTexto] = useState("Declaro para os devidos fins que o paciente está em atendimento psicoterápico nesta clínica desde [data], com frequência semanal.");

  const gerar = () => {
    const pac = pacientes.find((p: any) => p.id === pacienteId);
    if (!pac) return toast.error("Selecione um paciente");
    const doc = new jsPDF();
    header(doc, profile, "DECLARAÇÃO");
    doc.setFontSize(11);
    const intro = `Eu, ${profile?.nome ?? "—"}${profile?.crp ? `, CRP ${profile.crp}` : ""}, declaro que ${pac.nome}${pac.cpf ? ` (CPF ${pac.cpf})` : ""}`;
    const lines = doc.splitTextToSize(`${intro} ${texto.replace(/^Declaro.*?que( o paciente)?/i, "").trim()}`, 170);
    doc.text(lines, 20, 60);
    doc.text(`${fmtDate(new Date())}`, 20, 200);
    doc.line(70, 230, 140, 230);
    doc.text(profile?.nome ?? "", 105, 238, { align: "center" });
    if (profile?.crp) doc.text(`CRP: ${profile.crp}`, 105, 244, { align: "center" });
    footer(doc, profile);
    doc.save(`declaracao_${pac.nome.replace(/\s/g, "_")}.pdf`);
  };

  return (
    <Card className="shadow-soft"><CardHeader><CardTitle>Declaração de comparecimento</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2"><Label>Paciente *</Label>
          <Select value={pacienteId} onValueChange={setPacienteId}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>{pacientes.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-2"><Label>Conteúdo da declaração</Label>
          <Textarea rows={6} value={texto} onChange={(e) => setTexto(e.target.value)} /></div>
        <Button onClick={gerar} className="w-full bg-gradient-primary text-primary-foreground">
          <FileDown className="h-4 w-4 mr-1" />Gerar PDF
        </Button>
      </CardContent>
    </Card>
  );
}

function extenso(_n: number) { return "valor por extenso"; } // simplificado