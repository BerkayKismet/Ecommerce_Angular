import { Environment } from '../app/core/types/backend-config.types';

export const environment: Environment = {
  production: false,
  backend: 'supabase',
  supabaseUrl: process.env['NG_APP_SUPABASE_URL'] || '',
  supabaseKey: process.env['NG_APP_SUPABASE_KEY'] || '',
  apiBaseUrl: process.env['NG_APP_API_BASE_URL'] || 'http://localhost:3000/api'
};
