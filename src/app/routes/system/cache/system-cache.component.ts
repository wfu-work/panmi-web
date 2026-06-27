import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { SystemCacheStats } from '@shared/types/panmi';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';

import { SystemService } from '../system.service';

@Component({
  selector: 'app-system-cache',
  templateUrl: './system-cache.component.html',
  styleUrls: ['./system-cache.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class SystemCacheComponent implements OnInit {
  private readonly systemService = inject(SystemService);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected loading = false;
  protected clearingSearch = false;
  protected clearingChecker = false;
  protected loadError = '';
  protected stats: SystemCacheStats | null = null;

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading = true;
    this.loadError = '';
    this.systemService
      .cacheStats()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (stats) => {
          this.stats = stats;
        },
        error: (err) => {
          this.loadError = err?.msg || err?.message || '读取缓存统计失败';
          this.message.error(this.loadError);
        },
      });
  }

  protected clearSearch(): void {
    this.clearingSearch = true;
    this.systemService
      .clearSearchCache()
      .pipe(
        finalize(() => {
          this.clearingSearch = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.message.success(`已清理 ${res.cleared} 条搜索缓存`);
          this.load();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '清理搜索缓存失败'),
      });
  }

  protected clearChecker(): void {
    this.clearingChecker = true;
    this.systemService
      .clearCheckerCache()
      .pipe(
        finalize(() => {
          this.clearingChecker = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.message.success(`已清理 ${res.cleared} 条检测缓存`);
          this.load();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '清理检测缓存失败'),
      });
  }

  protected activeCount(item = this.stats?.search): number {
    return Math.max((item?.items ?? 0) - (item?.expired ?? 0), 0);
  }

  protected expiredPercent(item = this.stats?.search): number {
    const total = item?.items ?? 0;
    if (total <= 0) {
      return 0;
    }
    return Math.round(((item?.expired ?? 0) / total) * 100);
  }

  protected formatExpire(value?: number): string {
    if (!value) return '暂无过期时间';
    return new Date(value).toLocaleString('zh-CN', { hour12: false });
  }
}
