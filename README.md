# Panmi Web 前端模块规划

Panmi Web 是 Panmi 全网网盘资源搜索系统的前端管理与搜索入口。前端目标不是做营销首页，而是提供一个高效、清晰、可反复使用的资源搜索与后台配置工作台：用户可以搜索公开网盘分享资源，查看聚合结果，检测链接状态；管理员可以维护频道、插件、网盘类型和系统缓存。

当前项目基于 Angular、ng-alain、NG-ZORRO 和 @delon 生态搭建，适合作为后台管理与工具型应用继续演进。

## 技术栈

- 框架：Angular 21
- UI 组件：NG-ZORRO
- 管理框架：ng-alain / @delon
- 表格与表单：@delon/abc ST、@delon/form SF
- 图表：ECharts
- 状态与异步：RxJS + Angular Service
- 路由：Angular Router，按业务模块 lazy load
- 鉴权：@delon/auth，沿用 Bearer Token
- 样式：Less + ng-alain 主题体系
- 测试：Vitest / Angular test runner，后续可补 Playwright e2e
- 包管理：pnpm

## 产品定位

前端分为两类使用场景：

- 搜索使用场景：面向普通使用者，重点是快速搜索、过滤、复制链接、查看链接状态。
- 后台管理场景：面向管理员，重点是维护数据源配置、插件状态、网盘识别规则和系统运行状态。

资源文件本体不在前端展示或托管。前端只展示后端聚合到的公开分享链接、来源信息、检测状态和管理配置。

## 模块总览

```text
panmi-web/
  src/app/
    core/                 请求拦截、鉴权、启动初始化
    layout/               ng-alain 布局
    routes/
      search/             聚合搜索
      checker/            链接检测工具
      channels/           频道管理
      plugins/            搜索插件管理
      cloud-disks/        网盘类型管理
      system/             系统概览、缓存管理、系统配置
      passport/           登录、注册、回调
      exception/          异常页
    shared/
      api/                可选：统一 API client
      types/              Panmi DTO 类型
      components/         可复用业务组件
      pipes/              状态、时间、网盘类型展示 pipe
```

旧模板中的 `datasources`、`sync`、`backups`、`ops` 等业务路由已清理，当前路由只保留 Panmi 搜索、检测、配置管理、系统中心，以及通用的 layout、passport、exception 骨架。

## 路由规划

### 搜索与工具

| 路由 | 模块 | 说明 |
| --- | --- | --- |
| `/dashboard` | 工作台 | 展示搜索量、插件状态、缓存状态、频道数量等摘要 |
| `/search` | 聚合搜索 | 关键词搜索、来源筛选、插件筛选、网盘类型筛选、结果列表 |
| `/checker` | 链接检测 | 手动输入或批量粘贴网盘链接，调用检测接口返回状态 |

### 后台配置

| 路由 | 模块 | 说明 |
| --- | --- | --- |
| `/channels` | 频道管理 | TG、QQ、微博、RSS、Web 频道的列表、创建、编辑、启停、批量启停 |
| `/plugins` | 插件管理 | 搜索插件列表、入口配置、超时、并发、健康状态、启停、批量启停 |
| `/cloud-disks` | 网盘类型 | 网盘类型、域名规则、链接正则、提取码规则、检测开关 |
| `/system/overview` | 系统概览 | 对接后端 `/api/system/overview` |
| `/system/cache` | 缓存管理 | 搜索缓存、链接检测缓存统计与清理 |
| `/system/settings` | 系统配置 | 对接 `/api/configs`，维护运行参数 |

### 鉴权与异常

| 路由 | 模块 | 说明 |
| --- | --- | --- |
| `/passport/login` | 登录 | 获取 token，写入 @delon/auth |
| `/passport/register` | 注册 | 可按后端能力决定是否保留 |
| `/exception/403` | 无权限 | Token 无效或权限不足 |
| `/exception/404` | 未找到 | 路由不存在 |
| `/exception/500` | 服务异常 | 后端错误兜底页 |

## 页面模块设计

### 1. 工作台 Dashboard

目标：打开后台后快速知道系统是否健康。

功能点：

- 频道总数、启用数、禁用数。
- 插件总数、启用数、健康状态分布。
- 网盘类型总数、启用数。
- 搜索缓存和链接检测缓存数量。
- 最近错误插件、熔断插件提示。
- 快捷入口：搜索、插件管理、频道管理、缓存清理。

后端接口：

