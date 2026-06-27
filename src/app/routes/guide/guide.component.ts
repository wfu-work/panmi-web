import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';

interface GuideStep {
  title: string;
  desc: string;
  path?: string;
  action?: string;
  fields: string[];
}

@Component({
  selector: 'app-guide',
  templateUrl: './guide.component.html',
  styleUrls: ['./guide.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SHARED_IMPORTS, TitleLabelComponent],
})
export class GuideComponent {
  protected readonly steps: GuideStep[] = [
    {
      title: '查看系统状态',
      desc: '先从工作台确认频道、插件、网盘类型和缓存状态，快速判断后端搜索链路是否可用。',
      path: '/dashboard',
      action: '打开工作台',
      fields: ['channels', 'plugins', 'cloud_disks', 'cache'],
    },
    {
      title: '执行聚合搜索',
      desc: '输入关键词调用后端搜索接口，查看聚合结果、来源信息、网盘链接和缓存命中状态。',
      path: '/search',
      action: '开始搜索',
      fields: ['kw', 'plugins', 'cloud_types', 'refresh'],
    },
    {
      title: '检测分享链接',
      desc: '把搜索结果中的链接或手工收集的链接粘贴进检测工具，批量判断可达、失效、锁定或不确定状态。',
      path: '/checker',
      action: '链接检测',
      fields: ['disk_type', 'url', 'password', 'proxy_url'],
    },
    {
      title: '维护频道来源',
      desc: '在频道管理中维护 TG、QQ、微博、RSS 和 Web 来源，后续采集任务会以数据库配置为准。',
      path: '/channels',
      action: '频道管理',
      fields: ['code', 'type', 'enabled', 'fetchIntervalMinutes'],
    },
    {
      title: '维护搜索插件',
      desc: '在插件管理中查看插件入口、启用状态、健康状态和熔断情况，后续可扩展新增和编辑表单。',
      path: '/plugins',
      action: '插件管理',
      fields: ['entry', 'timeoutMs', 'concurrency', 'healthStatus'],
    },
    {
      title: '配置网盘类型',
      desc: '网盘类型和识别规则由数据库维护，前端只读取和管理配置，不把平台规则写死在页面里。',
      path: '/cloud-disks',
      action: '网盘类型',
      fields: ['domains', 'urlPatterns', 'passwordPatterns', 'checkerEnabled'],
    },
    {
      title: '管理缓存',
      desc: '搜索缓存和链接检测缓存可在系统中心查看统计并手动清理，便于调试插件和规则变更。',
      path: '/system/cache',
      action: '缓存管理',
      fields: ['items', 'expired', 'next_expire', 'cleared'],
    },
    {
      title: '维护系统配置',
      desc: '系统配置入口对接后端 configs 接口，后续用于维护并发、超时、缓存 TTL、代理和认证开关。',
      path: '/system/settings',
      action: '系统配置',
      fields: ['search', 'cache', 'checker', 'security'],
    },
  ];

  protected readonly moduleItems = [
    {
      label: '资源搜索',
      path: '/search',
      desc: 'Panmi 的核心入口，用关键词聚合多个插件和来源结果。',
    },
    {
      label: '链接检测',
      path: '/checker',
      desc: '独立批量检测工具，减少对目标网盘的重复请求。',
    },
    {
      label: '配置管理',
      path: '/plugins',
      desc: '频道、插件和网盘类型都来自数据库配置，可动态启停。',
    },
    {
      label: '系统中心',
      path: '/system/overview',
      desc: '查看运行概览、缓存统计和系统配置入口。',
    },
  ];

  protected readonly apiGroups = [
    {
      label: '搜索',
      fields: ['POST /api/search', 'POST /api/check/links'],
    },
    {
      label: '配置',
      fields: ['/api/channels', '/api/plugins', '/api/cloud-disks'],
    },
    {
      label: '系统',
      fields: ['/api/system/overview', '/api/system/cache/stats', '/api/configs'],
    },
  ];

  protected readonly checks = [
    '频道、插件、网盘类型配置都以数据库为准，不从 YAML 或前端静态文件读取运行清单。',
    '私有接口由后端 private router 控制，前端通过 Authorization Bearer Token 调用。',
    '搜索页 F1 先提供最小搜索闭环，复杂筛选、链接分组和复制操作在后续里程碑完善。',
    '频道、插件、网盘类型 F1 先展示统计和首屏列表，完整 CRUD 与批量启停在 F3 展开。',
    '系统缓存清理会直接调用后端清理接口，执行前应确认当前是否正在调试缓存命中。',
    '旧模板业务目录暂时保留在代码中，但主菜单和主路由已经切换为 Panmi 模块。',
  ];
}
