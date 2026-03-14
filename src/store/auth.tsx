import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { AppUser, UserRole } from '../types';

const AUTH_USER_KEY = '@sda_hymnal_auth_user';
const USERS_KEY = '@sda_hymnal_users';

interface AuthContextType {
  user: AppUser | null;
  users: AppUser[];
  isLoading: boolean;
  signUp: (displayName: string, email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  isPowerUser: boolean;
  setUserRole: (userId: string, role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  users: [],
  isLoading: true,
  signUp: async () => {},
  signIn: async () => {},
  signOut: async () => {},
  isPowerUser: false,
  setUserRole: async () => {},
});

/**
 * Local-first auth provider.
 * Stores users and credentials in AsyncStorage.
 * For a production app this would be backed by a real auth service.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [storedUser, storedUsers] = await Promise.all([
          AsyncStorage.getItem(AUTH_USER_KEY),
          AsyncStorage.getItem(USERS_KEY),
        ]);
        if (storedUsers) setUsers(JSON.parse(storedUsers));
        if (storedUser) setUser(JSON.parse(storedUser));
      } catch (e) {
        console.warn('Failed to load auth state:', e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const persistUsers = useCallback(async (u: AppUser[]) => {
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(u));
  }, []);

  const signUp = useCallback(async (displayName: string, email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    const existing = users.find(u => u.email === normalized);
    if (existing) throw new Error('An account with this email already exists.');

    // First user is automatically a power user
    const role: UserRole = users.length === 0 ? 'power' : 'regular';

    const newUser: AppUser = {
      id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      displayName: displayName.trim(),
      email: normalized,
      role,
      createdAt: Date.now(),
    };

    // Store password hash (simple for local-first — not production secure)
    await AsyncStorage.setItem(`@sda_hymnal_pwd_${normalized}`, password);

    const updatedUsers = [...users, newUser];
    setUsers(updatedUsers);
    setUser(newUser);
    await persistUsers(updatedUsers);
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(newUser));
  }, [users, persistUsers]);

  const signIn = useCallback(async (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    const found = users.find(u => u.email === normalized);
    if (!found) throw new Error('No account found with this email.');

    const storedPwd = await AsyncStorage.getItem(`@sda_hymnal_pwd_${normalized}`);
    if (storedPwd !== password) throw new Error('Incorrect password.');

    setUser(found);
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(found));
  }, [users]);

  const signOut = useCallback(async () => {
    setUser(null);
    await AsyncStorage.removeItem(AUTH_USER_KEY);
  }, []);

  const setUserRole = useCallback(async (userId: string, role: UserRole) => {
    const updated = users.map(u =>
      u.id === userId ? { ...u, role } : u
    );
    setUsers(updated);
    await persistUsers(updated);

    // If the current user's role changed, update it
    if (user?.id === userId) {
      const updatedUser = { ...user, role };
      setUser(updatedUser);
      await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(updatedUser));
    }
  }, [users, user, persistUsers]);

  const isPowerUser = user?.role === 'power';

  return (
    <AuthContext.Provider
      value={{ user, users, isLoading, signUp, signIn, signOut, isPowerUser, setUserRole }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
