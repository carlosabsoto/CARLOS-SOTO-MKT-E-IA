-- SER MAGNETICO CONNECT | proposta isolada, NAO EXECUTAR EM PRODUCAO
-- Aplicar somente apos homologacao e aprovacao especifica.
-- Nao altera sm_tenho_acesso existente nem permissões ativas.
BEGIN;

CREATE TABLE IF NOT EXISTS public.sm_licencas_ia (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  produto text NOT NULL CHECK (produto IN ('bio-humano','dam-rapido','bio-pet','espiritos-miasmas')),
  status text NOT NULL DEFAULT 'ativa' CHECK (status IN ('ativa','suspensa','revogada')),
  inicio_em timestamptz NOT NULL,
  expira_em timestamptz NOT NULL,
  origem text NOT NULL DEFAULT 'manual',
  pedido_externo text,
  combo_ref text,
  criado_em timestamptz NOT NULL DEFAULT now(),
  alterado_em timestamptz NOT NULL DEFAULT now(),
  alterado_por uuid REFERENCES auth.users(id),
  CONSTRAINT sm_licencas_intervalo_valido CHECK (expira_em > inicio_em)
);

CREATE INDEX IF NOT EXISTS sm_licencas_ia_usuario_produto_idx
ON public.sm_licencas_ia (usuario_id, produto, status, expira_em);

-- Uma mesma compra de um produto nao pode ser creditada duas vezes.
CREATE UNIQUE INDEX IF NOT EXISTS sm_licencas_ia_pedido_produto_unique
ON public.sm_licencas_ia (origem, pedido_externo, produto)
WHERE pedido_externo IS NOT NULL;

ALTER TABLE public.sm_licencas_ia ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sm_licencas_ia FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.sm_licencas_ia TO authenticated;
DROP POLICY IF EXISTS sm_aluna_le_licencas ON public.sm_licencas_ia;
CREATE POLICY sm_aluna_le_licencas ON public.sm_licencas_ia
  FOR SELECT TO authenticated
  USING (usuario_id = (SELECT auth.uid()));

-- RPC de homologacao: nao substitui a RPC em producao nesta etapa.
CREATE OR REPLACE FUNCTION public.sm_tenho_acesso_v2(p_produto text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $fn$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.sm_recadastros r
      WHERE r.usuario_id = auth.uid() AND r.status = 'ativa'
    )
    AND EXISTS (
      SELECT 1 FROM public.sm_licencas_ia l
      WHERE l.usuario_id = auth.uid()
        AND l.produto = p_produto
        AND l.status = 'ativa'
        AND l.inicio_em <= now()
        AND now() < l.expira_em
    );
$fn$;
REVOKE ALL ON FUNCTION public.sm_tenho_acesso_v2(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sm_tenho_acesso_v2(text) TO authenticated;

COMMIT;
