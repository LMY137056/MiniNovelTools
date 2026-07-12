import fs from 'fs';

/**
 * 所有支持的下载格式
 * - txt / word / epub: 原有格式
 * - md / fb2 / rtf: 纯文本格式
 * - htmlz / cbz / odt / jar: 压缩包格式
 * - mobi / azw3 / prc / cbr / chm: 依赖 Calibre CLI 转换
 * - umd / exe: 遗留格式
 */
export type DownloadFormat =
  | 'txt' | 'word' | 'epub'
  | 'md' | 'fb2' | 'rtf'
  | 'htmlz' | 'cbz' | 'odt' | 'jar'
  | 'mobi' | 'azw3' | 'prc' | 'cbr' | 'chm'
  | 'umd' | 'exe';

export interface NovelMeta {
  title: string;
  author: string;
  intro?: string;
  cover?: string;
  category?: string;
}

export interface ChapterContent {
  index: number;
  title: string;
  content: string;
}

export interface FormatWriter {
  /** 文件扩展名（不含点） */
  ext: string;
  /** 格式说明 */
  description: string;
  /** 是否依赖 Calibre CLI */
  requiresCalibre?: boolean;
  /** 是否流式写入（TXT 专用，其他格式收集后统一写入） */
  streaming?: boolean;
  /** 写入文件 */
  write: (
    filePath: string,
    novel: NovelMeta,
    chapters: ChapterContent[]
  ) => Promise<void>;
}

/** HTML 转义工具 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** XML 转义工具 */
export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** 按段落拆分正文，返回非空段落数组 */
export function splitParagraphs(content: string): string[] {
  return content.split(/\n+/).filter((p) => p.trim());
}

/** 同步写文件 Promise 包装 */
export function writeFileSyncAsync(filePath: string, data: string | Buffer, encoding?: BufferEncoding): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      fs.writeFileSync(filePath, data, encoding);
      resolve();
    } catch (e) {
      reject(e);
    }
  });
}
