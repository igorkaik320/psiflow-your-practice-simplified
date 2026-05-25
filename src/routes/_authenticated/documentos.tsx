import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FileDown, Receipt, FileText, ClipboardCheck, FileSignature } from "lucide-react";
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
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="recibo"><Receipt className="h-4 w-4 mr-1" />Recibo</TabsTrigger>
          <TabsTrigger value="declaracao"><FileText className="h-4 w-4 mr-1" />Declaração</TabsTrigger>
          <TabsTrigger value="atestado"><ClipboardCheck className="h-4 w-4 mr-1" />Atestado</TabsTrigger>
          <TabsTrigger value="relatorio"><FileSignature className="h-4 w-4 mr-1" />Relatório</TabsTrigger>
        </TabsList>

        <TabsContent value="recibo"><ReciboForm profile={profile} pacientes={pacientes} /></TabsContent>
        <TabsContent value="declaracao"><DeclaracaoForm profile={profile} pacientes={pacientes} /></TabsContent>
        <TabsContent value="atestado"><AtestadoForm profile={profile} pacientes={pacientes} /></TabsContent>
        <TabsContent value="relatorio"><RelatorioForm profile={profile} pacientes={pacientes} /></TabsContent>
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
  if (profile?.telefone || profile?.email) {
    doc.text([profile?.telefone, profile?.email].filter(Boolean).join(" · "), 105, 38, { align: "center" });
  }
  doc.setDrawColor(99, 102, 241); doc.setLineWidth(0.5);
  doc.line(20, 42, 190, 42);
}

function footer(doc: jsPDF, profile: any) {
  doc.setFontSize(9); doc.setTextColor(120);
  doc.text(`Emitido por ${profile?.nome ?? ""} via PsiFlow — ${fmtDate(new Date())}`, 105, 285, { align: "center" });
}

function renderTemplate(tpl: string, vars: Record<string, string>): string {
  const src = (tpl ?? "").replace(/\\n/g, "\n");
  return src.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ""));
}

function ReciboForm({ profile, pacientes }: any) {
  const [pacienteId, setPacienteId] = useState("");
  const [valor, setValor] = useState(0);
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [referente, setReferente] = useState("Serviços de psicoterapia");
  const [texto, setTexto] = useState("");
  const [touched, setTouched] = useState(false);

  const pac = pacientes.find((p: any) => p.id === pacienteId);
  const merged = renderTemplate(profile?.template_recibo ?? "", {
    paciente_nome: pac?.nome ?? "",
    paciente_cpf: pac?.cpf ?? "",
    paciente_cpf_inline: pac?.cpf ? `, CPF ${pac.cpf},` : "",
    valor: fmtMoney(Number(valor) || 0),
    valor_extenso: extenso(Number(valor) || 0),
    data: fmtDate(data),
    referente,
    psicologo_nome: profile?.nome ?? "",
    crp: profile?.crp ?? "",
  });
  useEffect(() => { if (!touched) setTexto(merged); }, [merged, touched]);

  const gerar = () => {
    if (!pac) return toast.error("Selecione um paciente");
    const doc = new jsPDF();
    header(doc, profile, "RECIBO");
    doc.setFontSize(11);
    const valorNum = Number(valor);
    const lines = doc.splitTextToSize(texto, 170);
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
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Texto do recibo (editável)</Label>
            <button type="button" className="text-xs text-primary hover:underline" onClick={() => { setTouched(false); setTexto(merged); }}>Restaurar modelo</button>
          </div>
          <Textarea rows={5} value={texto} onChange={(e) => { setTouched(true); setTexto(e.target.value); }} />
          <p className="text-xs text-muted-foreground">Edite o modelo padrão em <strong>Configurações → Modelos de documentos</strong>.</p>
        </div>
        <Button onClick={gerar} className="w-full bg-gradient-primary text-primary-foreground">
          <FileDown className="h-4 w-4 mr-1" />Gerar PDF
        </Button>
      </CardContent>
    </Card>
  );
}

