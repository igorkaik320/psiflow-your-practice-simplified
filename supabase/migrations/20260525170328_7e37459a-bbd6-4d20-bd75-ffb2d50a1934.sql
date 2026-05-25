
-- 1) Tabela clinicas
CREATE TABLE public.clinicas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL DEFAULT 'Minha clínica',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.clinicas ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg_clinicas_updated BEFORE UPDATE ON public.clinicas
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2) clinica_id em profiles + colunas de templates de documentos
ALTER TABLE public.profiles
  ADD COLUMN clinica_id uuid REFERENCES public.clinicas(id) ON DELETE SET NULL,
  ADD COLUMN template_recibo text NOT NULL DEFAULT 'Recebi de {paciente_nome}{paciente_cpf_inline}, a quantia de {valor} ({valor_extenso}), referente a {referente}, prestados em {data}.',
  ADD COLUMN template_declaracao text NOT NULL DEFAULT 'Declaro para os devidos fins que {paciente_nome}{paciente_cpf_inline} está em atendimento psicoterápico nesta clínica, com frequência regular.',
  ADD COLUMN template_atestado text NOT NULL DEFAULT 'Atesto, para os devidos fins, que {paciente_nome}{paciente_cpf_inline} compareceu a esta clínica para atendimento psicológico no dia {data}, no horário das {hora_inicio} às {hora_fim}.',
  ADD COLUMN template_relatorio_identificacao text NOT NULL DEFAULT 'Nome: {paciente_nome}\nCPF: {paciente_cpf}\nFinalidade: {finalidade}';

-- 3) clinica_id nas demais tabelas
ALTER TABLE public.pacientes     ADD COLUMN clinica_id uuid REFERENCES public.clinicas(id) ON DELETE CASCADE;
ALTER TABLE public.agendamentos  ADD COLUMN clinica_id uuid REFERENCES public.clinicas(id) ON DELETE CASCADE;
ALTER TABLE public.evolucoes     ADD COLUMN clinica_id uuid REFERENCES public.clinicas(id) ON DELETE CASCADE;
ALTER TABLE public.lancamentos   ADD COLUMN clinica_id uuid REFERENCES public.clinicas(id) ON DELETE CASCADE;

-- 4) Backfill: cria uma clínica para cada profile existente
DO $$
DECLARE r RECORD; new_cid uuid;
BEGIN
  FOR r IN SELECT id, nome FROM public.profiles WHERE clinica_id IS NULL LOOP
    INSERT INTO public.clinicas (nome) VALUES (COALESCE(NULLIF(r.nome,''),'Minha clínica')) RETURNING id INTO new_cid;
    UPDATE public.profiles SET clinica_id = new_cid WHERE id = r.id;
    UPDATE public.pacientes    SET clinica_id = new_cid WHERE psicologo_id = r.id;
    UPDATE public.agendamentos SET clinica_id = new_cid WHERE psicologo_id = r.id;
    UPDATE public.evolucoes    SET clinica_id = new_cid WHERE psicologo_id = r.id;
    UPDATE public.lancamentos  SET clinica_id = new_cid WHERE psicologo_id = r.id;
  END LOOP;
END $$;

-- Tornar clinica_id obrigatório
ALTER TABLE public.profiles     ALTER COLUMN clinica_id SET NOT NULL;
ALTER TABLE public.pacientes    ALTER COLUMN clinica_id SET NOT NULL;
ALTER TABLE public.agendamentos ALTER COLUMN clinica_id SET NOT NULL;
ALTER TABLE public.evolucoes    ALTER COLUMN clinica_id SET NOT NULL;
ALTER TABLE public.lancamentos  ALTER COLUMN clinica_id SET NOT NULL;

-- 5) Security definer function: clínica do usuário corrente
CREATE OR REPLACE FUNCTION public.current_clinica_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT clinica_id FROM public.profiles WHERE id = auth.uid()
$$;

