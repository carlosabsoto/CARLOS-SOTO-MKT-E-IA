-- TESTE TRANSACIONAL. NÃO APLICAR SEM CONFIRMAR QUE O CLIENT ID É DO DAM.
-- Rollback completo no final; preservar os quatro plugins.
BEGIN;
INSERT INTO app_private.mcp_oauth_clients(client_id)
VALUES('b0de127c-f855-4816-94e0-99cb961aa465') ON CONFLICT DO NOTHING;
CREATE OR REPLACE FUNCTION app_private.mcp_access_token_hook(event jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  claims jsonb;
  client text;
  resource_audience text;
  approved boolean;
BEGIN
  claims := event -> 'claims';
  client := claims ->> 'client_id';

  IF client IS NULL OR client = '' THEN
    RETURN event;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM app_private.mcp_oauth_clients c WHERE c.client_id = client
  ) INTO approved;

  IF NOT approved OR claims ->> 'role' <> 'authenticated' THEN
    RETURN event;
  END IF;

  resource_audience := CASE
    WHEN client IN (
      '57a3c47e-e6b7-4126-8570-5ab868717d8d',
      'fff8928a-5eec-4104-ad9c-fe7709746bac'
    )
    THEN 'https://ser-magnetico-mcp-oficial-piloto.vercel.app/mcp-oauth'
    WHEN client IN (
      '9ea62025-ac68-4b2c-9320-f3b82d1540e5',
      '4a7759d4-db68-424c-9345-ac3349fdea23',
      'b0de127c-f855-4816-94e0-99cb961aa465'
    )
    THEN 'https://ser-magnetico-mcp-dam-piloto.vercel.app/mcp-oauth'
    WHEN client = '17ac9345-ae30-4b29-905e-917c4e3ebff1'
    THEN 'https://ser-magnetico-mcp-bio-pet-piloto.vercel.app/mcp-oauth'
    WHEN client = 'e898a0bb-3360-4cb5-95ae-5af83891b3f6'
    THEN 'https://ser-magnetico-mcp-espiritos-piloto.vercel.app/mcp-oauth'
    ELSE NULL
  END;

  IF resource_audience IS NULL THEN
    RETURN event;
  END IF;

  RETURN jsonb_set(event, '{claims,aud}', to_jsonb(resource_audience), true);
END;
$function$
;
DO $$
DECLARE dam text; human text; pet text; spirit text;
BEGIN
 SELECT app_private.mcp_access_token_hook(jsonb_build_object('claims',jsonb_build_object('client_id','b0de127c-f855-4816-94e0-99cb961aa465','role','authenticated','aud','authenticated')))#>>'{claims,aud}' INTO dam;
 IF dam <> 'https://ser-magnetico-mcp-dam-piloto.vercel.app/mcp-oauth' THEN RAISE EXCEPTION 'dam mapping failed'; END IF;
 SELECT app_private.mcp_access_token_hook(jsonb_build_object('claims',jsonb_build_object('client_id','fff8928a-5eec-4104-ad9c-fe7709746bac','role','authenticated','aud','authenticated')))#>>'{claims,aud}' INTO human;
 IF human <> 'https://ser-magnetico-mcp-oficial-piloto.vercel.app/mcp-oauth' THEN RAISE EXCEPTION 'human changed'; END IF;
 SELECT app_private.mcp_access_token_hook(jsonb_build_object('claims',jsonb_build_object('client_id','17ac9345-ae30-4b29-905e-917c4e3ebff1','role','authenticated','aud','authenticated')))#>>'{claims,aud}' INTO pet;
 IF pet <> 'https://ser-magnetico-mcp-bio-pet-piloto.vercel.app/mcp-oauth' THEN RAISE EXCEPTION 'pet changed'; END IF;
 SELECT app_private.mcp_access_token_hook(jsonb_build_object('claims',jsonb_build_object('client_id','e898a0bb-3360-4cb5-95ae-5af83891b3f6','role','authenticated','aud','authenticated')))#>>'{claims,aud}' INTO spirit;
 IF spirit <> 'https://ser-magnetico-mcp-espiritos-piloto.vercel.app/mcp-oauth' THEN RAISE EXCEPTION 'spirits changed'; END IF;
END $$;
SELECT 'PASS: DAM candidato e demais pilotos intactos; transacao revertida' AS resultado;
ROLLBACK;