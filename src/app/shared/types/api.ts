export interface ApiResponse<T> {
  code?: number;
  data: T;
  msg?: string;
}

export interface PageResult<T> {
  data: T[];
  total: number;
  page: number;
  size: number;
}

export interface PageQuery {
  page?: number;
  size?: number;
  keyword?: string;
  content?: string;
  asc?: string;
  desc?: string;
  status?: string | number;
  enabled?: boolean;
  type?: string;
  all?: boolean;
  noPage?: boolean;
}

export interface EnabledRequest {
  enabled: boolean;
}

export interface BatchEnabledRequest extends EnabledRequest {
  guids: string[];
}

export interface BatchGuidRequest {
  guids: string[];
}

export interface BatchUpdateResponse {
  updated: number;
}
