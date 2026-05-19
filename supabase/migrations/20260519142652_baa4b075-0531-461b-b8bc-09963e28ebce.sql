
-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL DEFAULT '',
  crp TEXT DEFAULT '',
  especialidade TEXT DEFAULT '',
  telefone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  endereco TEXT DEFAULT '',
  chave_pix TEXT DEFAULT '',
  logo_url TEXT,
  assinatura_url TEXT,
  duracao_padrao INTEGER NOT NULL DEFAULT 50,
  valor_padrao NUMERIC(10,2) NOT NULL DEFAULT 0,
  hora_inicio TIME NOT NULL DEFAULT '08:00',
  hora_fim TIME NOT NULL DEFAULT '20:00',
  dias_atendimento TEXT[] NOT NULL DEFAULT ARRAY['seg','ter','qua','qui','sex'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Pacientes
CREATE TABLE public.pacientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  psicologo_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  data_nascimento DATE,
  cpf TEXT,
  telefone TEXT,
  email TEXT,
  endereco TEXT,
  como_conheceu TEXT,
  tipo_atendimento TEXT NOT NULL DEFAULT 'particular',
  convenio TEXT,
  valor_sessao NUMERIC(10,2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ativo',
  observacoes TEXT,
  lgpd_consentimento BOOLEAN NOT NULL DEFAULT false,
  ultimo_atendimento DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_pacientes_psicologo ON public.pacientes(psicologo_id);

-- Evoluções
CREATE TABLE public.evolucoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  psicologo_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  paciente_id UUID NOT NULL REFERENCES public.pacientes(id) ON DELETE CASCADE,
  data_sessao TIMESTAMPTZ NOT NULL,
  numero_sessao INTEGER,
  modalidade TEXT NOT NULL DEFAULT 'presencial',
  duracao INTEGER NOT NULL DEFAULT 50,
  conteudo TEXT NOT NULL DEFAULT '',
  intervencoes TEXT,
  tarefas TEXT,
  observacoes_proxima TEXT,
  humor INTEGER CHECK (humor BETWEEN 1 AND 5),
  arquivo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_evolucoes_psicologo ON public.evolucoes(psicologo_id);
CREATE INDEX idx_evolucoes_paciente ON public.evolucoes(paciente_id);

-- Agendamentos
CREATE TABLE public.agendamentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  psicologo_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  paciente_id UUID REFERENCES public.pacientes(id) ON DELETE SET NULL,
  data_inicio TIMESTAMPTZ NOT NULL,
  data_fim TIMESTAMPTZ NOT NULL,
  duracao INTEGER NOT NULL DEFAULT 50,
  modalidade TEXT NOT NULL DEFAULT 'presencial',
  status TEXT NOT NULL DEFAULT 'agendado',
  valor NUMERIC(10,2) DEFAULT 0,
  observacoes TEXT,
  recorrente BOOLEAN NOT NULL DEFAULT false,
  frequencia_recorrencia TEXT,
  recorrencia_grupo UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_agendamentos_psicologo ON public.agendamentos(psicologo_id);
CREATE INDEX idx_agendamentos_data ON public.agendamentos(data_inicio);

-- Lançamentos financeiros
CREATE TABLE public.lancamentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  psicologo_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  paciente_id UUID REFERENCES public.pacientes(id) ON DELETE SET NULL,
  descricao TEXT NOT NULL,
  valor NUMERIC(10,2) NOT NULL,
  data_vencimento DATE NOT NULL,
  data_pagamento DATE,
  forma_pagamento TEXT,
  status TEXT NOT NULL DEFAULT 'pendente',
  observacoes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_lancamentos_psicologo ON public.lancamentos(psicologo_id);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pacientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evolucoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agendamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lancamentos ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- Generic owner policies for other tables
CREATE POLICY "Owner all pacientes" ON public.pacientes FOR ALL TO authenticated USING (auth.uid() = psicologo_id) WITH CHECK (auth.uid() = psicologo_id);
CREATE POLICY "Owner all evolucoes" ON public.evolucoes FOR ALL TO authenticated USING (auth.uid() = psicologo_id) WITH CHECK (auth.uid() = psicologo_id);
CREATE POLICY "Owner all agendamentos" ON public.agendamentos FOR ALL TO authenticated USING (auth.uid() = psicologo_id) WITH CHECK (auth.uid() = psicologo_id);
CREATE POLICY "Owner all lancamentos" ON public.lancamentos FOR ALL TO authenticated USING (auth.uid() = psicologo_id) WITH CHECK (auth.uid() = psicologo_id);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_pacientes_updated BEFORE UPDATE ON public.pacientes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_evolucoes_updated BEFORE UPDATE ON public.evolucoes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_agendamentos_updated BEFORE UPDATE ON public.agendamentos FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_lancamentos_updated BEFORE UPDATE ON public.lancamentos FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, crp, especialidade, telefone, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', ''),
    COALESCE(NEW.raw_user_meta_data->>'crp', ''),
    COALESCE(NEW.raw_user_meta_data->>'especialidade', ''),
    COALESCE(NEW.raw_user_meta_data->>'telefone', ''),
    NEW.email
  );
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES
  ('avatars', 'avatars', true),
  ('assinaturas', 'assinaturas', true),
  ('anexos', 'anexos', false);

-- Storage policies
CREATE POLICY "Public read avatars" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Users upload own avatar" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users update own avatar" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own avatar" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Public read assinaturas" ON storage.objects FOR SELECT USING (bucket_id = 'assinaturas');
CREATE POLICY "Users upload own assinatura" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'assinaturas' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users update own assinatura" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'assinaturas' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users read own anexos" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'anexos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users upload own anexos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'anexos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own anexos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'anexos' AND auth.uid()::text = (storage.foldername(name))[1]);