- `GET /api/system/overview`
- `GET /api/channels/stats`
- `GET /api/plugins/stats`
- `GET /api/cloud-disks/stats`

### 2. 聚合搜索 Search

目标：提供类似 PanSou 的核心搜索体验。

功能点：

- 关键词输入，支持回车搜索。
- 来源类型筛选：全部、频道、插件、本地索引，按后端能力逐步开放。
- 插件多选：从 `/api/plugins/list/all` 读取启用插件。
- 网盘类型多选：从 `/api/cloud-disks/list/all` 读取启用网盘类型。
- 高级过滤：包含关键词、排除关键词、强制刷新。
- 结果列表：标题、摘要、来源、时间、标签、评分。
- 链接分组：按阿里云盘、夸克网盘等类型聚合展示。
- 操作：复制链接、复制提取码、检测链接、打开来源。
- 状态：显示 `unknown`、`ok`、`bad`、`locked`、`unsupported`、`uncertain`。

后端接口：

- `POST /api/search`
- `POST /api/check/links`
- `GET /api/plugins/list/all`
- `GET /api/cloud-disks/list/all`

### 3. 链接检测 Checker

目标：提供独立的批量链接检测工具。

功能点：

- 多行文本粘贴链接。
- 自动识别网盘类型，允许手动指定类型。
- 支持提取码输入。
- 支持代理 URL 输入，可折叠为高级选项。
- 检测结果表格：网盘类型、URL、状态、消息、检测时间、缓存命中。
- 支持复制失败链接、复制有效链接。

后端接口：

- `POST /api/check/links`

### 4. 频道管理 Channels

目标：维护搜索资源来源中的频道配置。

功能点：

- 分页列表、关键词查询。
- 按类型筛选：telegram、qq、weibo、rss、web。
- 新增、编辑、删除。
- 单个启用/禁用。
- 批量启用/禁用。
- 排序权重、采集间隔、增量游标、扩展配置。
- 查看最近错误和更新时间。

后端接口：

- `GET /api/channels/list`
- `GET /api/channels/list/all`
- `GET /api/channels/:guid`
- `POST /api/channels`
- `PUT /api/channels/:guid`
- `DELETE /api/channels/:guid`
- `PUT /api/channels/:guid/enabled`
- `PUT /api/channels/batch/enabled`
- `GET /api/channels/stats`

### 5. 插件管理 Plugins

目标：维护搜索插件配置和运行状态。

功能点：

- 分页列表、关键词查询。
- 新增、编辑、删除。
- 单个启用/禁用。
- 批量启用/禁用。
- 配置入口：`builtin:<code>`、HTTP API、脚本路径等。
- 配置超时时间、并发数、限流参数。
- 展示健康状态：unknown、ok、error、circuit_open。
- 展示最近成功时间、最近错误。
- 支持按状态快速筛选。

后端接口：

- `GET /api/plugins/list`
- `GET /api/plugins/list/all`
- `GET /api/plugins/:guid`
- `POST /api/plugins`
- `PUT /api/plugins/:guid`
- `DELETE /api/plugins/:guid`
- `PUT /api/plugins/:guid/enabled`
- `PUT /api/plugins/batch/enabled`
- `GET /api/plugins/stats`

### 6. 网盘类型 Cloud Disks

目标：动态维护网盘识别规则，而不是写死在前端或 YAML 中。

功能点：

- 网盘类型列表。
- 新增、编辑、删除。
- 单个启用/禁用。
- 批量启用/禁用。
- 配置平台编码、名称、域名规则、链接正则、提取码正则。
- 配置检测开关和检测参数。
- 正则规则编辑时提供 JSON 文本校验。

默认关注：

- 阿里云盘：`aliyun`
- 夸克网盘：`quark`

后续扩展：

- 百度网盘、天翼云盘、UC、移动云盘、115、迅雷、123、PikPak、magnet、ed2k、others。

后端接口：

- `GET /api/cloud-disks/list`
- `GET /api/cloud-disks/list/all`
- `GET /api/cloud-disks/:guid`
- `POST /api/cloud-disks`
- `PUT /api/cloud-disks/:guid`
- `DELETE /api/cloud-disks/:guid`
- `PUT /api/cloud-disks/:guid/enabled`
- `PUT /api/cloud-disks/batch/enabled`
- `GET /api/cloud-disks/stats`

### 7. 系统中心 System

目标：提供系统运维与运行状态查看入口。

功能点：

