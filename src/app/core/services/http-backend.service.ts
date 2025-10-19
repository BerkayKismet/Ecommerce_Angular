import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { IBackendService } from '../tokens/backend.token';
import { ApiListResponse, ApiResponse } from '../types/backend.types';
import { environment } from '../../../environments/environment';

// User interface for type safety
export interface User {
  id: string;
  email: string;
  name?: string;
  surname?: string;
  phone_number?: string;
  created_at?: string;
  [key: string]: unknown;
}

// Generic response type for HTTP calls
export interface HttpResponse<T = unknown> {
  data?: T;
  items?: T[];
  count?: number;
  [key: string]: unknown;
}

// Query builder function type
export type QueryBuilder<T = unknown> = (query: T) => T;

// Minimal REST backend adapter skeleton for future migration from Supabase.
// Uses environment.apiBaseUrl when enabled. Not fully wired yet; throws for unimplemented parts.
@Injectable({ providedIn: 'root' })
export class HttpBackendService implements IBackendService {
  private userSubject = new BehaviorSubject<User | null>(null);
  public user$: Observable<User | null> = this.userSubject.asObservable();

  constructor(private http: HttpClient) {}

  // Low-level compatibility properties/methods
  get client(): { http: HttpClient } {
    return { http: this.http };
  }

  from(_table: string): never {
    throw new Error('from() is specific to Supabase and not supported in HttpBackendService');
  }

  async query<T>(_table: string, _queryBuilder: QueryBuilder): Promise<ApiListResponse<T>> {
    throw new Error('query() builder is not supported; use repository methods mapped to REST endpoints');
  }

  async rpc<T = unknown>(_fnName: string, _args?: Record<string, unknown>): Promise<ApiResponse<T>> {
    throw new Error('rpc() not supported in HttpBackendService');
  }

  // Generic CRUD against REST endpoints: /:table
  async getAll<T>(table: string): Promise<ApiListResponse<T>> {
    const baseUrl = environment.apiBaseUrl?.replace(/\/$/, '') || '';
    const url = `${baseUrl}/${table}`;
    try {
      const params = new HttpParams();
      const resp = await firstValueFrom(this.http.get<HttpResponse<T>>(url, { params }));
      const data = Array.isArray(resp) ? (resp as T[]) : (resp?.data ?? resp?.items ?? resp ?? null);
      const count = resp?.count ?? (Array.isArray(data) ? data.length : undefined);
      return { data: (data as T[]) ?? null, error: null, count };
    } catch (error: unknown) {
      return { data: null, error };
    }
  }

  async getById<T>(table: string, id: string | number): Promise<ApiResponse<T>> {
    const baseUrl = environment.apiBaseUrl?.replace(/\/$/, '') || '';
    const url = `${baseUrl}/${table}/${id}`;
    try {
      const resp = await firstValueFrom(this.http.get<HttpResponse<T>>(url));
      const data = (resp?.data ?? resp ?? null) as T | null;
      return { data, error: null };
    } catch (error: unknown) {
      return { data: null, error };
    }
  }

  async insert<T>(table: string, entity: Partial<T>): Promise<ApiResponse<T>> {
    const baseUrl = environment.apiBaseUrl?.replace(/\/$/, '') || '';
    const url = `${baseUrl}/${table}`;
    try {
      const resp = await firstValueFrom(this.http.post<HttpResponse<T>>(url, entity));
      const data = (resp?.data ?? resp ?? null) as T | null;
      return { data, error: null };
    } catch (error: unknown) {
      return { data: null, error };
    }
  }

  async update<T>(table: string, id: string | number, updates: Partial<T>): Promise<ApiResponse<T>> {
    const baseUrl = environment.apiBaseUrl?.replace(/\/$/, '') || '';
    const url = `${baseUrl}/${table}/${id}`;
    try {
      const resp = await firstValueFrom(this.http.patch<HttpResponse<T>>(url, updates));
      const data = (resp?.data ?? resp ?? null) as T | null;
      return { data, error: null };
    } catch (error: unknown) {
      return { data: null, error };
    }
  }

  async delete(table: string, id: string | number): Promise<ApiResponse<null>> {
    const baseUrl = environment.apiBaseUrl?.replace(/\/$/, '') || '';
    const url = `${baseUrl}/${table}/${id}`;
    try {
      await firstValueFrom(this.http.delete(url));
      return { data: null, error: null };
    } catch (error: unknown) {
      return { data: null, error };
    }
  }

  async updateWhere<T>(_table: string, _match: Record<string, unknown>, _updates: Partial<T>): Promise<ApiResponse<T>> {
    throw new Error('updateWhere() not implemented for HttpBackendService');
  }

  async deleteWhere(_table: string, _match: Record<string, unknown>): Promise<ApiResponse<null>> {
    throw new Error('deleteWhere() not implemented for HttpBackendService');
  }

  // Auth facade (to be implemented against your backend)
  isGuestUser(): boolean { return this.userSubject.value == null; }
  async ensureUser(): Promise<{ user: User | null }> { return { user: this.userSubject.value }; }
  async getCurrentUser(): Promise<User | null> { return this.userSubject.value; }
  async refreshUser(): Promise<void> { /* no-op */ }

  async signUp(_email: string, _password: string, _name?: string, _surname?: string, _phone_number?: string): Promise<{ user: User | null; error: unknown }> {
    throw new Error('signUp not implemented for HttpBackendService');
  }
  async signIn(_email: string, _password: string): Promise<{ user: User | null; error: unknown }> {
    throw new Error('signIn not implemented for HttpBackendService');
  }
  async signOut(): Promise<void> { this.userSubject.next(null); }
  async updateUserEmail(_newEmail: string): Promise<{ user: User | null; error: unknown }> { throw new Error('updateUserEmail not implemented'); }
  async updatePassword(_newPassword: string): Promise<{ user: User | null; error: unknown }> { throw new Error('updatePassword not implemented'); }
  async resetPassword(_email: string): Promise<{ error: unknown }> { throw new Error('resetPassword not implemented'); }
  async signInWithOAuth(_provider: 'google' | 'facebook' | 'apple'): Promise<{ user: User | null; error: unknown }> { throw new Error('OAuth not implemented'); }
  async signInWithGoogle(): Promise<{ user: User | null; error: unknown }> { return this.signInWithOAuth('google'); }
  async signInWithFacebook(): Promise<{ user: User | null; error: unknown }> { return this.signInWithOAuth('facebook'); }
  async signInWithApple(): Promise<{ user: User | null; error: unknown }> { return this.signInWithOAuth('apple'); }
  async setSession(_accessToken: string, _refreshToken: string): Promise<{ user: User | null; error: unknown }> { throw new Error('setSession not implemented'); }
}
