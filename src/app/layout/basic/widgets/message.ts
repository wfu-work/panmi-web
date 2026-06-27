import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NzBadgeModule } from 'ng-zorro-antd/badge';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzIconModule } from 'ng-zorro-antd/icon';

@Component({
  selector: 'header-message',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzBadgeModule, NzButtonModule, NzDropdownModule, NzEmptyModule, NzIconModule],
  template: `
    <div
      class="header-message"
      nz-dropdown
      nzTrigger="click"
      nzPlacement="bottomRight"
      [nzDropdownMenu]="menu"
    >
      <nz-badge [nzCount]="0" nzSize="small">
        <button type="button" class="header-message__trigger" aria-label="消息通知">
          <nz-icon nzType="bell" class="header-message__bell" />
        </button>
      </nz-badge>
    </div>

    <nz-dropdown-menu #menu="nzDropdownMenu">
      <div class="header-message-panel">
        <div class="header-message-panel__header">
          <div>
            <div class="header-message-panel__title">消息通知</div>
            <div class="header-message-panel__subtitle">F1 暂未接入实时通知</div>
          </div>
          <button nz-button nzType="link" class="header-message-panel__action" disabled>
            全部已读
          </button>
        </div>
        <div class="header-message-panel__empty">
          <nz-empty nzNotFoundImage="simple" nzNotFoundContent="暂无消息" />
        </div>
      </div>
    </nz-dropdown-menu>
  `,
  styles: `
    :host,
    .header-message {
      display: inline-flex;
      align-items: center;
    }

    .header-message__trigger {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      border: 0;
      background: transparent;
      cursor: pointer;
    }

    .header-message__bell {
      font-size: 18px;
    }

    .header-message-panel {
      width: 320px;
      overflow: hidden;
      border: 1px solid rgb(var(--nm-primary-rgb) / 8%);
      border-radius: 16px;
      background: rgb(255 255 255 / 96%);
      box-shadow: 0 18px 36px rgb(var(--nm-primary-rgb) / 12%);
      backdrop-filter: blur(16px);
    }

    .header-message-panel__header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 16px;
      border-bottom: 1px solid rgb(var(--nm-primary-rgb) / 7%);
      background: #fbfcff;
    }

    .header-message-panel__title {
      color: #203049;
      font-size: 16px;
      font-weight: 800;
      line-height: 1.3;
    }

    .header-message-panel__subtitle {
      margin-top: 4px;
      color: #81908a;
      font-size: 12px;
      font-weight: 600;
      line-height: 1.4;
    }

    .header-message-panel__action.ant-btn-link {
      height: auto;
      padding: 2px 0;
      font-weight: 700;
    }

    .header-message-panel__empty {
      padding: 18px 12px 8px;
    }
  `,
})
export class HeaderMessage {}
