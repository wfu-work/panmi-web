export interface SearchFilter {
  include?: string[];
  exclude?: string[];
}

export interface SearchRequest {
  kw: string;
  sources?: string[];
  plugins?: string[];
  cloud_types?: string[];
  refresh?: boolean;
  page?: number;
  size?: number;
  filter?: SearchFilter;
  ext?: Record<string, string>;
}

export interface ShareLinkItem {
  type: string;
  url: string;
  password?: string;
  status?: string;
}

export interface MergedShareLink {
  type: string;
  url: string;
  password?: string;
  note?: string;
  source?: string;
  status?: string;
}

export interface SearchResultItem {
  id: string;
  title: string;
  summary?: string;
  source?: string;
  datetime?: string;
  tags?: string[];
  score?: number;
  links?: ShareLinkItem[];
}

export interface SearchSourceError {
  code: string;
  message: string;
}

export interface SearchDiagnostics {
  disk_rule_count: number;
  plugin_total: number;
  plugin_success: number;
  plugin_failed: number;
  plugin_skipped: number;
  plugin_raw_results: number;
  channel_total: number;
  channel_fetched: number;
  channel_indexed: number;
  channel_skipped: number;
  channel_failed: number;
  index_raw_results: number;
  raw_results: number;
  linked_results: number;
  plugin_errors?: SearchSourceError[];
  channel_errors?: SearchSourceError[];
}

export interface SearchResponse {
  total: number;
  page: number;
  size: number;
  cost_ms: number;
  cache_hit: boolean;
  diagnostics?: SearchDiagnostics;
  results: SearchResultItem[];
  merged_by_type: Record<string, MergedShareLink[]>;
}
