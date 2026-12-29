import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient.js';
import { AuthService, isValidRole, toAppUser, type AuthUser } from '../services/authService.js';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  setUser: (user: AuthUser | null) => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  setUser: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const syncFromSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        const session = data.session;
        if (!session?.user) {
          setUser(null);
          return;
        }

        // Revalida o usuário no servidor Auth para impedir restauração após logout/revogação
        const { data: userCheck, error: userErr } = await supabase.auth.getUser();
        if (!active) return;
        const verifiedUser = userCheck?.user;
        if (userErr || !verifiedUser || !isValidRole(verifiedUser.app_metadata?.role)) {
          await AuthService.logout();
          if (active) setUser(null);
          return;
        }

        setUser(toAppUser(verifiedUser));
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    syncFromSession();

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'SIGNED_OUT' || !session?.user) {
        setUser(null);
        setLoading(false);
        return;
      }

      const sessionUser = session.user;
      if (isValidRole(sessionUser.app_metadata?.role)) {
        setUser(toAppUser(sessionUser));
      } else {
        AuthService.logout().finally(() => {
          if (active) setUser(null);
        });
      }
      setLoading(false);
    });

    // Impede restauração visual via bfcache ao apertar Voltar após logout
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        syncFromSession();
      }
    };
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      active = false;
      window.removeEventListener('pageshow', handlePageShow);
      subscription.subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthUser | null {
  return useContext(AuthContext).user;
}

export function useAuthState(): AuthContextValue {
  return useContext(AuthContext);
}
