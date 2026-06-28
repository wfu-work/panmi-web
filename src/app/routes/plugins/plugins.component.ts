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
  PluginConfigField,
  PluginHealthStatus,
  PluginMetadata,
  PluginStats,
  SearchPlugin,
} from '@shared/types/panmi';
import { NzMessageService } from 'ng-zorro-antd/message';
import { catchError, finalize, forkJoin, of, switchMap } from 'rxjs';

import { PluginsService } from './plugins.service';

interface PluginQuery {
  keyword: string;
  health: string;
  status: string;
  page: number;
  size: number;
}

interface HealthOption {
  label: string;
  value: PluginHealthStatus;
}

@Component({
  selector: 'app-plugins',
  templateUrl: './plugins.component.html',
  styleUrls: ['./plugins.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class PluginsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly pluginsService = inject(PluginsService);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected loading = false;
  protected saving = false;
  protected stats: PluginStats | null = null;
  protected rawItems: SearchPlugin[] = [];
  protected items: SearchPlugin[] = [];
  protected total = 0;
  protected selectedGuids = new Set<string>();
  protected drawerVisible = false;
  protected editing: SearchPlugin | null = null;
  protected pluginMetadata: PluginMetadata[] = [];
  protected configValues: Record<string, unknown> = {};
  protected showAdvancedConfig = false;
  protected readonly pageSizeOptions = [5, 10, 20, 50, 100];

  protected readonly healthOptions: HealthOption[] = [
    { label: '未知', value: 'unknown' },
    { label: '正常', value: 'ok' },
    { label: '异常', value: 'error' },
    { label: '熔断', value: 'circuit_open' },
  ];

  protected readonly q: PluginQuery = {
    keyword: '',
    health: '',
    status: '',
    page: 1,
    size: 10,
  };

  protected readonly form = this.fb.nonNullable.group({
    guid: [''],
    code: ['', [Validators.required]],
    name: ['', [Validators.required]],
    entry: ['', [Validators.required]],
    enabled: [true],
    sort: [100],
    timeoutMs: [8000],
    concurrency: [1],
    rateLimit: [''],
    config: [''],
    seedSource: [''],
    healthStatus: ['unknown'],
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading = true;
    forkJoin({
      stats: this.pluginsService.stats(),
      items: this.pluginsService.all(),
      metadata: this.pluginsService.metadata().pipe(catchError(() => of([] as PluginMetadata[]))),
    })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: ({ stats, items, metadata }) => {
          this.stats = stats;
          this.pluginMetadata = Array.isArray(metadata) ? metadata : [];
          this.rawItems = [...items].sort((left, right) => {
            const sortDiff = (left.sort ?? 0) - (right.sort ?? 0);
            return sortDiff === 0 ? left.code.localeCompare(right.code) : sortDiff;
          });
          this.selectedGuids.clear();
          this.applyFilters();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '读取插件列表失败'),
      });
  }

  protected search(): void {
    this.q.page = 1;
    this.applyFilters();
  }

  protected resetQuery(): void {
    this.q.keyword = '';
    this.q.health = '';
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
      entry: 'builtin:',
      enabled: true,
      sort: 100,
      timeoutMs: 8000,
      concurrency: 1,
      rateLimit: '',
      config: '',
      seedSource: '',
      healthStatus: 'unknown',
    });
    this.configValues = this.defaultConfigValues('builtin:');
    this.showAdvancedConfig = false;
    this.drawerVisible = true;
  }

  protected openEdit(item: SearchPlugin): void {
    this.editing = item;
    this.form.reset({
      guid: item.guid,
      code: item.code,
      name: item.name,
      entry: item.entry,
      enabled: item.enabled,
      sort: item.sort ?? 100,
      timeoutMs: item.timeoutMs ?? 8000,
      concurrency: item.concurrency ?? 1,
      rateLimit: item.rateLimit ?? '',
      config: item.config ?? '',
      seedSource: item.seedSource ?? '',
      healthStatus: item.healthStatus ?? 'unknown',
    });
    this.configValues = this.parseConfigValues(item.config);
    this.ensureSchemaDefaults();
    this.showAdvancedConfig = this.advancedFields().some((field) => this.hasConfigValue(field.key));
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
    if (!this.validateConfigFields()) {
      return;
    }
    const payload = this.buildPayload();
    this.saving = true;
    const request = this.editing
      ? this.pluginsService
          .update(this.editing.guid, payload)
          .pipe(
            switchMap(() =>
              this.pluginsService.updateEnabled(this.editing?.guid ?? '', payload.enabled),
            ),
          )
      : this.pluginsService.create(payload);
    request
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.message.success(this.editing ? '插件已更新' : '插件已创建');
          this.drawerVisible = false;
          this.load();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '保存插件失败'),
      });
  }

  protected toggleEnabled(item: SearchPlugin): void {
    this.pluginsService.updateEnabled(item.guid, !item.enabled).subscribe({
      next: () => {
        this.message.success(item.enabled ? '插件已禁用' : '插件已启用');
        this.load();
      },
      error: (err) => this.message.error(err?.msg || err?.message || '更新插件状态失败'),
    });
  }

  protected remove(item: SearchPlugin): void {
    this.pluginsService.remove(item.guid).subscribe({
      next: () => {
        this.message.success('插件已删除');
        this.load();
      },
      error: (err) => this.message.error(err?.msg || err?.message || '删除插件失败'),
    });
  }

  protected resetHealth(item: SearchPlugin): void {
    this.loading = true;
    this.pluginsService
      .resetHealth(item.guid)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.message.success(`${item.name || item.code} 已重置健康状态`);
          this.load();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '重置插件健康状态失败'),
      });
  }

  protected batchUpdateEnabled(enabled: boolean): void {
    const guids = [...this.selectedGuids];
    if (guids.length === 0) {
      this.message.warning('请先选择插件');
      return;
    }
    this.loading = true;
    this.pluginsService
      .batchUpdateEnabled({ guids, enabled })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.message.success(`已更新 ${res.updated} 个插件`);
          this.load();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '批量更新插件失败'),
      });
  }

  protected batchResetHealth(): void {
    this.resetHealthByGuids([...this.selectedGuids], '请先选择插件', '已重置');
  }

  protected resetCircuitOpen(): void {
    const guids = this.rawItems
      .filter((item) => item.healthStatus === 'circuit_open')
      .map((item) => item.guid);
    this.resetHealthByGuids(guids, '当前没有熔断插件', '已重置熔断插件');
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

  protected healthLabel(value: string | undefined): string {
    if (!value) {
      return '未知';
    }
    return this.healthOptions.find((item) => item.value === value)?.label || value;
  }

  protected healthClass(value: string | undefined): string {
    switch (value) {
      case 'ok':
        return 'health-ok';
      case 'error':
        return 'health-error';
      case 'circuit_open':
        return 'health-circuit';
      default:
        return 'health-unknown';
    }
  }

  protected formatTime(value: number | undefined): string {
    if (!value) {
      return '-';
    }
    return new Date(value).toLocaleString('zh-CN', { hour12: false });
  }

  protected selectedMetadata(): PluginMetadata | undefined {
    const code = this.form.controls.code.value.trim();
    return (this.pluginMetadata ?? []).find((item) => item.code === code);
  }

  protected configFields(): PluginConfigField[] {
    return this.selectedMetadata()?.schema ?? [];
  }

  protected basicFields(): PluginConfigField[] {
    return this.configFields().filter((field) => !field.advanced);
  }

  protected advancedFields(): PluginConfigField[] {
    return this.configFields().filter((field) => field.advanced);
  }

  protected fieldValue(key: string): string {
    const value = this.configValues[key];
    if (value === undefined || value === null) {
      return '';
    }
    if (typeof value === 'string') {
      return value;
    }
    return JSON.stringify(value, null, 2);
  }

  protected updateFieldValue(field: PluginConfigField, value: string): void {
    this.configValues = {
      ...this.configValues,
      [field.key]: value,
    };
  }

  protected configDescription(): string {
    const metadata = this.selectedMetadata();
    if (!metadata) {
      return '该插件暂未提供配置表单，可使用高级原始 JSON 配置。';
    }
    return metadata.description || '按插件提供的配置项填写。高级字段通常可以留空。';
  }

  protected pluginAddress(item: SearchPlugin): string {
    const config = this.parseConfigValues(item.config);
    const configuredEndpoint = this.stringValue(config['endpoint']);
    if (configuredEndpoint && !configuredEndpoint.startsWith('builtin:')) {
      return configuredEndpoint;
    }

    const metadata = this.metadataFor(item.code);
    const endpointField = metadata?.schema?.find((field) => field.key === 'endpoint');
    const builtinEndpoint = this.stringValue(endpointField?.default || endpointField?.placeholder);
    if (builtinEndpoint && !builtinEndpoint.startsWith('builtin:')) {
      return builtinEndpoint;
    }

    return metadata?.homepage || '';
  }

  protected pluginAddressHref(address: string): string {
    if (!/^https?:\/\//i.test(address)) {
      return '#';
    }
    return address.replace(/\{(?:kw|keyword)\}|{{(?:kw|keyword)}}|%s/g, '');
  }

  protected entryChange(): void {
    const code = this.form.controls.code.value.trim();
    const entry = this.form.controls.entry.value.trim();
    if (code && (!entry || entry === 'builtin:')) {
      this.form.controls.entry.setValue(`builtin:${code}`);
    }
    this.ensureSchemaDefaults();
  }

  private applyFilters(): void {
    const keyword = this.q.keyword.trim().toLowerCase();
    const filtered = this.rawItems.filter((item) => {
      const text = [
        item.code,
        item.name,
        item.entry,
        this.pluginAddress(item),
        item.seedSource,
        item.healthStatus,
        item.lastError,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (keyword && !text.includes(keyword)) {
        return false;
      }
      if (this.q.health && (item.healthStatus || 'unknown') !== this.q.health) {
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

  private buildPayload(): SearchPlugin {
    const value = this.form.getRawValue();
    return {
      guid: value.guid,
      code: value.code.trim(),
      name: value.name.trim(),
      entry: value.entry.trim(),
      enabled: value.enabled,
      sort: value.sort,
      timeoutMs: value.timeoutMs,
      concurrency: value.concurrency,
      rateLimit: value.rateLimit.trim(),
      config: this.buildConfigText(),
      seedSource: value.seedSource.trim(),
      healthStatus: value.healthStatus,
    };
  }

  private parseConfigValues(value: string | undefined): Record<string, unknown> {
    const text = (value || '').trim();
    if (!text) {
      return {};
    }
    try {
      const parsed = JSON.parse(text);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  private defaultConfigValues(entry: string): Record<string, unknown> {
    const code = entry.replace(/^builtin:/, '').trim();
    const metadata = this.metadataFor(code);
    const values: Record<string, unknown> = {};
    for (const field of metadata?.schema ?? []) {
      if (field.default !== undefined) {
        values[field.key] = field.default;
      }
    }
    return values;
  }

  private ensureSchemaDefaults(): void {
    const values = {
      ...this.defaultConfigValues(this.form.controls.entry.value),
      ...this.configValues,
    };
    this.configValues = values;
  }

  private buildConfigText(): string {
    const values: Record<string, unknown> = {};
    for (const [key, rawValue] of Object.entries(this.configValues)) {
      if (rawValue === undefined || rawValue === null || rawValue === '') {
        continue;
      }
      const field = this.configFields().find((item) => item.key === key);
      if (field?.advanced && !this.showAdvancedConfig) {
        continue;
      }
      if (field?.type === 'json') {
        values[key] = this.parseJsonField(String(rawValue)).value;
      } else {
        values[key] = rawValue;
      }
    }
    return JSON.stringify(values, null, 2);
  }

  private validateConfigFields(): boolean {
    for (const field of this.configFields()) {
      if (field.advanced && !this.showAdvancedConfig) {
        continue;
      }
      const value = this.fieldValue(field.key).trim();
      if (field.required && !value) {
        this.message.error(`请输入${field.label}`);
        return false;
      }
      if (field.type === 'json' && value && !this.parseJsonField(value).ok) {
        this.message.error(`${field.label}不是合法 JSON`);
        return false;
      }
    }
    return true;
  }

  private resetHealthByGuids(guids: string[], emptyMessage: string, successPrefix: string): void {
    if (guids.length === 0) {
      this.message.warning(emptyMessage);
      return;
    }
    this.loading = true;
    this.pluginsService
      .batchResetHealth({ guids })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.message.success(`${successPrefix} ${res.updated} 个插件`);
          this.selectedGuids.clear();
          this.load();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '批量重置插件健康状态失败'),
      });
  }

  private parseJsonField(value: string): { ok: boolean; value?: unknown } {
    const text = value.trim();
    if (!text) {
      return { ok: true };
    }
    try {
      return { ok: true, value: JSON.parse(text) };
    } catch {
      return { ok: false };
    }
  }

  private hasConfigValue(key: string): boolean {
    const value = this.configValues[key];
    return value !== undefined && value !== null && value !== '';
  }

  private metadataFor(code: string): PluginMetadata | undefined {
    return (this.pluginMetadata ?? []).find((item) => item.code === code);
  }

  private stringValue(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
  }
}