- 系统概览：频道、插件、网盘类型、缓存、版本号。
- 缓存管理：查看搜索缓存和链接检测缓存数量、过期数量、最近过期时间。
- 清理缓存：清理搜索缓存、清理链接检测缓存。
- 系统配置：维护后端 `/api/configs` 暴露的高级配置。

后端接口：

- `GET /api/system/overview`
- `GET /api/system/cache/stats`
- `DELETE /api/system/cache/search`
- `DELETE /api/system/cache/checker`
- `GET /api/configs`
- `POST /api/configs`

## API 与类型规划

前端应建立统一的 Panmi DTO 类型，避免组件里到处写散装 interface。

建议文件：

```text
src/app/shared/types/panmi.ts
src/app/shared/types/search.ts
src/app/shared/types/channel.ts
src/app/shared/types/plugin.ts
src/app/shared/types/cloud-disk.ts
src/app/shared/types/system.ts
```

服务层建议按资源拆分：

```text
src/app/routes/search/search.service.ts
src/app/routes/checker/link-check.service.ts
src/app/routes/channels/channels.service.ts
src/app/routes/plugins/plugins.service.ts
src/app/routes/cloud-disks/cloud-disks.service.ts
src/app/routes/system/system.service.ts
```

统一响应结构按后端 `response.Response` 包装：

```ts
export interface ApiResponse<T> {
  code?: number;
  data: T;
  msg?: string;
}
```

分页结构：

```ts
export interface PageResult<T> {
  data: T[];
  total: number;
  page: number;
  size: number;
}
```

## UI 交互原则

- 第一屏直接进入可操作的工作台或搜索，不做营销落地页。
- 后台页面使用紧凑、可扫描的表格和筛选栏。
- 高频操作使用图标按钮，并提供 tooltip。
- 批量操作必须显示已选数量，并在危险操作前二次确认。
- 长文本配置，例如正则和 JSON，使用抽屉或弹窗编辑，不挤在表格里。
- 搜索结果优先展示真实资源标题、网盘类型、链接状态和操作按钮。
- 状态颜色统一：
  - `ok`：绿色
  - `bad`：红色
  - `locked`：橙色
  - `unsupported`：灰色
  - `uncertain`：蓝色
  - `unknown`：默认灰蓝

## 导航菜单规划

```text
工作台
资源搜索
链接检测
配置管理
  频道管理
  插件管理
  网盘类型
系统中心
  系统概览
  缓存管理
  系统配置
```

后续如果加入用户收藏、搜索历史、本地索引，再增加：

```text
个人空间
  搜索历史
  收藏资源
索引管理
  资源索引
  采集任务
```

## 里程碑

### F1：前端骨架整理

- 替换 `DataSync` 命名为 `Panmi`。
- 清理或隐藏无关模板菜单。
- 调整 layout 菜单为 Panmi 模块。
- 确认 `/api` 代理到本地 `panmi-go`。
- 建立 Panmi DTO 和基础 API service。

### F2：搜索体验

- 完成 `/search` 页面。
- 完成关键词搜索、筛选、分页。
- 完成结果列表、网盘链接分组、复制操作。
- 完成搜索结果内联链接检测。

### F3：后台资源管理

- 完成频道管理。
- 完成插件管理。
- 完成网盘类型管理。
- 完成新增、编辑、删除、单个启停、批量启停。
- 完成统计卡片和列表筛选。

### F4：系统中心

- 完成系统概览。
- 完成缓存统计与清理。
- 完成系统配置读取和保存。
- 完成异常、空状态、加载状态处理。

### F5：质量与发布

- 补充核心 service 单元测试。
- 补充搜索和管理页面 e2e 测试。
- 优化移动端窄屏体验。
- 增加生产构建说明和 Docker/Nginx 部署说明。

## 本地开发

安装依赖：

```bash
pnpm install
```

启动前端：

```bash
pnpm start
```

默认 API baseUrl：

```text
/api
```

开发时建议把代理指向本地后端：

```text
http://127.0.0.1:8765/api/
```

## 后端依赖

前端规划基于 `panmi-go` 已有接口：

- 搜索：`POST /api/search`
- 链接检测：`POST /api/check/links`
- 频道管理：`/api/channels`
- 插件管理：`/api/plugins`
- 网盘类型管理：`/api/cloud-disks`
- 系统中心：`/api/system`
- 系统配置：`/api/configs`

私有接口由后端 private router 控制，需要前端在请求头携带：

```http
Authorization: Bearer <token>
```