function DeclaracaoForm({ profile, pacientes }: any) {
  const [pacienteId, setPacienteId] = useState("");
  const [texto, setTexto] = useState("");
  const [touched, setTouched] = useState(false);
  const pac = pacientes.find((p: any) => p.id === pacienteId);
  const merged = renderTemplate(profile?.template_declaracao ?? "", {
    paciente_nome: pac?.nome ?? "",
    paciente_cpf: pac?.cpf ?? "",
    paciente_cpf_inline: pac?.cpf ? ` (CPF ${pac.cpf})` : "",
    data: fmtDate(new Date()),
    psicologo_nome: profile?.nome ?? "",
    crp: profile?.crp ?? "",
  });
  useEffect(() => { if (!touched) setTexto(merged); }, [merged, touched]);

  const gerar = () => {
    if (!pac) return toast.error("Selecione um paciente");
    const doc = new jsPDF();
    header(doc, profile, "DECLARAÇÃO");
    doc.setFontSize(11);
    const lines = doc.splitTextToSize(texto, 170);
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
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Conteúdo da declaração (editável)</Label>
            <button type="button" className="text-xs text-primary hover:underline" onClick={() => { setTouched(false); setTexto(merged); }}>Restaurar modelo</button>
          </div>
          <Textarea rows={6} value={texto} onChange={(e) => { setTouched(true); setTexto(e.target.value); }} />
        </div>
        <Button onClick={gerar} className="w-full bg-gradient-primary text-primary-foreground">
          <FileDown className="h-4 w-4 mr-1" />Gerar PDF
        </Button>
      </CardContent>
    </Card>
  );
}

