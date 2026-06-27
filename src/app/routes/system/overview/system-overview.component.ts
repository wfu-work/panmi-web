import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { SystemOverview } from '@shared/types/panmi';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';

import { SystemService } from '../system.service';

@Component({
  selector: 'app-system-overview',
  templateUrl: './system-overview.component.html',
  styleUrls: ['./system-overview.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class SystemOverviewComponent implements OnInit {
  private readonly systemService = inject(SystemService);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected loading = false;
  protected lastUpdated = 0;
  protected loadError = '';
  protected overview: SystemOverview | null = null;

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading = true;
    this.loadError = '';
    this.systemService
      .overview()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.lastUpdated = Date.now();
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (overview) => {
          this.overview = overview;
        },
        error: (err) => {
          this.loadError = err?.msg || err?.message || '读取系统概览失败';
          this.message.error(this.loadError);
        },
      });
  }

  protected percent(enabled?: number, total?: number): number {
    if (!total || total <= 0) {
      return 0;
    }
    return Math.round(((enabled ?? 0) / total) * 100);
  }

  protected pluginRiskCount(): number {
    const plugins = this.overview?.plugins;
    return (plugins?.error ?? 0) + (plugins?.circuit_open ?? 0);
  }

  protected formatUpdated(value: number): string {
    if (!value) {
      return '未更新';
    }
    return new Date(value).toLocaleTimeString('zh-CN', { hour12: false });
  }

  protected formatExpire(value?: number): string {
    if (!value) {
      return '暂无过期时间';
    }
    return new Date(value).toLocaleString('zh-CN', { hour12: false });
  }
}
