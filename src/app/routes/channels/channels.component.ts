import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { ChannelFetchSummary, ChannelSource, ResourceStats } from '@shared/types/panmi';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize, forkJoin, switchMap } from 'rxjs';

import { ChannelsService } from './channels.service';

interface ChannelTypeOption {
  label: string;
  value: string;
}

interface ChannelQuery {
  keyword: string;
  type: string;
  status: string;
  page: number;
  size: number;
}

@Component({
  selector: 'app-channels',
  templateUrl: './channels.component.html',
  styleUrls: ['./channels.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class ChannelsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly channelsService = inject(ChannelsService);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected loading = false;
  protected saving = false;
  protected stats: ResourceStats | null = null;
  protected rawItems: ChannelSource[] = [];
  protected items: ChannelSource[] = [];
  protected total = 0;
  protected selectedGuids = new Set<string>();
  protected drawerVisible = false;
  protected editing: ChannelSource | null = null;
  protected readonly pageSizeOptions = [5, 10, 20, 50, 100];

  protected readonly typeOptions: ChannelTypeOption[] = [
    { label: 'Telegram', value: 'telegram' },
    { label: 'QQ', value: 'qq' },
    { label: '微博', value: 'weibo' },
    { label: 'RSS', value: 'rss' },
    { label: 'Web', value: 'web' },
  ];

  protected readonly q: ChannelQuery = {
    keyword: '',
    type: '',
    status: '',
    page: 1,
    size: 10,
  };

  protected readonly form = this.fb.nonNullable.group({
    guid: [''],
    code: ['', [Validators.required]],
    name: ['', [Validators.required]],
    type: ['telegram', [Validators.required]],
    url: [''],
    enabled: [true],
    sort: [100],
    fetchIntervalMinutes: [60],
    lastCursor: [''],
    config: [''],
    seedSource: [''],
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading = true;
    forkJoin({
      stats: this.channelsService.stats(),
      items: this.channelsService.all(),
    })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: ({ stats, items }) => {
          this.stats = stats;
          this.rawItems = [...items].sort((left, right) => {
            const sortDiff = (left.sort ?? 0) - (right.sort ?? 0);
            return sortDiff === 0 ? left.code.localeCompare(right.code) : sortDiff;
          });
          this.selectedGuids.clear();
          this.applyFilters();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '读取频道列表失败'),
      });
  }

  protected search(): void {
    this.q.page = 1;
    this.applyFilters();
  }

  protected resetQuery(): void {
    this.q.keyword = '';
    this.q.type = '';
    this.q.status = '';
    this.q.page = 1;
    this.applyFilters();
  }

  protected pageChange(page: number): void {
    this.q.page = page;
    this.applyFilters();
  }

  protected pageSizeChange(size: number): void {
    this.q.size = Number(size) || 10;
    this.q.page = 1;
    this.applyFilters();
  }

  protected openCreate(): void {
    this.editing = null;
    this.form.reset({
      guid: '',
      code: '',
      name: '',
      type: 'telegram',
      url: '',
      enabled: true,
      sort: 100,
      fetchIntervalMinutes: 60,
      lastCursor: '',
      config: '',
      seedSource: '',
    });
    this.drawerVisible = true;
  }

  protected openEdit(item: ChannelSource): void {
    this.editing = item;
    this.form.reset({
      guid: item.guid,
      code: item.code,
      name: item.name,
      type: item.type,
      url: item.url ?? '',
      enabled: item.enabled,
      sort: item.sort ?? 100,
      fetchIntervalMinutes: item.fetchIntervalMinutes ?? 60,
      lastCursor: item.lastCursor ?? '',
      config: item.config ?? '',
      seedSource: item.seedSource ?? '',
    });
    this.drawerVisible = true;
  }

  protected closeDrawer(): void {
    if (this.saving) {
      return;
    }
    this.drawerVisible = false;
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!this.validateJsonText(this.form.controls.config.value, '扩展配置')) {
      return;
    }
    const payload = this.buildPayload();
    this.saving = true;
    const request = this.editing
      ? this.channelsService
          .update(this.editing.guid, payload)
          .pipe(
            switchMap(() =>
              this.channelsService.updateEnabled(this.editing?.guid ?? '', payload.enabled),
            ),
          )
      : this.channelsService.create(payload);
    request
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.message.success(this.editing ? '频道已更新' : '频道已创建');
          this.drawerVisible = false;
          this.load();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '保存频道失败'),
      });
  }

  protected toggleEnabled(item: ChannelSource): void {
    this.channelsService.updateEnabled(item.guid, !item.enabled).subscribe({
      next: () => {
        this.message.success(item.enabled ? '频道已禁用' : '频道已启用');
        this.load();
      },
      error: (err) => this.message.error(err?.msg || err?.message || '更新频道状态失败'),
    });
  }

  protected remove(item: ChannelSource): void {
    this.channelsService.remove(item.guid).subscribe({
      next: () => {
        this.message.success('频道已删除');
        this.load();
      },
      error: (err) => this.message.error(err?.msg || err?.message || '删除频道失败'),
    });
  }

  protected batchUpdateEnabled(enabled: boolean): void {
    const guids = [...this.selectedGuids];
    if (guids.length === 0) {
      this.message.warning('请先选择频道');
      return;
    }
    this.loading = true;
    this.channelsService
      .batchUpdateEnabled({ guids, enabled })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.message.success(`已更新 ${res.updated} 个频道`);
          this.load();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '批量更新频道失败'),
      });
  }

  protected fetchChannel(item: ChannelSource): void {
    this.loading = true;
    this.channelsService
      .fetchChannel(item.guid)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.showFetchResult(res);
          this.load();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '采集频道失败'),
      });
  }

  protected batchFetch(): void {
    const guids = [...this.selectedGuids];
    if (guids.length === 0) {
      this.message.warning('请先选择频道');
      return;
    }
    this.loading = true;
    this.channelsService
      .fetchChannels({ guids })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.showFetchResult(res);
          this.load();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '批量采集频道失败'),
      });
  }

  protected toggleSelection(guid: string, checked: boolean): void {
    if (checked) {
      this.selectedGuids.add(guid);
    } else {
      this.selectedGuids.delete(guid);
    }
  }

  protected togglePageSelection(checked: boolean): void {
    for (const item of this.items) {
      if (checked) {
        this.selectedGuids.add(item.guid);
      } else {
        this.selectedGuids.delete(item.guid);
      }
    }
  }

  protected isSelected(guid: string): boolean {
    return this.selectedGuids.has(guid);
  }

  protected pageChecked(): boolean {
    return this.items.length > 0 && this.items.every((item) => this.selectedGuids.has(item.guid));
  }

  protected pageIndeterminate(): boolean {
    const selected = this.items.filter((item) => this.selectedGuids.has(item.guid)).length;
    return selected > 0 && selected < this.items.length;
  }

  protected selectedCount(): number {
    return this.selectedGuids.size;
  }

  protected totalPages(): number {
    if (this.total <= 0 || this.q.size <= 0) {
      return 1;
    }
    return Math.ceil(this.total / this.q.size);
  }

  protected typeLabel(value: string): string {
    return this.typeOptions.find((item) => item.value === value)?.label || value;
  }

  protected typeTagColor(value: string): string {
    switch (value) {
      case 'telegram':
        return 'blue';
      case 'qq':
        return 'geekblue';
      case 'weibo':
        return 'volcano';
      case 'rss':
        return 'gold';
      case 'web':
        return 'cyan';
      default:
        return 'default';
    }
  }

  protected configPlaceholder(): string {
    const type = this.form.controls.type.value;
    if (type === 'qq') {
      return `{
  "mode": "webhook",
  "webhookSecret": "change-me",
  "apiUrl": "https://your-service.example.com/panmi/qq/{code}",
  "headers": { "Authorization": "Bearer xxx" },
  "limit": 100
}`;
    }
    if (type === 'weibo') {
      return `{
  "mode": "cookie",
  "cookie": "SUB=xxx; SSOLoginState=xxx",
  "referer": "https://m.weibo.cn/",
  "limit": 100
}`;
    }
    return `{
  "limit": 100,
  "pages": 2,
  "proxyUrl": "http://127.0.0.1:7890"
}`;
  }

  protected formatTime(value: number | undefined): string {
    if (!value) {
      return '-';
    }
    return new Date(value).toLocaleString('zh-CN', { hour12: false });
  }

  private applyFilters(): void {
    const keyword = this.q.keyword.trim().toLowerCase();
    const filtered = this.rawItems.filter((item) => {
      const text = [
        item.code,
        item.name,
        item.type,
        item.url,
        item.seedSource,
        item.lastCursor,
        item.lastError,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (keyword && !text.includes(keyword)) {
        return false;
      }
      if (this.q.type && item.type !== this.q.type) {
        return false;
      }
      if (this.q.status === 'enabled' && !item.enabled) {
        return false;
      }
      if (this.q.status === 'disabled' && item.enabled) {
        return false;
      }
      return true;
    });
    this.total = filtered.length;
    this.q.page = Math.min(Math.max(this.q.page, 1), this.totalPages());
    const start = (this.q.page - 1) * this.q.size;
    this.items = filtered.slice(start, start + this.q.size);
    this.cdr.markForCheck();
  }

  private buildPayload(): ChannelSource {
    const value = this.form.getRawValue();
    return {
      guid: value.guid,
      code: value.code.trim(),
      name: value.name.trim(),
      type: value.type,
      url: value.url.trim(),
      enabled: value.enabled,
      sort: value.sort,
      fetchIntervalMinutes: value.fetchIntervalMinutes,
      lastCursor: value.lastCursor.trim(),
      config: value.config.trim(),
      seedSource: value.seedSource.trim(),
    };
  }

  private validateJsonText(value: string, label: string): boolean {
    const text = value.trim();
    if (!text) {
      return true;
    }
    try {
      JSON.parse(text);
      return true;
    } catch {
      this.message.error(`${label}不是合法 JSON`);
      return false;
    }
  }

  private showFetchResult(res: ChannelFetchSummary): void {
    const content = `采集完成：频道 ${res.channels} 个，入库 ${res.indexed} 条，失败 ${res.failed} 个`;
    if (res.failed > 0) {
      this.message.warning(content);
      return;
    }
    this.message.success(content);
  }
}