// ---- Valor por extenso (R$) ----
const _u = ["", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez",
  "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const _d = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const _c = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];
function ate999(n: number): string {
  if (n === 0) return "";
  if (n === 100) return "cem";
  const c = Math.floor(n / 100), d = Math.floor((n % 100) / 10), u = n % 10;
  const parts: string[] = [];
  if (c) parts.push(_c[c]);
  if (d === 1) parts.push(_u[10 + u]);
  else { if (d) parts.push(_d[d]); if (u) parts.push(_u[u]); }
  return parts.join(" e ");
}
export function extenso(n: number): string {
  if (!isFinite(n)) return "";
  const inteiros = Math.floor(n);
  const centavos = Math.round((n - inteiros) * 100);
  let txt = "";
  if (inteiros === 0) txt = "zero reais";
  else {
    const milhares = Math.floor(inteiros / 1000);
    const resto = inteiros % 1000;
    const partes: string[] = [];
    if (milhares) partes.push((milhares === 1 ? "mil" : `${ate999(milhares)} mil`));
    if (resto) partes.push(ate999(resto));
    txt = partes.join(" e ") + (inteiros === 1 ? " real" : " reais");
  }
  if (centavos) txt += ` e ${ate999(centavos)} ${centavos === 1 ? "centavo" : "centavos"}`;
  return txt;
}

function AtestadoForm({ profile, pacientes }: any) {
  const [pacienteId, setPacienteId] = useState("");
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [horaInicio, setHoraInicio] = useState("14:00");
  const [horaFim, setHoraFim] = useState("15:00");
  const [texto, setTexto] = useState("");
  const [touched, setTouched] = useState(false);
  const pac = pacientes.find((p: any) => p.id === pacienteId);
  const merged = renderTemplate(profile?.template_atestado ?? "", {
    paciente_nome: pac?.nome ?? "",
    paciente_cpf: pac?.cpf ?? "",
    paciente_cpf_inline: pac?.cpf ? `, CPF ${pac.cpf},` : "",
    data: fmtDate(data),
    hora_inicio: horaInicio,
    hora_fim: horaFim,
    psicologo_nome: profile?.nome ?? "",
    crp: profile?.crp ?? "",
  });
  useEffect(() => { if (!touched) setTexto(merged); }, [merged, touched]);

  const gerar = () => {
    if (!pac) return toast.error("Selecione um paciente");
    const doc = new jsPDF();
    header(doc, profile, "ATESTADO DE COMPARECIMENTO");
    doc.setFontSize(11);
    const lines = doc.splitTextToSize(texto, 170);
    doc.text(lines, 20, 60);
    doc.text(`${fmtDate(new Date())}`, 20, 200);
    doc.line(70, 230, 140, 230);
    doc.text(profile?.nome ?? "", 105, 238, { align: "center" });
    if (profile?.crp) doc.text(`CRP: ${profile.crp}`, 105, 244, { align: "center" });
    footer(doc, profile);
    doc.save(`atestado_${pac.nome.replace(/\s/g, "_")}_${data}.pdf`);
  };

  return (
    <Card className="shadow-soft"><CardHeader><CardTitle>Atestado de comparecimento</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2"><Label>Paciente *</Label>
          <Select value={pacienteId} onValueChange={setPacienteId}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>{pacientes.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-2"><Label>Data</Label>
            <Input type="date" value={data} onChange={(e) => setData(e.target.value)} /></div>
          <div className="space-y-2"><Label>Início</Label>
            <Input type="time" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} /></div>
          <div className="space-y-2"><Label>Fim</Label>
            <Input type="time" value={horaFim} onChange={(e) => setHoraFim(e.target.value)} /></div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Texto do atestado (editável)</Label>
            <button type="button" className="text-xs text-primary hover:underline" onClick={() => { setTouched(false); setTexto(merged); }}>Restaurar modelo</button>
          </div>
          <Textarea rows={5} value={texto} onChange={(e) => { setTouched(true); setTexto(e.target.value); }} />
        </div>
        <Button onClick={gerar} className="w-full bg-gradient-primary text-primary-foreground">
          <FileDown className="h-4 w-4 mr-1" />Gerar PDF
        </Button>
      </CardContent>
    </Card>
  );
}

function RelatorioForm({ profile, pacientes }: any) {
  const [pacienteId, setPacienteId] = useState("");
  const [finalidade, setFinalidade] = useState("Encaminhamento clínico");
  const [demanda, setDemanda] = useState("");
  const [historico, setHistorico] = useState("");
  const [avaliacao, setAvaliacao] = useState("");
  const [conclusao, setConclusao] = useState("");

  const gerar = () => {
    const pac = pacientes.find((p: any) => p.id === pacienteId);
    if (!pac) return toast.error("Selecione um paciente");
    const doc = new jsPDF();
    header(doc, profile, "RELATÓRIO PSICOLÓGICO");
    doc.setFontSize(10);
    let y = 55;
    const block = (titulo: string, corpo: string) => {
      if (!corpo.trim()) return;
      doc.setFont("helvetica", "bold"); doc.text(titulo, 20, y); y += 5;
      doc.setFont("helvetica", "normal");
      const lines = doc.splitTextToSize(corpo, 170);
      if (y + lines.length * 5 > 270) { doc.addPage(); y = 25; }
      doc.text(lines, 20, y); y += lines.length * 5 + 6;
    };
    const ident = renderTemplate(profile?.template_relatorio_identificacao ?? "Nome: {paciente_nome}\nCPF: {paciente_cpf}\nFinalidade: {finalidade}", {
      paciente_nome: pac.nome,
      paciente_cpf: pac.cpf ?? "—",
      finalidade,
      psicologo_nome: profile?.nome ?? "",
      crp: profile?.crp ?? "",
    });
    block("Identificação", ident);
    block("1. Demanda apresentada", demanda);
    block("2. Histórico clínico", historico);
    block("3. Procedimentos e avaliação", avaliacao);
    block("4. Conclusão", conclusao);
    if (y > 240) { doc.addPage(); y = 25; }
    doc.text(`${fmtDate(new Date())}`, 20, y + 10);
    doc.line(70, y + 30, 140, y + 30);
    doc.text(profile?.nome ?? "", 105, y + 38, { align: "center" });
    if (profile?.crp) doc.text(`CRP: ${profile.crp}`, 105, y + 43, { align: "center" });
    footer(doc, profile);
    doc.save(`relatorio_${pac.nome.replace(/\s/g, "_")}.pdf`);
  };

  return (
    <Card className="shadow-soft"><CardHeader><CardTitle>Relatório psicológico</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-2"><Label>Paciente *</Label>
            <Select value={pacienteId} onValueChange={setPacienteId}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>{pacientes.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2"><Label>Finalidade</Label>
            <Input value={finalidade} onChange={(e) => setFinalidade(e.target.value)} /></div>
        </div>
        <div className="space-y-2"><Label>1. Demanda apresentada</Label>
          <Textarea rows={3} value={demanda} onChange={(e) => setDemanda(e.target.value)} placeholder="Motivo da procura, queixa principal..." /></div>
        <div className="space-y-2"><Label>2. Histórico clínico</Label>
          <Textarea rows={3} value={historico} onChange={(e) => setHistorico(e.target.value)} placeholder="Antecedentes, contexto familiar e social..." /></div>
        <div className="space-y-2"><Label>3. Procedimentos e avaliação</Label>
          <Textarea rows={3} value={avaliacao} onChange={(e) => setAvaliacao(e.target.value)} placeholder="Instrumentos, técnicas, observações..." /></div>
        <div className="space-y-2"><Label>4. Conclusão</Label>
          <Textarea rows={3} value={conclusao} onChange={(e) => setConclusao(e.target.value)} placeholder="Parecer e recomendações..." /></div>
        <Button onClick={gerar} className="w-full bg-gradient-primary text-primary-foreground">
          <FileDown className="h-4 w-4 mr-1" />Gerar PDF
        </Button>
      </CardContent>
    </Card>
  );
}