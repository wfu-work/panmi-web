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

export interface SearchResponse {
  total: number;
  page: number;
  size: number;
  cost_ms: number;
  cache_hit: boolean;
  results: SearchResultItem[];
  merged_by_type: Record<string, MergedShareLink[]>;
}
