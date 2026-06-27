import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { CloudDiskType, ResourceStats } from '@shared/types/panmi';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize, forkJoin, switchMap } from 'rxjs';

import { CloudDisksService } from './cloud-disks.service';

interface CloudDiskQuery {
  keyword: string;
  status: string;
  checker: string;
  page: number;
  size: number;
}

@Component({
  selector: 'app-cloud-disks',
  templateUrl: './cloud-disks.component.html',
  styleUrls: ['./cloud-disks.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class CloudDisksComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cloudDisksService = inject(CloudDisksService);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected loading = false;
  protected saving = false;
  protected stats: ResourceStats | null = null;
  protected rawItems: CloudDiskType[] = [];
  protected items: CloudDiskType[] = [];
  protected total = 0;
  protected selectedGuids = new Set<string>();
  protected drawerVisible = false;
  protected editing: CloudDiskType | null = null;
  protected readonly pageSizeOptions = [5, 10, 20, 50, 100];

  protected readonly q: CloudDiskQuery = {
    keyword: '',
    status: '',
    checker: '',
    page: 1,
    size: 10,
  };

  protected readonly form = this.fb.nonNullable.group({
    guid: [''],
    code: ['', [Validators.required]],
    name: ['', [Validators.required]],
    domains: ['[]'],
    urlPatterns: ['[]'],
    passwordPatterns: ['[]'],
    enabled: [true],
    sort: [100],
    checkerEnabled: [false],
    checkerConfig: ['{}'],
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading = true;
    forkJoin({
      stats: this.cloudDisksService.stats(),
      items: this.cloudDisksService.all(),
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
        error: (err) => this.message.error(err?.msg || err?.message || '读取网盘类型失败'),
      });
  }

  protected search(): void {
    this.q.page = 1;
    this.applyFilters();
  }

  protected resetQuery(): void {
    this.q.keyword = '';
    this.q.status = '';
    this.q.checker = '';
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
      domains: '[]',
      urlPatterns: '[]',
      passwordPatterns: '[]',
      enabled: true,
      sort: 100,
      checkerEnabled: false,
      checkerConfig: '{}',
    });
    this.drawerVisible = true;
  }

  protected openEdit(item: CloudDiskType): void {
    this.editing = item;
    this.form.reset({
      guid: item.guid,
      code: item.code,
      name: item.name,
      domains: item.domains || '[]',
      urlPatterns: item.urlPatterns || '[]',
      passwordPatterns: item.passwordPatterns || '[]',
      enabled: item.enabled,
      sort: item.sort ?? 100,
      checkerEnabled: item.checkerEnabled ?? false,
      checkerConfig: item.checkerConfig || '{}',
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
    if (!this.validateJsonArray(this.form.controls.domains.value, '域名规则')) return;
    if (!this.validateJsonArray(this.form.controls.urlPatterns.value, '链接正则')) return;
    if (!this.validateJsonArray(this.form.controls.passwordPatterns.value, '提取码正则')) return;
    if (!this.validateJsonText(this.form.controls.checkerConfig.value, '检测配置')) return;

    const payload = this.buildPayload();
    this.saving = true;
    const request = this.editing
      ? this.cloudDisksService
          .update(this.editing.guid, payload)
          .pipe(
            switchMap(() =>
              this.cloudDisksService.updateEnabled(this.editing?.guid ?? '', payload.enabled),
            ),
          )
      : this.cloudDisksService.create(payload);
    request
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.message.success(this.editing ? '网盘类型已更新' : '网盘类型已创建');
          this.drawerVisible = false;
          this.load();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '保存网盘类型失败'),
      });
  }

  protected toggleEnabled(item: CloudDiskType): void {
    this.cloudDisksService.updateEnabled(item.guid, !item.enabled).subscribe({
      next: () => {
        this.message.success(item.enabled ? '网盘类型已禁用' : '网盘类型已启用');
        this.load();
      },
      error: (err) => this.message.error(err?.msg || err?.message || '更新网盘类型状态失败'),
    });
  }

  protected remove(item: CloudDiskType): void {
    this.cloudDisksService.remove(item.guid).subscribe({
      next: () => {
        this.message.success('网盘类型已删除');
        this.load();
      },
      error: (err) => this.message.error(err?.msg || err?.message || '删除网盘类型失败'),
    });
  }

  protected batchUpdateEnabled(enabled: boolean): void {
    const guids = [...this.selectedGuids];
    if (guids.length === 0) {
      this.message.warning('请先选择网盘类型');
      return;
    }
    this.loading = true;
    this.cloudDisksService
      .batchUpdateEnabled({ guids, enabled })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.message.success(`已更新 ${res.updated} 个网盘类型`);
          this.load();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '批量更新网盘类型失败'),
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

  protected formatTime(value: number | undefined): string {
    if (!value) {
      return '-';
    }
    return new Date(value).toLocaleString('zh-CN', { hour12: false });
  }

  protected countJsonArray(value: string | undefined): number {
    if (!value) {
      return 0;
    }
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.length : 0;
    } catch {
      return 0;
    }
  }

  private applyFilters(): void {
    const keyword = this.q.keyword.trim().toLowerCase();
    const filtered = this.rawItems.filter((item) => {
      const text = [
        item.code,
        item.name,
        item.domains,
        item.urlPatterns,
        item.passwordPatterns,
        item.checkerConfig,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (keyword && !text.includes(keyword)) {
        return false;
      }
      if (this.q.status === 'enabled' && !item.enabled) {
        return false;
      }
      if (this.q.status === 'disabled' && item.enabled) {
        return false;
      }
      if (this.q.checker === 'enabled' && !item.checkerEnabled) {
        return false;
      }
      if (this.q.checker === 'disabled' && item.checkerEnabled) {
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

  private buildPayload(): CloudDiskType {
    const value = this.form.getRawValue();
    return {
      guid: value.guid,
      code: value.code.trim(),
      name: value.name.trim(),
      domains: value.domains.trim(),
      urlPatterns: value.urlPatterns.trim(),
      passwordPatterns: value.passwordPatterns.trim(),
      enabled: value.enabled,
      sort: value.sort,
      checkerEnabled: value.checkerEnabled,
      checkerConfig: value.checkerConfig.trim(),
    };
  }

  private validateJsonArray(value: string, label: string): boolean {
    const text = value.trim();
    if (!text) {
      return true;
    }
    try {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        this.message.error(`${label}必须是 JSON 数组`);
        return false;
      }
      return true;
    } catch {
      this.message.error(`${label}不是合法 JSON`);
      return false;
    }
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
}
