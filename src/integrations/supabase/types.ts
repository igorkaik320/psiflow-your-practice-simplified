export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      agendamentos: {
        Row: {
          clinica_id: string
          created_at: string
          data_fim: string
          data_inicio: string
          duracao: number
          frequencia_recorrencia: string | null
          id: string
          modalidade: string
          observacoes: string | null
          paciente_id: string | null
          psicologo_id: string
          recorrencia_grupo: string | null
          recorrente: boolean
          status: string
          updated_at: string
          valor: number | null
        }
        Insert: {
          clinica_id: string
          created_at?: string
          data_fim: string
          data_inicio: string
          duracao?: number
          frequencia_recorrencia?: string | null
          id?: string
          modalidade?: string
          observacoes?: string | null
          paciente_id?: string | null
          psicologo_id: string
          recorrencia_grupo?: string | null
          recorrente?: boolean
          status?: string
          updated_at?: string
          valor?: number | null
        }
        Update: {
          clinica_id?: string
          created_at?: string
          data_fim?: string
          data_inicio?: string
          duracao?: number
          frequencia_recorrencia?: string | null
          id?: string
          modalidade?: string
          observacoes?: string | null
          paciente_id?: string | null
          psicologo_id?: string
          recorrencia_grupo?: string | null
          recorrente?: boolean
          status?: string
          updated_at?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "agendamentos_clinica_id_fkey"
            columns: ["clinica_id"]
            isOneToOne: false
            referencedRelation: "clinicas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      clinicas: {
        Row: {
          created_at: string
          id: string
          nome: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      evolucoes: {
        Row: {
          arquivo_url: string | null
          clinica_id: string
          conteudo: string
          created_at: string
          data_sessao: string
          duracao: number
          humor: number | null
          id: string
          intervencoes: string | null
          modalidade: string
          numero_sessao: number | null
          observacoes_proxima: string | null
          paciente_id: string
          psicologo_id: string
          tarefas: string | null
          updated_at: string
        }
        Insert: {
          arquivo_url?: string | null
          clinica_id: string
          conteudo?: string
          created_at?: string
          data_sessao: string
          duracao?: number
          humor?: number | null
          id?: string
          intervencoes?: string | null
          modalidade?: string
          numero_sessao?: number | null
          observacoes_proxima?: string | null
          paciente_id: string
          psicologo_id: string
          tarefas?: string | null
          updated_at?: string
        }
        Update: {
          arquivo_url?: string | null
          clinica_id?: string
          conteudo?: string
          created_at?: string
          data_sessao?: string
          duracao?: number
          humor?: number | null
          id?: string
          intervencoes?: string | null
          modalidade?: string
          numero_sessao?: number | null
          observacoes_proxima?: string | null
          paciente_id?: string
          psicologo_id?: string
          tarefas?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evolucoes_clinica_id_fkey"
            columns: ["clinica_id"]
            isOneToOne: false
            referencedRelation: "clinicas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evolucoes_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      lancamentos: {
        Row: {
          clinica_id: string
          created_at: string
          data_pagamento: string | null
          data_vencimento: string
          descricao: string
          forma_pagamento: string | null
          id: string
          observacoes: string | null
          paciente_id: string | null
          psicologo_id: string
          status: string
          updated_at: string
          valor: number
        }
        Insert: {
          clinica_id: string
          created_at?: string
          data_pagamento?: string | null
          data_vencimento: string
          descricao: string
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          paciente_id?: string | null
          psicologo_id: string
          status?: string
          updated_at?: string
          valor: number
        }
        Update: {
          clinica_id?: string
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string
          descricao?: string
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          paciente_id?: string | null
          psicologo_id?: string
          status?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "lancamentos_clinica_id_fkey"
            columns: ["clinica_id"]
            isOneToOne: false
            referencedRelation: "clinicas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lancamentos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      pacientes: {
        Row: {
          clinica_id: string
          como_conheceu: string | null
          convenio: string | null
          cpf: string | null
          created_at: string
          data_nascimento: string | null
          email: string | null
          endereco: string | null
          id: string
          lgpd_consentimento: boolean
          nome: string
          observacoes: string | null
          psicologo_id: string
          status: string
          telefone: string | null
          tipo_atendimento: string
          ultimo_atendimento: string | null
          updated_at: string
          valor_sessao: number | null
        }
        Insert: {
          clinica_id: string
          como_conheceu?: string | null
          convenio?: string | null
          cpf?: string | null
          created_at?: string
          data_nascimento?: string | null
          email?: string | null
          endereco?: string | null
          id?: string
          lgpd_consentimento?: boolean
          nome: string
          observacoes?: string | null
          psicologo_id: string
          status?: string
          telefone?: string | null
          tipo_atendimento?: string
          ultimo_atendimento?: string | null
          updated_at?: string
          valor_sessao?: number | null
        }
        Update: {
          clinica_id?: string
          como_conheceu?: string | null
          convenio?: string | null
          cpf?: string | null
          created_at?: string
          data_nascimento?: string | null
          email?: string | null
          endereco?: string | null
          id?: string
          lgpd_consentimento?: boolean
          nome?: string
          observacoes?: string | null
          psicologo_id?: string
          status?: string
          telefone?: string | null
          tipo_atendimento?: string
          ultimo_atendimento?: string | null
          updated_at?: string
          valor_sessao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pacientes_clinica_id_fkey"
            columns: ["clinica_id"]
            isOneToOne: false
            referencedRelation: "clinicas"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          assinatura_url: string | null
          chave_pix: string | null
          clinica_id: string
          created_at: string
          crp: string | null
          dias_atendimento: string[]
          duracao_padrao: number
          email: string | null
          endereco: string | null
          especialidade: string | null
          hora_fim: string
          hora_inicio: string
          id: string
          logo_url: string | null
          nome: string
          telefone: string | null
          template_atestado: string
          template_declaracao: string
          template_recibo: string
          template_relatorio_identificacao: string
          updated_at: string
          valor_padrao: number
        }
        Insert: {
          assinatura_url?: string | null
          chave_pix?: string | null
          clinica_id: string
          created_at?: string
          crp?: string | null
          dias_atendimento?: string[]
          duracao_padrao?: number
          email?: string | null
          endereco?: string | null
          especialidade?: string | null
          hora_fim?: string
          hora_inicio?: string
          id: string
          logo_url?: string | null
          nome?: string
          telefone?: string | null
          template_atestado?: string
          template_declaracao?: string
          template_recibo?: string
          template_relatorio_identificacao?: string
          updated_at?: string
          valor_padrao?: number
        }
        Update: {
          assinatura_url?: string | null
          chave_pix?: string | null
          clinica_id?: string
          created_at?: string
          crp?: string | null
          dias_atendimento?: string[]
          duracao_padrao?: number
          email?: string | null
          endereco?: string | null
          especialidade?: string | null
          hora_fim?: string
          hora_inicio?: string
          id?: string
          logo_url?: string | null
          nome?: string
          telefone?: string | null
          template_atestado?: string
          template_declaracao?: string
          template_recibo?: string
          template_relatorio_identificacao?: string
          updated_at?: string
          valor_padrao?: number
        }
        Relationships: [
          {
            foreignKeyName: "profiles_clinica_id_fkey"
            columns: ["clinica_id"]
            isOneToOne: false
            referencedRelation: "clinicas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_clinica_id: { Args: never; Returns: string }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
