-- SER MAGNETICO DAM: conservative single OAuth client fix 2026-12-26.
-- Shared hook protected by exact source check. Auth OAuth clients are not modified.
DO $guard$
BEGIN
 IF pg_get_functiondef('app_private.mcp_access_token_hook(jsonb)'::regprocedure)
 IS DISTINCT FROM $oldhook$CREATE OR REPLACE FUNCTION app_private.mcp_access_token_hook(event jsonb)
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
      '4a7759d4-db68-424c-9345-ac3349fdea23'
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
$oldhook$ THEN
  RAISE EXCEPTION 'HOOK_DRIFT_ABORTED';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.oauth_clients
   WHERE id='b0de127c-f855-4816-94e0-99cb961aa465'::uuid
   AND registration_type::text='dynamic' AND client_type::text='public'
   AND token_endpoint_auth_method='none' AND deleted_at IS NULL) THEN
   RAISE EXCEPTION 'OAUTH_CLIENT_INVALID_ABORTED';
 END IF;
 IF EXISTS(SELECT 1 FROM app_private.mcp_oauth_clients
 WHERE client_id='b0de127c-f855-4816-94e0-99cb961aa465') THEN
 RAISE EXCEPTION 'OAUTH_CLIENT_ALREADY_ALLOWLISTED'; END IF;
END $guard$;
INSERT INTO app_private.mcp_oauth_clients(client_id)
VALUES('b0de127c-f855-4816-94e0-99cb961aa465');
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
DO $test$
DECLARE
  item record;
  got text;
BEGIN
 FOR item IN SELECT * FROM (VALUES
 ('b0de127c-f855-4816-94e0-99cb961aa465','https://ser-magnetico-mcp-dam-piloto.vercel.app/mcp-oauth'),
 ('9ea62025-ac68-4b2c-9320-f3b82d1540e5','https://ser-magnetico-mcp-dam-piloto.vercel.app/mcp-oauth'),
 ('4a7759d4-db68-424c-9345-ac3349fdea23','https://ser-magnetico-mcp-dam-piloto.vercel.app/mcp-oauth'),
 ('57a3c47e-e6b7-4126-8570-5ab868717d8d','https://ser-magnetico-mcp-oficial-piloto.vercel.app/mcp-oauth'),
 ('fff8928a-5eec-4104-ad9c-fe7709746bac','https://ser-magnetico-mcp-oficial-piloto.vercel.app/mcp-oauth'),
 ('17ac9345-ae30-4b29-905e-917c4e3ebff1','https://ser-magnetico-mcp-bio-pet-piloto.vercel.app/mcp-oauth'),
 ('e898a0bb-3360-4cb5-95ae-5af83891b3f6','https://ser-magnetico-mcp-espiritos-piloto.vercel.app/mcp-oauth'),
 ('00000000-0000-4000-8000-000000000001','authenticated')
 ) as v(client_id,expected) LOOP
  got:=app_private.mcp_access_token_hook(
   jsonb_build_object('claims',jsonb_build_object(
    'client_id',item.client_id,'role','authenticated','aud','authenticated'
   )))#>>'{claims,aud}';
  IF got IS DISTINCT FROM item.expected THEN
    RAISE EXCEPTION 'audience_check_failed for % expected %, got %',item.client_id,item.expected,got;
  END IF;
 END LOOP;
END $test$;
