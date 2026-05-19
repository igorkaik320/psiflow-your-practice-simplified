import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Construction } from "lucide-react";

export const Route = createFileRoute("/_authenticated/configuracoes")({ component: Page });

function Page() {
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-4 capitalize">configuracoes</h1>
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Construction className="h-5 w-5 text-primary" /> Em construção</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Este módulo será habilitado em seguida. A estrutura, banco de dados e segurança já estão prontos — basta pedir para eu construir esta tela.</p>
        </CardContent>
      </Card>
    </div>
  );
}
