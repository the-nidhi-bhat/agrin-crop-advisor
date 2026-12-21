import { createContext, useContext } from 'react';
import type { User } from '@supabase/supabase-js';

export interface AuthResult {
  confirmationRequired?: boolean;
  error: string | null;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  pendingRecovery: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string, name?: string) => Promise<AuthResult>;
  signOutFailed?: boolean;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  updatePassword: (password: string) => Promise<AuthResult>;
  signedOut: boolean;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  pendingRecovery: false,
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null }),
  signOut: async () => {},
  requestPasswordReset: async () => ({ error: null }),
  updatePassword: async () => ({ error: null }),
  signedOut: false,
});

export function useAuth() {
  return useContext(AuthContext);
}
