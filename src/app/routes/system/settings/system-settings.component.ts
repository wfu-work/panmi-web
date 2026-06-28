import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { SystemConfig } from '@shared/types/panmi';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';

import { SystemService } from '../system.service';

interface RuntimeProxyConfig {
  enabled: boolean;
  url: string;
}

type RuntimeConfigValue = Record<string, unknown> & {
  proxy?: Record<string, unknown> | null;
};

@Component({
  selector: 'app-system-settings',
  templateUrl: './system-settings.component.html',
  styleUrls: ['./system-settings.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class SystemSettingsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly systemService = inject(SystemService);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected loading = false;
  protected saving = false;
  protected loadError = '';
  protected config: SystemConfig | null = null;

  protected readonly form = this.fb.nonNullable.group({
    guid: [''],
    key: ['', [Validators.required]],
    value: ['', [Validators.required]],
    proxyEnabled: [false],
    proxyUrl: [''],
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading = true;
    this.loadError = '';
    this.systemService
      .config()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (config) => {
          this.config = config;
          this.fillForm(config);
        },
        error: (err) => {
          this.loadError = err?.msg || err?.message || '读取系统配置失败';
          this.message.error(this.loadError);
        },
      });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const payload = this.buildPayload();
    if (!payload) {
      return;
    }
    this.saving = true;
    this.systemService
      .saveConfig(payload)
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.message.success('系统配置已保存');
          this.load();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '保存系统配置失败'),
      });
  }

  protected resetForm(): void {
    this.fillForm(this.config);
  }

  protected formatJson(): void {
    const config = this.parseRuntimeConfig(this.form.controls.value.value);
    if (!config) {
      this.message.error('配置值必须是合法 JSON 对象');
      return;
    }
    this.form.controls.value.setValue(JSON.stringify(this.mergeProxyConfig(config), null, 2));
  }

  protected proxyEnabled(): boolean {
    return this.form.controls.proxyEnabled.value;
  }

  protected valueKind(): string {
    const value = this.form.controls.value.value.trim();
    if (!value) {
      return '空值';
    }
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return 'JSON 数组';
      }
      if (parsed !== null && typeof parsed === 'object') {
        return 'JSON 对象';
      }
      return 'JSON 值';
    } catch {
      return this.looksLikeJson(value) ? 'JSON 待修正' : '文本';
    }
  }

  protected formatTime(value?: number): string {
    if (!value) {
      return '-';
    }
    return new Date(value).toLocaleString('zh-CN', { hour12: false });
  }

  private fillForm(config: SystemConfig | null): void {
    const value = config?.value ?? this.defaultConfigValue();
    const runtimeConfig = this.parseRuntimeConfig(value) ?? this.defaultRuntimeConfig();
    const proxy = this.readProxyConfig(runtimeConfig);
    this.form.reset({
      guid: config?.guid ?? '',
      key: config?.key ?? 'panmi.runtime',
      value: JSON.stringify({ ...runtimeConfig, proxy }, null, 2),
      proxyEnabled: proxy.enabled,
      proxyUrl: proxy.url,
    });
  }

  private buildPayload(): SystemConfig | null {
    const value = this.form.getRawValue();
    const runtimeConfig = this.parseRuntimeConfig(value.value);
    if (!runtimeConfig) {
      this.message.error('配置值必须是合法 JSON 对象');
      return null;
    }
    const proxyUrl = value.proxyUrl.trim();
    if (value.proxyEnabled && !proxyUrl) {
      this.message.error('开启代理后请输入代理地址');
      return null;
    }
    const mergedValue = JSON.stringify(
      {
        ...runtimeConfig,
        proxy: {
          enabled: value.proxyEnabled,
          url: proxyUrl,
        },
      },
      null,
      2,
    );
    this.form.controls.value.setValue(mergedValue);
    const payload: SystemConfig = {
      key: value.key.trim(),
      value: mergedValue,
    };
    if (value.guid) {
      payload.guid = value.guid;
    }
    return payload;
  }

  private looksLikeJson(value: string): boolean {
    const first = value.trim().charAt(0);
    return first === '{' || first === '[';
  }

  private defaultConfigValue(): string {
    return JSON.stringify(this.defaultRuntimeConfig(), null, 2);
  }

  private defaultRuntimeConfig(): RuntimeConfigValue {
    return {
      search: {
        timeoutMs: 8000,
        cacheTtlMinutes: 30,
      },
      checker: {
        timeoutMs: 6000,
        cacheTtlMinutes: 120,
      },
      proxy: {
        enabled: false,
        url: '',
      },
      auth: {
        enabled: true,
      },
    };
  }

  private parseRuntimeConfig(value: string): RuntimeConfigValue | null {
    const text = value.trim();
    if (!text) {
      return this.defaultRuntimeConfig();
    }
    try {
      const parsed: unknown = JSON.parse(text);
      if (this.isRecord(parsed) && !Array.isArray(parsed)) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  private mergeProxyConfig(config: RuntimeConfigValue): RuntimeConfigValue {
    return {
      ...config,
      proxy: {
        enabled: this.form.controls.proxyEnabled.value,
        url: this.form.controls.proxyUrl.value.trim(),
      },
    };
  }

  private readProxyConfig(config: RuntimeConfigValue): RuntimeProxyConfig {
    const proxy = this.isRecord(config.proxy) ? config.proxy : {};
    return {
      enabled: proxy['enabled'] === true,
      url: this.stringValue(proxy['url'] ?? proxy['proxyUrl'] ?? proxy['proxy_url']),
    };
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  private stringValue(value: unknown): string {
    return typeof value === 'string' ? value : '';
  }
}
