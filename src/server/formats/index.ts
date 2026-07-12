import type { DownloadFormat, FormatWriter } from './types';

// 导入所有格式写入器
import { txtWriter, wordWriter, epubWriter, markdownWriter, fb2Writer, rtfWriter } from './text';
import { htmlzWriter, cbzWriter, odtWriter, jarWriter } from './archive';
import { mobiWriter, azw3Writer, prcWriter, cbrWriter, chmWriter, isCalibreAvailable } from './calibre';
import { umdWriter, exeWriter } from './legacy';

// 重新导出类型和工具函数
export type { DownloadFormat, NovelMeta, ChapterContent, FormatWriter } from './types';
export { isCalibreAvailable } from './calibre';

/**
 * 格式注册表
 * 键 = DownloadFormat 名称，值 = FormatWriter 实现
 */
export const formatRegistry: Record<DownloadFormat, FormatWriter> = {
  // 原有格式
  txt: txtWriter,
  word: wordWriter,
  epub: epubWriter,

  // 纯文本格式
  md: markdownWriter,
  fb2: fb2Writer,
  rtf: rtfWriter,

  // 压缩包格式
  htmlz: htmlzWriter,
  cbz: cbzWriter,
  odt: odtWriter,
  jar: jarWriter,

  // Calibre 依赖格式
  mobi: mobiWriter,
  azw3: azw3Writer,
  prc: prcWriter,
  cbr: cbrWriter,
  chm: chmWriter,

  // 遗留格式
  umd: umdWriter,
  exe: exeWriter,
};

/**
 * 不支持生成的格式（私有/加密/已淘汰无工具）
 * 这些格式仅在 UI 中展示说明，不参与实际生成
 */
export interface UnsupportedFormat {
  id: string;
  name: string;
  ext: string;
  reason: string;
}

export const unsupportedFormats: UnsupportedFormat[] = [
  {
    id: 'kfx',
    name: 'KFX',
    ext: '.kfx',
    reason: '亚马逊最新加密格式，仅亚马逊可生成，第三方无法创建',
  },
  {
    id: 'tpz',
    name: 'TPZ',
    ext: '.tpz',
    reason: '早期 Kindle 压缩加密 mobi 衍生格式，已淘汰，无创建工具',
  },
  {
    id: 'lit',
    name: 'LIT',
    ext: '.lit',
    reason: '微软 Reader 专属格式，2012 年停止支持，无创建工具',
  },
  {
    id: 'htxt',
    name: 'HTXT',
    ext: '.htxt',
    reason: '汉王电纸书私有格式，无公开规范',
  },
  {
    id: 'hsb',
    name: 'HSB',
    ext: '.hsb',
    reason: 'HandStory 老式掌上书私有格式，无公开规范',
  },
  {
    id: 'sky',
    name: 'SKY',
    ext: '.sky',
    reason: '小众分章小说私有封装格式，无公开规范',
  },
];

/**
 * 所有格式分类信息（供前端展示用）
 */
export interface FormatCategory {
  id: string;
  name: string;
  nameEn: string;
  formats: { id: DownloadFormat; name: string; ext: string; description: string; requiresCalibre?: boolean }[];
}

export const formatCategories: FormatCategory[] = [
  {
    id: 'common',
    name: '常用格式',
    nameEn: 'Common',
    formats: [
      { id: 'txt', name: 'TXT 纯文本', ext: 'txt', description: '体积小，兼容性高，手机快速看、备份存稿' },
      { id: 'word', name: 'Word 文档', ext: 'docx', description: '保留段落排版，适合码字投稿' },
      { id: 'epub', name: 'EPUB 电子书', ext: 'epub', description: '支持目录导航，精致电子书导入阅读器' },
    ],
  },
  {
    id: 'kindle',
    name: 'Kindle 格式',
    nameEn: 'Kindle',
    formats: [
      { id: 'mobi', name: 'MOBI', ext: 'mobi', description: 'Kindle 旧版通用格式，兼容性最好', requiresCalibre: true },
      { id: 'azw3', name: 'AZW3', ext: 'azw3', description: 'Kindle 现代格式，支持丰富排版', requiresCalibre: true },
      { id: 'prc', name: 'PRC', ext: 'prc', description: 'Mobipocket 旧格式，早年掌上设备', requiresCalibre: true },
    ],
  },
  {
    id: 'writing',
    name: '写作存稿',
    nameEn: 'Writing',
    formats: [
      { id: 'md', name: 'Markdown', ext: 'md', description: '轻量标记排版，可一键转 txt/epub' },
      { id: 'odt', name: 'ODT', ext: 'odt', description: '开源办公文档（LibreOffice），替代 Word' },
      { id: 'rtf', name: 'RTF', ext: 'rtf', description: '富文本纯文字文档，WPS/记事本均可打开' },
      { id: 'fb2', name: 'FictionBook2', ext: 'fb2', description: 'XML 封装，俄语区主流，Calibre 可打开' },
    ],
  },
  {
    id: 'archive',
    name: '压缩打包',
    nameEn: 'Archive',
    formats: [
      { id: 'htmlz', name: 'HTMLZ', ext: 'htmlz', description: '压缩网页电子书，单文件 HTML 打包' },
      { id: 'cbz', name: 'CBZ', ext: 'cbz', description: '漫画/图文小说专用，ZIP 打包' },
      { id: 'cbr', name: 'CBR', ext: 'cbr', description: 'RAR 压缩漫画格式', requiresCalibre: true },
    ],
  },
  {
    id: 'legacy',
    name: '遗留/特殊格式',
    nameEn: 'Legacy',
    formats: [
      { id: 'chm', name: 'CHM', ext: 'chm', description: 'Windows 编译帮助文档，电脑才能打开', requiresCalibre: true },
      { id: 'umd', name: 'UMD', ext: 'umd', description: '国产按键机经典小说格式，塞班手机/MP4 主流' },
      { id: 'jar', name: 'JAR', ext: 'jar', description: 'Java 手机电子书，老式功能机使用' },
      { id: 'exe', name: 'EXE 阅读器', ext: 'hta', description: '自包含阅读器（HTA 格式），双击直接阅读，Windows 专用' },
    ],
  },
];

/**
 * 获取格式写入器
 */
export function getFormatWriter(format: string): FormatWriter | null {
  return formatRegistry[format as DownloadFormat] || null;
}

/**
 * 获取格式扩展名
 */
export function getFormatExt(format: string): string {
  const writer = formatRegistry[format as DownloadFormat];
  return writer?.ext || 'txt';
}

/**
 * 检查格式是否需要 Calibre
 */
export function formatRequiresCalibre(format: string): boolean {
  const writer = formatRegistry[format as DownloadFormat];
  return writer?.requiresCalibre || false;
}
