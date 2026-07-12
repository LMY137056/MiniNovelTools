# 小说一键下载器 (Novel Downloader)

基于 TypeScript + ARIA2 的小说一键下载工具，支持多小说源、并发下载、文本合并输出。

## 功能特性

- **多源支持**: 模块化小说源架构，目前已内置追书神器源，可轻松扩展
- **ARIA2 加速**: 支持通过 ARIA2 RPC 进行高速并发下载
- **一键下载**: 简单命令即可完成搜索→下载→合并全流程
- **进度显示**: 实时下载进度条和状态提示
- **自动合并**: 自动将所有章节合并为单个 TXT 文件
- **文本清洗**: 自动清理多余空行、广告和章节标题重复

## 项目结构

```
src/
├── aria2/
│   ├── client.ts        # ARIA2 RPC 客户端
│   └── index.ts
├── downloader/
│   └── index.ts         # 下载器核心逻辑
├── sources/
│   ├── manager.ts       # 源管理器
│   ├── zhuishushenqi.ts # 追书神器源
│   └── index.ts
├── types/
│   └── index.ts         # TypeScript 类型定义
└── index.ts             # CLI 主入口
```

## 安装

```bash
npm install
npm run build
```

或者直接使用开发模式：

```bash
npm run dev -- --help
```

## 使用方法

### 1. 搜索小说

```bash
node dist/index.js search "斗破苍穹"
# 或指定来源
node dist/index.js search "斗破苍穹" --source zhuishushenqi
```

### 2. 下载小说

```bash
node dist/index.js download <小说ID> --source zhuishushenqi --output ./downloads
```

**常用参数:**

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `-s, --source` | 小说源 ID | `zhuishushenqi` |
| `-o, --output` | 输出目录 | `./downloads` |
| `-c, --concurrency` | 并发下载数 | `5` |
| `--aria2` | 使用 ARIA2 加速 | `false` |
| `--aria2-rpc` | ARIA2 RPC 地址 | `http://localhost:6800/jsonrpc` |
| `--aria2-secret` | ARIA2 密钥 | (空) |

### 3. 使用 ARIA2 加速下载

首先启动 ARIA2 RPC 服务:

```bash
aria2c --enable-rpc --rpc-listen-all=true --rpc-allow-origin-all
```

然后使用 `--aria2` 参数下载:

```bash
node dist/index.js download <小说ID> --aria2 --concurrency 10
```

### 4. 查看可用小说源

```bash
node dist/index.js sources
```

### 5. 检查 ARIA2 状态

```bash
node dist/index.js aria2-status
```

## 支持的小说源

| 源 ID | 名称 | 状态 |
|-------|------|------|
| `zhuishushenqi` | 追书神器 | ✅ 可用 |

## 扩展小说源

实现 `NovelSource` 接口即可添加新的小说源：

```typescript
import { NovelSource, SearchResult, NovelInfo, ChapterInfo, ChapterContent } from './types';

export class MySource implements NovelSource {
  readonly id = 'mysource';
  readonly name = '我的小说源';

  async search(keyword: string): Promise<SearchResult[]> { /* ... */ }
  async getNovelInfo(id: string): Promise<NovelInfo> { /* ... */ }
  async getChapterList(id: string): Promise<ChapterInfo[]> { /* ... */ }
  async getChapterContent(chapterId: string, novelId?: string): Promise<ChapterContent> { /* ... */ }
}
```

然后在 `src/sources/manager.ts` 中注册即可。

## License

MIT
