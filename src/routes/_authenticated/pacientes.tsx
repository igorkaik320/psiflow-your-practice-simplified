import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, Search, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { initials, calcAge, fmtDate } from "@/lib/format";
import { PacienteFormDialog } from "@/components/psiflow/PacienteFormDialog";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/pacientes")({ component: PacientesPage });

function PacientesPage() {
  const [list, setList] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("todos");
  const [open, setOpen] = useState(false);
  const [editPaciente, setEditPaciente] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("pacientes").select("*").order("nome");
    setLoading(false);
    if (error) return toast.error(error.message);
    setList(data ?? []);
  };
  useEffect(() => { load(); }, []);

  const filtered = list.filter((p) =>
    (status === "todos" || p.status === status) &&
    p.nome.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Pacientes</h1>
        <Button onClick={() => setOpen(true)} className="bg-gradient-primary text-primary-foreground">
          <Plus className="h-4 w-4 mr-1" /> Novo paciente
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por nome..." className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os status</SelectItem>
            <SelectItem value="ativo">Ativo</SelectItem>
            <SelectItem value="inativo">Inativo</SelectItem>
            <SelectItem value="espera">Em espera</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="text-left p-3 font-medium">Paciente</th>
                <th className="text-left p-3 font-medium hidden md:table-cell">Idade</th>
                <th className="text-left p-3 font-medium hidden md:table-cell">Telefone</th>
                <th className="text-left p-3 font-medium hidden lg:table-cell">Último atendimento</th>
                <th className="text-left p-3 font-medium">Status</th>
                <th className="text-left p-3 font-medium w-10"></th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Carregando...</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">Nenhum paciente encontrado.</td></tr>
              )}
              {filtered.map((p) => (
                <tr key={p.id} className="border-t hover:bg-accent/30 transition-colors">
                  <td className="p-3">
                    <Link to="/pacientes/$id" params={{ id: p.id }} className="flex items-center gap-3 group">
                      <Avatar className="h-9 w-9"><AvatarFallback className="bg-secondary text-secondary-foreground text-xs">{initials(p.nome)}</AvatarFallback></Avatar>
                      <span className="font-medium group-hover:text-primary">{p.nome}</span>
                    </Link>
                  </td>
                  <td className="p-3 hidden md:table-cell">{calcAge(p.data_nascimento) ?? "—"}</td>
                  <td className="p-3 hidden md:table-cell">{p.telefone || "—"}</td>
                  <td className="p-3 hidden lg:table-cell">{fmtDate(p.ultimo_atendimento)}</td>
                  <td className="p-3">
                    <Badge variant={p.status === "ativo" ? "default" : "secondary"} className={p.status === "ativo" ? "bg-success text-success-foreground" : ""}>
                      {p.status}
                    </Badge>
                  </td>
                  <td className="p-3">
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); setEditPaciente(p); }}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <PacienteFormDialog open={open} onOpenChange={setOpen} onSaved={load} />
      <PacienteFormDialog open={!!editPaciente} onOpenChange={(o) => { if (!o) setEditPaciente(null); }} onSaved={load} paciente={editPaciente} />
    </div>
  );
}
