// Environment configuration type safety
export interface Environment {
  production: boolean;
  supabaseUrl: string;
  supabaseKey: string;
  apiUrl?: string;
  enableDevTools?: boolean;
  logLevel?: 'debug' | 'info' | 'warn' | 'error';
  cacheTimeout?: number;
  supportedLanguages?: string[];
}

// Default environment values
export const DEFAULT_ENVIRONMENT: Partial<Environment> = {
  enableDevTools: false,
  logLevel: 'error',
  cacheTimeout: 300000, // 5 minutes
  supportedLanguages: ['tr', 'en']
};

/**
 * Validates environment configuration
 */
export function validateEnvironment(env: any): Environment {
  if (!env.supabaseUrl || !env.supabaseKey) {
    throw new Error('Supabase URL and Key are required in environment configuration');
  }

  return {
    ...DEFAULT_ENVIRONMENT,
    ...env
  } as Environment;
}

/**
 * Environment configuration service
 */
export class EnvironmentConfig {
  private static instance: EnvironmentConfig;
  private config: Environment;

  private constructor(env: any) {
    this.config = validateEnvironment(env);
  }

  static getInstance(env?: any): EnvironmentConfig {
    if (!EnvironmentConfig.instance) {
      if (!env) {
        throw new Error('Environment must be provided for first initialization');
      }
      EnvironmentConfig.instance = new EnvironmentConfig(env);
    }
    return EnvironmentConfig.instance;
  }

  get production(): boolean {
    return this.config.production;
  }

  get supabaseUrl(): string {
    return this.config.supabaseUrl;
  }

  get supabaseKey(): string {
    return this.config.supabaseKey;
  }

  get apiUrl(): string | undefined {
    return this.config.apiUrl;
  }

  get enableDevTools(): boolean {
    return this.config.enableDevTools || false;
  }

  get logLevel(): string {
    return this.config.logLevel || 'error';
  }

  get cacheTimeout(): number {
    return this.config.cacheTimeout || 300000;
  }

  get supportedLanguages(): string[] {
    return this.config.supportedLanguages || ['tr', 'en'];
  }

  getAll(): Environment {
    return { ...this.config };
  }
}
