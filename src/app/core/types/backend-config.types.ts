// Environment and backend configuration contracts
export type BackendKind = 'supabase' | 'http';

export interface Environment {
	production: boolean;
	backend: BackendKind;
	// Supabase config (when backend === 'supabase')
	supabaseUrl?: string;
	supabaseKey?: string;
	// HTTP backend config (when backend === 'http')
	apiBaseUrl?: string;
}

export interface BackendError {
	message: string;
	status?: number;
	code?: string;
	details?: unknown;
}
