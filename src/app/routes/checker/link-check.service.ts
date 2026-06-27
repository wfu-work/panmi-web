import { Injectable, inject } from '@angular/core';
import { PanmiApiService } from '@shared';
import { CheckLinksRequest, CheckLinksResponse } from '@shared/types/panmi';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class LinkCheckService {
  private readonly api = inject(PanmiApiService);

  check(payload: CheckLinksRequest): Observable<CheckLinksResponse> {
    return this.api.checkLinks(payload);
  }
}
