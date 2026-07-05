import { useMutation } from '@tanstack/react-query';

import { sendPasswordReset, signInWithEmail, signOut, signUpWithEmail } from '@/services/auth/auth.service';

export function useSignUp() {
  return useMutation({
    mutationFn: ({ email, password, fullName }: { email: string; password: string; fullName: string }) =>
      signUpWithEmail(email, password, fullName),
  });
}

export function useSignIn() {
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      signInWithEmail(email, password),
  });
}

export function useSignOut() {
  return useMutation({
    mutationFn: signOut,
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: ({ email }: { email: string }) => sendPasswordReset(email),
  });
}
