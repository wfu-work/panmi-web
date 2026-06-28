import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import {
  CheckLinkResult,
  CloudDiskType,
  MergedShareLink,
  SearchPlugin,
  SearchRequest,
  SearchResponse,
  ShareLinkItem,
} from '@shared/types/panmi';
import { NzMessageService } from 'ng-zorro-antd/message';
import { forkJoin, finalize } from 'rxjs';

import { SearchService } from './search.service';

interface SourceOption {
  label: string;
  value: string;
}

interface LinkView extends ShareLinkItem {
  resultId: string;
  checking?: boolean;
  checked?: CheckLinkResult;
}

@Component({
  selector: 'app-panmi-search',
  templateUrl: './search.component.html',
  styleUrls: ['./search.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class SearchComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly searchService = inject(SearchService);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected optionsLoading = false;
  protected loading = false;
  protected response: SearchResponse | null = null;
  protected plugins: SearchPlugin[] = [];
  protected cloudDisks: CloudDiskType[] = [];
  protected linkState: Record<string, LinkView> = {};

  protected readonly sourceOptions: SourceOption[] = [
    { label: '插件', value: 'plugin' },
    { label: '频道', value: 'channel' },
    { label: 'TG频道', value: 'telegram' },
    { label: 'QQ频道', value: 'qq' },
    { label: '微博', value: 'weibo' },
    { label: '本地索引', value: 'index' },
  ];

  protected readonly form = this.fb.nonNullable.group({
    kw: ['', [Validators.required]],
    sources: [[] as string[]],
    plugins: [[] as string[]],
    cloudTypes: [[] as string[]],
    include: [''],
    exclude: [''],
    page: [1],
    size: [20],
    refresh: [false],
  });

  ngOnInit(): void {
    this.loadOptions();
  }

  protected submit(page = 1): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.form.controls.page.setValue(page);
    this.loading = true;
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

  protected resetFilters(): void {
    const kw = this.form.controls.kw.value;
    this.form.reset({
      kw,
      sources: [],
      plugins: [],
      cloudTypes: [],
      include: '',
      exclude: '',
      page: 1,
      size: 20,
      refresh: false,
    });
  }

  protected pageChange(page: number): void {
    this.submit(page);
  }

  protected pageSizeChange(size: number | null): void {
    const nextSize = Number(size) || 20;
    if (size === null) {
      this.form.controls.size.setValue(nextSize, {
        emitEvent: false,
        emitModelToViewChange: false,
        emitViewToModelChange: false,
      });
    }
    this.submit(1);
  }

  protected totalPages(response: SearchResponse): number {
    if (response.total <= 0 || response.size <= 0) {
      return 1;
    }
    return Math.ceil(response.total / response.size);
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
      [key]: {
        ...state,
        checking: true,
      },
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
              [key]: {
                ...current,
                checking: false,
              },
            };
          }
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response) => {
          const checked = response.results[0];
          if (!checked) {
            this.message.warning('未返回检测结果');
            return;
          }
          const current = this.linkState[key];
          if (current) {
            this.linkState = {
              ...this.linkState,
              [key]: {
                ...current,
                checked,
                status: checked.status,
              },
            };
          }
        },
        error: (err) => this.message.error(err?.msg || err?.message || '链接检测失败'),
      });
  }

  protected checkResultLinks(resultId: string): void {
    const links = this.resultLinks(resultId);
    if (links.length === 0) {
      this.message.warning('当前结果没有可检测链接');
      return;
    }
    for (const link of links) {
      this.checkLink(link);
    }
  }

  protected resultLinks(resultId: string): LinkView[] {
    return Object.values(this.linkState).filter((link) => link.resultId === resultId);
  }

  protected mergedGroups(): Array<{ type: string; links: MergedShareLink[] }> {
    const merged = this.response?.merged_by_type ?? {};
    return Object.keys(merged)
      .sort()
      .map((type) => ({ type, links: merged[type] ?? [] }));
  }

  protected diskName(code: string | undefined): string {
    if (!code) {
      return '未知网盘';
    }
    return this.cloudDisks.find((item) => item.code === code)?.name || code;
  }

  protected pluginName(code: string | undefined): string {
    if (!code) {
      return '-';
    }
    return this.plugins.find((item) => item.code === code)?.name || code;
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
      case 'unknown':
      case '':
      case undefined:
        return '未知';
      default:
        return status;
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

  protected scoreText(score: number | undefined): string {
    if (score === undefined || Number.isNaN(score)) {
      return '-';
    }
    return score.toFixed(1);
  }

  protected trackByLink(_: number, link: LinkView | MergedShareLink): string {
    return link.url;
  }

  protected linkKey(resultId: string, url: string): string {
    return `${resultId}|${url}`;
  }

  private loadOptions(): void {
    this.optionsLoading = true;
    forkJoin({
      plugins: this.searchService.allPlugins(),
      cloudDisks: this.searchService.allCloudDisks(),
    })
      .pipe(
        finalize(() => {
          this.optionsLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: ({ plugins, cloudDisks }) => {
          this.plugins = plugins.filter((item) => item.enabled);
          this.cloudDisks = cloudDisks.filter((item) => item.enabled);
        },
        error: (err) => this.message.error(err?.msg || err?.message || '搜索筛选项加载失败'),
      });
  }

  private buildRequest(page: number): SearchRequest {
    const value = this.form.getRawValue();
    return {
      kw: value.kw.trim(),
      sources: value.sources,
      plugins: value.plugins,
      cloud_types: value.cloudTypes,
      page,
      size: value.size,
      refresh: value.refresh,
      filter: {
        include: this.splitWords(value.include),
        exclude: this.splitWords(value.exclude),
      },
    };
  }

  private splitWords(value: string): string[] {
    return value
      .split(/[\s,，]+/)
      .map((item) => item.trim())
      .filter(Boolean);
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
