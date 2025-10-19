// Generic backend-agnostic response contracts
export interface ApiResponse<T> {
  data: T | null;
  error: unknown;
}

export interface ApiListResponse<T> {
  data: T[] | null;
  error: unknown;
  count?: number;
}

