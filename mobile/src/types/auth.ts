export type Role = 'STUDENT' | 'FACULTY' | 'ADMIN';

export interface User {
  id: string;
  identifier: string; // PRN or Faculty Code
  full_name: string;
  role: Role;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  setAuth: (user: User, accessToken: string, refreshToken: string) => void;
  logout: () => void;
  restoreSession: (user: User, accessToken: string, refreshToken: string) => void;
  setLoading: (loading: boolean) => void;
}
