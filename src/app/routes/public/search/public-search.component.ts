import { HttpClient, HttpContext } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CUSTOM_ERROR } from '@delon/theme';
import { SHARED_IMPORTS } from '@shared';
import {
  CheckLinkResult,
  CloudDiskType,
  MergedShareLink,
  SearchRequest,
  SearchResponse,
  ShareLinkItem,
} from '@shared/types/panmi';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';

import { SearchService } from '../../search/search.service';

interface SourceMode {
  label: string;
  value: string;
  icon: string;
}

interface LinkView extends ShareLinkItem {
  resultId: string;
  checking?: boolean;
  checked?: CheckLinkResult;
}

@Component({
  selector: 'app-public-search',
  templateUrl: './public-search.component.html',
  styleUrls: ['./public-search.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS],
})
export class PublicSearchComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly searchService = inject(SearchService);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);

  protected loading = false;
  protected optionsLoading = false;
  protected searched = false;
  protected response: SearchResponse | null = null;
  protected cloudDisks: CloudDiskType[] = [];
  protected linkState: Record<string, LinkView> = {};

  protected readonly quickKeywords = ['4K电影', '热门剧集', '电子书', '课程资料', '动漫', '纪录片'];
  protected readonly pageSizeOptions = [10, 20, 30, 50];
  protected readonly sourceModes: SourceMode[] = [
    { label: '全网', value: 'all', icon: 'search' },
    { label: '资源站', value: 'plugin', icon: 'cloud-server' },
    { label: '频道', value: 'channel', icon: 'database' },
    { label: 'TG', value: 'telegram', icon: 'cloud-download' },
    { label: 'QQ', value: 'qq', icon: 'team' },
    { label: '微博', value: 'weibo', icon: 'weibo-circle' },
  ];

  protected readonly form = this.fb.nonNullable.group({
    kw: ['', [Validators.required]],
    sourceMode: ['all'],
    cloudTypes: [[] as string[]],
    size: [20],
  });

  ngOnInit(): void {
    this.loadOptions();
    const keyword = this.route.snapshot.queryParamMap.get('q')?.trim();
    if (keyword) {
      this.form.controls.kw.setValue(keyword);
      this.submit();
    }
  }

  protected submit(page = 1): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.message.warning('请输入搜索关键词');
      return;
    }
    const keyword = this.form.controls.kw.value.trim();
    this.searched = true;
    this.loading = true;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: keyword },
      replaceUrl: true,
    });
    this.searchService
      .search(this.buildRequest(page))
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response) => {
          this.response = response;
          this.linkState = this.buildLinkState(response);
        },
        error: (err) => this.message.error(err?.msg || err?.message || '搜索请求失败'),
      });
  }

  protected quickSearch(keyword: string): void {
    this.form.controls.kw.setValue(keyword);
    this.submit();
  }

  protected setSourceMode(value: string): void {
    this.form.controls.sourceMode.setValue(value);
  }

  protected pageChange(page: number): void {
    this.submit(page);
  }

  protected pageSizeChange(size: number): void {
    this.form.controls.size.setValue(Number(size) || 20);
    if (this.response) {
      this.submit(1);
    }
  }

  protected clearFilters(): void {
    this.form.patchValue({
      sourceMode: 'all',
      cloudTypes: [],
      size: 20,
    });
  }

  protected hotCloudDisks(): CloudDiskType[] {
    return this.cloudDisks.slice(0, 8);
  }

  protected isCloudSelected(code: string): boolean {
    return this.form.controls.cloudTypes.value.includes(code);
  }

  protected toggleCloud(code: string): void {
    const current = this.form.controls.cloudTypes.value;
    const next = current.includes(code)
      ? current.filter((item) => item !== code)
      : [...current, code];
    this.form.controls.cloudTypes.setValue(next);
  }

  protected resultLinks(resultId: string): LinkView[] {
    return Object.values(this.linkState).filter((link) => link.resultId === resultId);
  }

  protected visibleMergedLinks(): MergedShareLink[] {
    const groups = this.response?.merged_by_type ?? {};
    return Object.values(groups).flat().slice(0, 12);
  }

  protected async copyText(value: string | undefined, label: string): Promise<void> {
    if (!value) {
      this.message.warning(`${label}为空`);
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      this.message.success(`已复制${label}`);
    } catch {
      this.message.error('复制失败，请手动复制');
    }
  }

  protected checkLink(link: LinkView): void {
    const key = this.linkKey(link.resultId, link.url);
    const state = this.linkState[key];
    if (!state || state.checking) {
      return;
    }
    this.linkState = {
      ...this.linkState,
      [key]: { ...state, checking: true },
    };
    this.searchService
      .checkLinks({
        items: [
          {
            disk_type: link.type,
            url: link.url,
            password: link.password,
          },
        ],
      })
      .pipe(
        finalize(() => {
          const current = this.linkState[key];
          if (current) {
            this.linkState = {
              ...this.linkState,
              [key]: { ...current, checking: false },
            };
          }
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response) => {
          const checked = response.results[0];
          const current = this.linkState[key];
          if (!checked || !current) {
            return;
          }
          this.linkState = {
            ...this.linkState,
            [key]: { ...current, checked, status: checked.status },
          };
        },
        error: (err) => this.message.error(err?.msg || err?.message || '链接检测失败'),
      });
  }

  protected diskName(code: string | undefined): string {
    if (!code) {
      return '未知网盘';
    }
    return this.cloudDisks.find((item) => item.code === code)?.name || code;
  }

  protected sourceLabel(source: string | undefined): string {
    if (!source) {
      return '来源未知';
    }
    if (source.startsWith('telegram:')) return 'TG频道';
    if (source.startsWith('qq:')) return 'QQ频道';
    if (source.startsWith('weibo:')) return '微博';
    if (source.startsWith('index:')) return '本地索引';
    return source;
  }

  protected statusText(status: string | undefined): string {
    switch (status) {
      case 'ok':
        return '有效';
      case 'bad':
        return '失效';
      case 'locked':
        return '受限';
      case 'unsupported':
        return '不支持';
      case 'uncertain':
        return '待确认';
      default:
        return '未知';
    }
  }

  protected statusClass(status: string | undefined): string {
    switch (status) {
      case 'ok':
        return 'status-ok';
      case 'bad':
        return 'status-bad';
      case 'locked':
        return 'status-locked';
      case 'unsupported':
        return 'status-unsupported';
      case 'uncertain':
        return 'status-uncertain';
      default:
        return 'status-unknown';
    }
  }

  protected trackByLink(_: number, link: LinkView | MergedShareLink): string {
    return link.url;
  }

  protected totalPages(response: SearchResponse): number {
    if (response.total <= 0 || response.size <= 0) {
      return 1;
    }
    return Math.ceil(response.total / response.size);
  }

  protected linkKey(resultId: string, url: string): string {
    return `${resultId}|${url}`;
  }

  private loadOptions(): void {
    this.optionsLoading = true;
    this.http
      .get<CloudDiskType[]>('/cloud-disks/list/all', {
        context: new HttpContext().set(CUSTOM_ERROR, true),
      })
      .pipe(
        finalize(() => {
          this.optionsLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (cloudDisks) => {
          this.cloudDisks = cloudDisks.filter((item) => item.enabled);
        },
        error: () => {
          this.cloudDisks = [];
        },
      });
  }

  private buildRequest(page: number): SearchRequest {
    const value = this.form.getRawValue();
    return {
      kw: value.kw.trim(),
      sources: this.sourcesForMode(value.sourceMode),
      cloud_types: value.cloudTypes,
      page,
      size: value.size,
      refresh: false,
    };
  }

  private sourcesForMode(value: string): string[] {
    switch (value) {
      case 'plugin':
        return ['plugin'];
      case 'channel':
        return ['channel'];
      case 'telegram':
        return ['telegram'];
      case 'qq':
        return ['qq'];
      case 'weibo':
        return ['weibo'];
      default:
        return [];
    }
  }

  private buildLinkState(response: SearchResponse): Record<string, LinkView> {
    const state: Record<string, LinkView> = {};
    for (const result of response.results) {
      for (const link of result.links ?? []) {
        const key = this.linkKey(result.id, link.url);
        state[key] = {
          ...link,
          resultId: result.id,
        };
      }
    }
    return state;
  }
}