-- 6) Atualizar handle_new_user para criar clínica
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE new_cid uuid;
BEGIN
  INSERT INTO public.clinicas (nome)
  VALUES (COALESCE(NULLIF(NEW.raw_user_meta_data->>'clinica_nome',''), NULLIF(NEW.raw_user_meta_data->>'nome',''), 'Minha clínica'))
  RETURNING id INTO new_cid;

  INSERT INTO public.profiles (id, clinica_id, nome, crp, especialidade, telefone, email)
  VALUES (
    NEW.id,
    new_cid,
    COALESCE(NEW.raw_user_meta_data->>'nome', ''),
    COALESCE(NEW.raw_user_meta_data->>'crp', ''),
    COALESCE(NEW.raw_user_meta_data->>'especialidade', ''),
    COALESCE(NEW.raw_user_meta_data->>'telefone', ''),
    NEW.email
  );
  RETURN NEW;
END;
$$;

-- Garantir trigger em auth.users (caso não exista)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7) Trigger para auto-preencher clinica_id em todas as tabelas
CREATE OR REPLACE FUNCTION public.set_clinica_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.clinica_id IS NULL THEN
    NEW.clinica_id := public.current_clinica_id();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_set_clinica_pacientes    BEFORE INSERT ON public.pacientes    FOR EACH ROW EXECUTE FUNCTION public.set_clinica_id();
CREATE TRIGGER trg_set_clinica_agendamentos BEFORE INSERT ON public.agendamentos FOR EACH ROW EXECUTE FUNCTION public.set_clinica_id();
CREATE TRIGGER trg_set_clinica_evolucoes    BEFORE INSERT ON public.evolucoes    FOR EACH ROW EXECUTE FUNCTION public.set_clinica_id();
CREATE TRIGGER trg_set_clinica_lancamentos  BEFORE INSERT ON public.lancamentos  FOR EACH ROW EXECUTE FUNCTION public.set_clinica_id();

-- 8) RLS: substituir policies para escopo por clínica
DROP POLICY IF EXISTS "Owner all pacientes"    ON public.pacientes;
DROP POLICY IF EXISTS "Owner all agendamentos" ON public.agendamentos;
DROP POLICY IF EXISTS "Owner all evolucoes"    ON public.evolucoes;
DROP POLICY IF EXISTS "Owner all lancamentos"  ON public.lancamentos;

CREATE POLICY "Clinic access pacientes"    ON public.pacientes    FOR ALL TO authenticated
  USING (clinica_id = public.current_clinica_id()) WITH CHECK (clinica_id = public.current_clinica_id());
CREATE POLICY "Clinic access agendamentos" ON public.agendamentos FOR ALL TO authenticated
  USING (clinica_id = public.current_clinica_id()) WITH CHECK (clinica_id = public.current_clinica_id());
CREATE POLICY "Clinic access evolucoes"    ON public.evolucoes    FOR ALL TO authenticated
  USING (clinica_id = public.current_clinica_id()) WITH CHECK (clinica_id = public.current_clinica_id());
CREATE POLICY "Clinic access lancamentos"  ON public.lancamentos  FOR ALL TO authenticated
  USING (clinica_id = public.current_clinica_id()) WITH CHECK (clinica_id = public.current_clinica_id());

-- 9) RLS clinicas: membros podem ver/editar a própria clínica
CREATE POLICY "View own clinica"   ON public.clinicas FOR SELECT TO authenticated
  USING (id = public.current_clinica_id());
CREATE POLICY "Update own clinica" ON public.clinicas FOR UPDATE TO authenticated
  USING (id = public.current_clinica_id());

-- Índices
CREATE INDEX IF NOT EXISTS idx_pacientes_clinica    ON public.pacientes(clinica_id);
CREATE INDEX IF NOT EXISTS idx_agendamentos_clinica ON public.agendamentos(clinica_id);
CREATE INDEX IF NOT EXISTS idx_evolucoes_clinica    ON public.evolucoes(clinica_id);
CREATE INDEX IF NOT EXISTS idx_lancamentos_clinica  ON public.lancamentos(clinica_id);
