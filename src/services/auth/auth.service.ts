import { supabase } from '@/services/supabase/client';

export async function signUpWithEmail(email: string, password: string, fullName: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      // Matches the app's URI scheme (see app.json) and the project's Auth
      // redirect allow list — only exercised once email confirmation is
      // re-enabled with real SMTP (see mailer_autoconfirm in Supabase Auth
      // config, currently true for development).
      emailRedirectTo: 'jackaicoach://',
    },
  });
  if (error) throw error;
  return data;
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
}
