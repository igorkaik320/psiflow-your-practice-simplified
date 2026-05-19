# PsiFlow — Plano de Construção

Plataforma SaaS para psicólogos autônomos: pacientes, prontuário, agenda, financeiro, documentos. Stack: TanStack Start + React + Tailwind + shadcn/ui + Lovable Cloud (Supabase).

## Fase 1 — Fundação
1. **Ativar Lovable Cloud** (Auth + Postgres + Storage)
2. **Design system** (`src/styles.css`): paleta índigo/violeta em oklch, fonte Inter, tokens semânticos, variantes shadcn customizadas
3. **Schema do banco** via migração:
   - `profiles`, `pacientes`, `evolucoes`, `agendamentos`, `lancamentos`
   - RLS em todas: `psicologo_id = auth.uid()`
   - Trigger `handle_new_user` cria profile no signup
   - Buckets storage: `avatars`, `assinaturas`, `evolucoes-anexos`
4. **Auth**: `/login`, `/signup`, `/forgot-password`, `/reset-password` (email+senha, cadastro com nome/CRP/especialidade/telefone)
5. **Layout autenticado** `_authenticated.tsx` + sidebar shadcn recolhível com 7 itens

## Fase 2 — Módulos principais
6. **Dashboard** (`/`): 4 cards (pacientes ativos, sessões/mês, receita/mês, próximas), gráfico recharts (sessões por semana), lista próximas 5 do dia
7. **Pacientes** (`/pacientes` + `/pacientes/$id`): tabela com busca/filtro, modal cadastro completo (todos campos + checkbox LGPD obrigatório), perfil com abas (Dados / Histórico / Anamnese / Documentos), exportar/anonimizar
8. **Prontuário** (`/prontuario`): lista filtrável de evoluções, formulário (paciente, data, modalidade, duração, conteúdo, intervenções, tarefas, observações, humor 1-5 com emojis, upload anexo), número auto-incrementado, view de leitura + PDF
9. **Agenda** (`/agenda`): visualização Semana/Dia/Lista, grade 07-22h, cores por status, modal de agendamento (com recorrência semanal/quinzenal/mensal), ações rápidas (realizado, falta, cancelar, abrir prontuário)
10. **Financeiro** (`/financeiro`): 4 cards resumo, tabela lançamentos com filtros, modal novo lançamento, gerador de texto PIX para WhatsApp, gráfico linha 6 meses, exportar relatório PDF
11. **Documentos** (`/documentos`): 4 geradores (Declaração Comparecimento, Encaminhamento, Atestado, Contrato), preview + download PDF + copiar texto, usando dados do profile
12. **Configurações** (`/configuracoes`): abas (Profissional, Personalização, Segurança); upload logo/assinatura, chave PIX, durações/valores/horários padrão, alterar senha/email

## Fase 3 — Polimento
13. Toasts (sonner), confirmações de exclusão (AlertDialog), loading states, validação zod em todos os forms, máscaras (telefone/CPF/moeda)
14. Rodapé LGPD discreto, responsividade mobile, SEO básico por rota

## Detalhes técnicos
- Server functions (`createServerFn` + `requireSupabaseAuth`) para CRUD; admin client somente em hooks server-only se necessário
- PDFs gerados client-side com `jspdf` + `jspdf-autotable`
- Gráficos com `recharts` (já incluso via shadcn/ui chart)
- Form state com `react-hook-form` + `zod`
- Tabelas com `@tanstack/react-table`

## Escopo desta primeira entrega
Vou entregar tudo numa única passagem grande — auth funcional, todas as 7 telas com CRUD completo, RLS, geração de PDFs e responsividade. Será uma versão MVP sólida; ajustes finos de UX virão em iterações seguintes conforme uso.