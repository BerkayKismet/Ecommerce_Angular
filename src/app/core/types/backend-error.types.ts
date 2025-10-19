export interface BackendErrorDetail {
	message: string;
	path?: string;
	field?: string;
}

export interface BackendErrorPayload {
	error: string;
	message?: string;
	status?: number;
	details?: BackendErrorDetail[] | Record<string, unknown>;
}
