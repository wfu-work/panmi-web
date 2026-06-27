export interface CheckLinkItem {
  disk_type?: string;
  url: string;
  password?: string;
}

export interface CheckLinksRequest {
  items: CheckLinkItem[];
  proxy_url?: string;
  refresh?: boolean;
}

export interface CheckLinkResult {
  disk_type: string;
  url: string;
  password?: string;
  status: 'ok' | 'bad' | 'locked' | 'unsupported' | 'uncertain' | string;
  message?: string;
  checked_at?: number;
  cache_hit?: boolean;
}

export interface CheckLinksResponse {
  total: number;
  cost_ms: number;
  results: CheckLinkResult[];
}
