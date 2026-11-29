import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import type { User, Role } from '@/types';
import {
  authenticate,
  findUserById,
  isAdmin,
  can,
  restoreSupabaseSession,
  type Permission,
} from '@/services/auth';
import { supabase } from '@/lib/supabase';
import { syncLocalCacheToCloud } from '@/services/supabaseSync';

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User | null>;
  logout: () => void;
  refreshUserProfile: (userId: string) => void;
  isAdmin: () => boolean;
  can: (permission: Permission) => boolean;
  role: Role | null;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        const cloudUser = await restoreSupabaseSession();
        if (active && cloudUser) setUser(cloudUser);
      } catch (error) {
        console.error('Unable to restore the Supabase authentication session.', error);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      void restoreSupabaseSession()
        .then((cloudUser) => {
          if (cloudUser) {
            setUser(cloudUser);
            return;
          }
          return syncLocalCacheToCloud();
        })
        .catch((error: unknown) => {
          console.error('Unable to synchronize local changes after reconnecting.', error);
        });
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<User | null> => {
    const found = await authenticate(email, password);
    if (found) setUser(found);
    return found;
  }, []);

  const refreshUserProfile = useCallback((userId: string) => {
    const updatedUser = findUserById(userId);
    if (!updatedUser) return;
    setUser((currentUser) => {
      if (currentUser?.id !== userId) return currentUser;
      return updatedUser;
    });
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    if (supabase) {
      void supabase.auth.signOut().then(({ error }) => {
        if (error) console.error('Unable to sign out from Supabase.', error);
      });
    }
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
    refreshUserProfile,
    isAdmin: () => isAdmin(user?.role ?? null),
    can: (permission: Permission) => can(user?.role ?? null, permission),
    role: user?.role ?? null,
  }), [user, isLoading, login, logout, refreshUserProfile]);

  return createElement(AuthContext.Provider, { value }, children);
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
