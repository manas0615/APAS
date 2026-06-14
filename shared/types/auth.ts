export type Role = 'STUDENT' | 'FACULTY' | 'ADMIN';

export interface User {
  id: string;
  identifier: string; // PRN or Faculty Code
  full_name: string;
  role: Role;
  force_password_change?: boolean;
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

export interface LoginRequest {
  username?: string;
  password?: string;
  identifier?: string;
}

export interface AuthResponse {
  data: {
    user: User;
    access_token: string;
    refresh_token: string;
  };
}
