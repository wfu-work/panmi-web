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
    if (!this.validateJsonLikeValue()) {
      return;
    }
    const payload = this.buildPayload();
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
    const value = this.form.controls.value.value.trim();
    if (!value) {
      return;
    }
    try {
      this.form.controls.value.setValue(JSON.stringify(JSON.parse(value), null, 2));
    } catch {
      this.message.error('配置值不是合法 JSON，无法格式化');
    }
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
    this.form.reset({
      guid: config?.guid ?? '',
      key: config?.key ?? 'panmi.runtime',
      value: config?.value ?? this.defaultConfigValue(),
    });
  }

  private buildPayload(): SystemConfig {
    const value = this.form.getRawValue();
    const payload: SystemConfig = {
      key: value.key.trim(),
      value: value.value.trim(),
    };
    if (value.guid) {
      payload.guid = value.guid;
    }
    return payload;
  }

  private validateJsonLikeValue(): boolean {
    const value = this.form.controls.value.value.trim();
    if (!value || !this.looksLikeJson(value)) {
      return true;
    }
    try {
      JSON.parse(value);
      return true;
    } catch {
      this.message.error('配置值看起来是 JSON，但格式不合法');
      return false;
    }
  }

  private looksLikeJson(value: string): boolean {
    const first = value.trim().charAt(0);
    return first === '{' || first === '[';
  }

  private defaultConfigValue(): string {
    return JSON.stringify(
      {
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
      },
      null,
      2,
    );
  }
}
