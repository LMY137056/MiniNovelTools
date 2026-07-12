import type { DownloadFormat } from "@/services/novelApi";

/** 格式图标映射（使用 lucide 图标名，运行时动态加载） */
export interface FormatOption {
  id: DownloadFormat;
  name: string;
  nameEn: string;
  ext: string;
  description: string;
  requiresCalibre?: boolean;
}

export interface FormatGroup {
  id: string;
  name: string;
  nameEn: string;
  formats: FormatOption[];
}

/** 不支持生成的格式 */
export interface UnsupportedFormatInfo {
  id: string;
  name: string;
  ext: string;
  reason: string;
}

/** 所有支持的下载格式分类 */
export const FORMAT_GROUPS: FormatGroup[] = [
  {
    id: "common",
    name: "常用格式",
    nameEn: "Common",
    formats: [
      { id: "txt", name: "TXT 纯文本", nameEn: "TXT", ext: "txt", description: "体积小，兼容性高，手机快速看、备份存稿" },
      { id: "word", name: "Word 文档", nameEn: "Word", ext: "docx", description: "保留段落排版，适合码字投稿" },
      { id: "epub", name: "EPUB 电子书", nameEn: "EPUB", ext: "epub", description: "支持目录导航，精致电子书导入阅读器" },
    ],
  },
  {
    id: "kindle",
    name: "Kindle 格式",
    nameEn: "Kindle",
    formats: [
      { id: "mobi", name: "MOBI", nameEn: "MOBI", ext: "mobi", description: "Kindle 旧版通用格式，兼容性最好", requiresCalibre: true },
      { id: "azw3", name: "AZW3", nameEn: "AZW3", ext: "azw3", description: "Kindle 现代格式，支持丰富排版", requiresCalibre: true },
      { id: "prc", name: "PRC", nameEn: "PRC", ext: "prc", description: "Mobipocket 旧格式，早年掌上设备", requiresCalibre: true },
    ],
  },
  {
    id: "writing",
    name: "写作存稿",
    nameEn: "Writing",
    formats: [
      { id: "md", name: "Markdown", nameEn: "Markdown", ext: "md", description: "轻量标记排版，可一键转 txt/epub" },
      { id: "odt", name: "ODT", nameEn: "ODT", ext: "odt", description: "开源办公文档（LibreOffice），替代 Word" },
      { id: "rtf", name: "RTF", nameEn: "RTF", ext: "rtf", description: "富文本纯文字文档，WPS/记事本均可打开" },
      { id: "fb2", name: "FictionBook2", nameEn: "FB2", ext: "fb2", description: "XML 封装，俄语区主流，Calibre 可打开" },
    ],
  },
  {
    id: "archive",
    name: "压缩打包",
    nameEn: "Archive",
    formats: [
      { id: "htmlz", name: "HTMLZ", nameEn: "HTMLZ", ext: "htmlz", description: "压缩网页电子书，单文件 HTML 打包" },
      { id: "cbz", name: "CBZ", nameEn: "CBZ", ext: "cbz", description: "漫画/图文小说专用，ZIP 打包" },
      { id: "cbr", name: "CBR", nameEn: "CBR", ext: "cbr", description: "RAR 压缩漫画格式", requiresCalibre: true },
    ],
  },
  {
    id: "legacy",
    name: "遗留/特殊格式",
    nameEn: "Legacy",
    formats: [
      { id: "chm", name: "CHM", nameEn: "CHM", ext: "chm", description: "Windows 编译帮助文档，电脑才能打开", requiresCalibre: true },
      { id: "umd", name: "UMD", nameEn: "UMD", ext: "umd", description: "国产按键机经典小说格式，塞班手机/MP4 主流" },
      { id: "jar", name: "JAR", nameEn: "JAR", ext: "jar", description: "Java 手机电子书，老式功能机使用" },
      { id: "exe", name: "EXE 阅读器", nameEn: "EXE", ext: "hta", description: "自包含阅读器（HTA 格式），双击直接阅读，Windows 专用" },
    ],
  },
];

/** 不支持生成的格式（私有/加密/已淘汰无工具） */
export const UNSUPPORTED_FORMATS: UnsupportedFormatInfo[] = [
  { id: "kfx", name: "KFX", ext: ".kfx", reason: "亚马逊最新加密格式，仅亚马逊可生成，第三方无法创建" },
  { id: "tpz", name: "TPZ", ext: ".tpz", reason: "早期 Kindle 压缩加密 mobi 衍生格式，已淘汰，无创建工具" },
  { id: "lit", name: "LIT", ext: ".lit", reason: "微软 Reader 专属格式，2012 年停止支持，无创建工具" },
  { id: "htxt", name: "HTXT", ext: ".htxt", reason: "汉王电纸书私有格式，无公开规范" },
  { id: "hsb", name: "HSB", ext: ".hsb", reason: "HandStory 老式掌上书私有格式，无公开规范" },
  { id: "sky", name: "SKY", ext: ".sky", reason: "小众分章小说私有封装格式，无公开规范" },
];

/** 所有支持的格式 ID 列表 */
export const ALL_FORMAT_IDS: DownloadFormat[] = FORMAT_GROUPS.flatMap((g) => g.formats.map((f) => f.id));

/** 根据格式 ID 获取格式信息 */
export function getFormatInfo(id: DownloadFormat): FormatOption | undefined {
  for (const group of FORMAT_GROUPS) {
    const found = group.formats.find((f) => f.id === id);
    if (found) return found;
  }
  return undefined;
}

/** 根据格式 ID 获取扩展名 */
export function getFormatExt(id: DownloadFormat): string {
  return getFormatInfo(id)?.ext || "txt";
}
