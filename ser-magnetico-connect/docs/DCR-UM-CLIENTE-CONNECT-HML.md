# One DCR client per ChatGPT MCP connection — simpler OAuth onboarding

## Verified 25 December 2026
- OpenAI's [current MCP authentication documentation](https://developers.openai.com/plugins/build/auth) states that DCR registers a client **once per MCP server connection** and reuses it, not once per student.
- Supabase OAuth Server currently has 6 dynamically registered public clients with `token_endpoint_auth_method=none` for existing Ser Magnético pilots. No registration flow had to be built manually for those.
- The private HML audience simulator now accepts `registration_type='dynamic'` or `'manual'`, while still requiring the exact client ID in the isolated `sm_connect_hml.connect_oauth_config` allowlist and `status='ativo'`.
- Rollback SQL test: unknown DCR denied, DCR allowed when allowlisted, blocked after suspension; existing Espíritos plugin audience untouched.
- Gateway env now accepts `SER_MAGNETICO_HML_CLIENT_ID` for DCR client, retaining legacy `SER_MAGNETICO_HML_STATIC_CLIENT_ID` fallback. **There is no acceptance of arbitrary DCR client IDs.**

## What changed in the plan
No need to pre-register an OAuth client in Supabase by hand **if ChatGPT's DCR handshake for the new Connect plugin works**. First create/connect the ONE private Connect MCP app, allow ChatGPT to perform DCR with the Supabase OAuth server and collect the client ID. This requires a valid MCP connection and may require authenticated Vercel access or an explicit externally accessible HML URL.

**After** the client ID exists:
1. Inspect the OAuth client in `auth.oauth_clients`: dynamic/public/none and expected redirect URI for this exact ChatGPT plugin.
2. Only that client ID may be added to the private HML connect_oauth_config; do not reuse a registered client belonging to another pilot.
3. Set preview-only Vercel `SER_MAGNETICO_HML_CLIENT_ID` to the registered ID.
4. The **production hook still does not recognize Connect**. Any audience modification in that shared hook requires a separately reviewed change to preserve all 4 official pilots.
5. The current `eduzz_fixture` mode rejects real addresses; an OAuth real-email pilot must use a separate, explicitly authorized isolated licensing model.

**State:** DCR registered for the new Connect plugin? NO. Real connection successful? NO. Existing pilots modified? NO. Simulation validated? YES.

The business model remains: one MCP client per connection with as many separately authenticated students as desired; access is ALWAYS per-user license.
