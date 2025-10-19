import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiResponse, ApiListResponse } from '../types/backend.types';

// User interface for auth
export interface BackendUser {
  id: string;
  email: string;
  name?: string;
  surname?: string;
  phone_number?: string;
  created_at?: string;
  [key: string]: unknown;
}

// Generic client interface
export interface BackendClient {
  [key: string]: unknown;
}

// Query builder function type
export type QueryBuilderFunction<T = any> = (query: any) => any;

// Auth response interface
export interface AuthResponse {
  user: BackendUser | null;
  error?: unknown;
  session?: {
    access_token: string;
    refresh_token: string;
    [key: string]: unknown;
  };
}

// Backend-agnostic contract that current SupabaseService already fulfills.
// Using Supabase* response types for now to avoid breaking existing code.
export interface IBackendService {
  // Low-level
  readonly client: BackendClient;
  from(table: string): unknown;
  query<T>(table: string, queryBuilder: QueryBuilderFunction): Promise<ApiListResponse<T>>;
  rpc<T = unknown>(fnName: string, args?: Record<string, unknown>): Promise<ApiResponse<T>>;

  // Generic CRUD
  getAll<T>(table: string, select?: string): Promise<ApiListResponse<T>>;
  getById<T>(table: string, id: string | number, select?: string): Promise<ApiResponse<T>>;
  insert<T>(table: string, entity: Partial<T>): Promise<ApiResponse<T>>;
  update<T>(table: string, id: string | number, updates: Partial<T>): Promise<ApiResponse<T>>;
  delete(table: string, id: string | number): Promise<ApiResponse<null>>;
  // Filtered mutations (for cases without a single id)
  updateWhere<T>(table: string, match: Record<string, unknown>, updates: Partial<T>): Promise<ApiResponse<T>>;
  deleteWhere(table: string, match: Record<string, unknown>): Promise<ApiResponse<null>>;

  // Auth
  readonly user$: Observable<BackendUser | null>;
  isGuestUser(): boolean;
  ensureUser(): Promise<{ user: BackendUser | null }>;
  getCurrentUser(): Promise<BackendUser | null>;
  refreshUser(): Promise<void>;

  signUp(email: string, password: string, name?: string, surname?: string, phone_number?: string): Promise<AuthResponse>;
  signIn(email: string, password: string): Promise<AuthResponse>;
  signOut(): Promise<void>;
  updateUserEmail(newEmail: string): Promise<AuthResponse>;
  updatePassword(newPassword: string): Promise<AuthResponse>;
  resetPassword(email: string): Promise<{ error?: unknown }>;
  signInWithOAuth(provider: 'google' | 'facebook' | 'apple'): Promise<AuthResponse>;
  signInWithGoogle(): Promise<AuthResponse>;
  signInWithFacebook(): Promise<AuthResponse>;
  signInWithApple(): Promise<AuthResponse>;
  setSession(accessToken: string, refreshToken: string): Promise<AuthResponse>;
}

export const BACKEND_SERVICE = new InjectionToken<IBackendService>('BACKEND_SERVICE');
