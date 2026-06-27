import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { CheckLinkResult } from '@shared/types/panmi';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';

import { LinkCheckService } from './link-check.service';

@Component({
  selector: 'app-link-checker',
  templateUrl: './checker.component.html',
  styleUrls: ['./checker.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class CheckerComponent {
  private readonly fb = inject(FormBuilder);
  private readonly checkerService = inject(LinkCheckService);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected loading = false;
  protected results: CheckLinkResult[] = [];

  protected readonly form = this.fb.nonNullable.group({
    urls: ['', [Validators.required]],
    diskType: [''],
    proxyUrl: [''],
    refresh: [false],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const items = value.urls
      .split('\n')
      .map((url) => url.trim())
      .filter(Boolean)
      .map((url) => ({
        url,
        disk_type: value.diskType.trim() || undefined,
      }));
    if (items.length === 0) {
      this.message.warning('请至少输入一个链接');
      return;
    }
    this.loading = true;
    this.checkerService
      .check({
        items,
        proxy_url: value.proxyUrl.trim() || undefined,
        refresh: value.refresh,
      })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response) => {
          this.results = response.results;
        },
        error: (err) => this.message.error(err?.msg || err?.message || '链接检测失败'),
      });
  }
}
