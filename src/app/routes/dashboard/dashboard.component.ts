import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { PanmiApiService, SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { SystemOverview } from '@shared/types/panmi';
import { catchError, finalize, of } from 'rxjs';

interface QuickAction {
  title: string;
  desc: string;
  icon: string;
  link: string;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SHARED_IMPORTS, TitleLabelComponent],
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(PanmiApiService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected loading = false;
  protected lastUpdated = 0;
  protected overview: SystemOverview | null = null;
  protected loadError = '';

  protected readonly quickActions: QuickAction[] = [
    {
      title: '聚合搜索',
      desc: '搜索公开网盘资源并按类型聚合链接',
      icon: 'search',
      link: '/search',
    },
    {
      title: '链接检测',
      desc: '批量检测分享链接状态',
      icon: 'safety-certificate',
      link: '/checker',
    },
    {
      title: '插件管理',
      desc: '维护搜索插件启停与健康状态',
      icon: 'api',
      link: '/plugins',
    },
    {
      title: '频道管理',
      desc: '维护 TG、QQ、微博等频道来源',
      icon: 'cluster',
      link: '/channels',
    },
    {
      title: '网盘类型',
      desc: '配置链接识别和提取码规则',
      icon: 'cloud-server',
      link: '/cloud-disks',
    },
    {
      title: '缓存管理',
      desc: '查看并清理搜索与检测缓存',
      icon: 'hdd',
      link: '/system/cache',
    },
  ];

  ngOnInit(): void {
    this.refresh();
  }

  protected refresh(): void {
    this.loading = true;
    this.loadError = '';
    this.api
      .systemOverview()
      .pipe(
        catchError((err) => {
          this.loadError = err?.msg || err?.message || '暂时无法读取系统概览';
          return of(null);
        }),
        finalize(() => {
          this.loading = false;
          this.lastUpdated = Date.now();
          this.cdr.markForCheck();
        }),
      )
      .subscribe((overview) => {
        this.overview = overview;
      });
  }

  protected formatTime(value: number): string {
    if (!value) return '未更新';
    return new Date(value).toLocaleTimeString('zh-CN', { hour12: false });
  }

  protected nextExpire(value?: number): string {
    if (!value) return '暂无过期时间';
    return new Date(value).toLocaleString('zh-CN', { hour12: false });
  }
}
