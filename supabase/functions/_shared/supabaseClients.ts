import { createClient } from 'npm:@supabase/supabase-js@2';

/** Bypasses RLS. Only for writes that legitimately cross user boundaries (e.g. referral attribution). */
export function createAdminClient() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
}

/** Scoped to the caller's JWT, so auth.getUser() and any RLS-protected query reflects the real caller. */
export function createUserClient(authHeader: string) {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  });
}
