import { Injectable, inject } from '@angular/core';
import { PanmiApiService } from '@shared';
import {
  CheckLinksRequest,
  CheckLinksResponse,
  CloudDiskType,
  PageQuery,
  SearchPlugin,
  SearchRequest,
  SearchResponse,
} from '@shared/types/panmi';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class SearchService {
  private readonly api = inject(PanmiApiService);

  search(payload: SearchRequest): Observable<SearchResponse> {
    return this.api.search(payload);
  }

  allPlugins(query?: PageQuery): Observable<SearchPlugin[]> {
    return this.api.allPlugins(query);
  }

  allCloudDisks(query?: PageQuery): Observable<CloudDiskType[]> {
    return this.api.allCloudDisks(query);
  }

  checkLinks(payload: CheckLinksRequest): Observable<CheckLinksResponse> {
    return this.api.checkLinks(payload);
  }
}
