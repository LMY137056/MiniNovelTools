import axios, { AxiosInstance } from 'axios';
import {
  NovelSource,
  SearchResult,
  NovelInfo,
  ChapterInfo,
  ChapterContent,
} from '../types';
import {
  LegadoParser,
  LegadoBookSource,
  SelectorType,
  ParsedSelector,
} from './legado-parser';

/**
 * 简单的 HTML 解析器
 * 使用正则表达式实现基础解析功能
 */
class SimpleHtmlParser {
  private html: string;

  constructor(html: string) {
    this.html = html;
  }

  /**
   * 通过 CSS 选择器查找元素
   */
  select(selector: string): SimpleHtmlParser[] {
    const elements: SimpleHtmlParser[] = [];

    // 解析选择器
    const parsed = LegadoParser.parseSelector(selector);
    const expr = parsed.expression;

    // ID 选择器 #id
    if (expr.startsWith('#')) {
      const id = expr.slice(1);
      const regex = new RegExp(
        `<[^>]*\\bid\\s*=\\s*["']${id}["'][^>]*>([\\s\\S]*?)<(?:\\/\\w+\\s*)?>`,
        'gi'
      );
      const match = this.html.match(regex);
      if (match) {
        elements.push(new SimpleHtmlParser(match[0]));
      }
    }
    // Class 选择器 .class
    else if (expr.startsWith('.')) {
      const className = expr.slice(1);
      const regex = new RegExp(
        `<[^>]*\\bclass\\s*=\\s*["'][^"']*\\b${className}\\b[^"']*["'][^>]*>([\\s\\S]*?)<\\/\\w+>`,
        'gi'
      );
      const matches = this.html.match(regex) || [];
      matches.forEach((m) => elements.push(new SimpleHtmlParser(m)));
    }
    // 标签选择器
    else {
      const regex = new RegExp(`<${expr}[^>]*>([\\s\\S]*?)<\\/${expr}>`, 'gi');
      const matches = this.html.match(regex) || [];
      matches.forEach((m) => elements.push(new SimpleHtmlParser(m)));
    }

    return elements;
  }

  /**
   * 获取第一个匹配的元素
   */
  selectFirst(selector: string): SimpleHtmlParser | null {
    const elements = this.select(selector);
    return elements.length > 0 ? elements[0] : null;
  }

  /**
   * 通过索引获取元素
   */
  eq(index: number): SimpleHtmlParser | null {
    // 返回自身用于链式调用
    if (index === 0) return this;
    return null;
  }

  /**
   * 获取文本内容
   */
  text(): string {
    // 移除 HTML 标签
    let text = this.html.replace(/<[^>]+>/g, ' ');
    // 解码 HTML 实体
    text = text
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/<br\s*\/?>/gi, '\n');
    // 清理空白
    text = text.replace(/\s+/g, ' ').trim();
    return text;
  }

  /**
   * 获取属性值
   */
  attr(name: string): string {
    const regex = new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, 'i');
    const match = this.html.match(regex);
    return match ? match[1] : '';
  }

  /**
   * 获取 href 属性
   */
  get href(): string {
    return this.attr('href');
  }

  /**
   * 获取 src 属性
   */
  get src(): string {
    return this.attr('src');
  }

  /**
   * 获取原始 HTML
   */
  get outerHTML(): string {
    return this.html;
  }

  /**
   * 获取内部 HTML
   */
  get innerHTML(): string {
    const match = this.html.match(/<[^>]*>([\s\S]*)<\//);
    return match ? match[1].trim() : this.html;
  }

  /**
   * 查找子元素 (支持链式选择器如 .class@tag)
   */
  find(selector: string): SimpleHtmlParser | null {
    return this.selectFirst(selector);
  }

  /**
   * 获取所有文本节点 (用于 textNodes 方法)
   */
  textNodes(): string {
    return this.text();
  }
}

/**
 * Legado 动态书源实现
 */
export class LegadoSource implements NovelSource {
  readonly id: string;
  readonly name: string;

  private source: LegadoBookSource;
  private client: AxiosInstance;
  private baseUrl: string;

  private constructor(source: LegadoBookSource) {
    this.source = source;
    this.id = this.generateId(source.bookSourceUrl);
    this.name = source.bookSourceName;
    this.baseUrl = LegadoParser.getBaseUrl(source.bookSourceUrl);

    this.client = axios.create({
      timeout: 20000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
    });
  }

  /**
   * 从 URL 创建书源实例
   */
  static async fromUrl(url: string): Promise<LegadoSource> {
    const source = await LegadoParser.fetchAndParse(url);
    return new LegadoSource(source);
  }

  /**
   * 从 JSON 对象创建书源实例
   */
  static fromJson(json: any): LegadoSource {
    const source = LegadoParser.parse(json);
    return new LegadoSource(source);
  }

  /**
   * 生成唯一 ID
   */
  private generateId(url: string): string {
    try {
      const hostname = new URL(url).hostname;
      return `legado_${hostname.replace(/\./g, '_')}`;
    } catch {
      return `legado_${Date.now()}`;
    }
  }

  /**
   * 发送 HTTP 请求
   */
  private async fetch(url: string, charset?: string): Promise<string> {
    try {
      const response = await this.client.get(url, {
        responseType: 'arraybuffer',
      });

      let html: string;
      const buffer = Buffer.from(response.data);

      // 处理编码
      const targetCharset = charset?.toLowerCase() || '';
      const contentTypeHeader = response.headers['content-type'];
      const contentType = typeof contentTypeHeader === 'string'
        ? contentTypeHeader.toLowerCase()
        : '';

      if (targetCharset === 'gb2312' || targetCharset === 'gbk' ||
          contentType.includes('gb2312') || contentType.includes('gbk')) {
        // GBK 编码处理 - 使用内置 Buffer 简单处理
        // 注意: 这是简化实现,对于完整的 GBK 支持需要安装 iconv-lite
        html = buffer.toString('utf-8');
        // 尝试修复乱码问题
        try {
          // 检测是否有明显的乱码特征
          if (html.includes('') || /[\uFFFD]/.test(html)) {
            // 如果安装了 iconv-lite,使用它
            try {
              // eslint-disable-next-line @typescript-eslint/no-var-requires
              const iconv = require('iconv-lite');
              html = iconv.decode(buffer, 'gbk');
            } catch {
              // iconv-lite 未安装,使用默认 utf-8
            }
          }
        } catch {
          // 忽略错误
        }
      } else {
        html = buffer.toString('utf-8');
      }

      return html;
    } catch (error: any) {
      throw new Error(`请求失败: ${error.message}`);
    }
  }

  /**
   * 解析 HTML 元素
   */
  private parseElement(html: string, rule: string): { text: string; attr: (name: string) => string } | null {
    if (!rule) return null;

    // 处理正则规则: ##pattern###replacement
    if (rule.startsWith('##')) {
      const regexMatch = rule.match(/^##(.+?)###(.*)$/);
      if (regexMatch) {
        try {
          const regex = new RegExp(regexMatch[1], 's');
          const match = html.match(regex);
          if (match && match[1]) {
            return {
              text: match[1].trim(),
              attr: () => '',
            };
          }
        } catch {
          return null;
        }
      }
      return null;
    }

    const parser = new SimpleHtmlParser(html);

    // 解析选择器链 (支持 @ 分隔的多层选择)
    // 例如: .soft_info_r@a.0@text
    const parts = rule.split('@');
    let current: any = parser;
    let lastAttr: string | undefined;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i].trim();
      if (!part) continue;

      // 文本提取
      if (part === 'text' || part === 'textNodes') {
        if (current && typeof current.text === 'function') {
          return {
            text: current.text(),
            attr: () => '',
          };
        }
        return null;
      }

      // 属性提取
      if (part === 'href' || part === 'src') {
        if (current) {
          const val = current.attr ? current.attr(part) : '';
          return {
            text: val,
            attr: () => val,
          };
        }
        return null;
      }

      // 索引选择: .0, .1, -1 等
      const indexMatch = part.match(/^\.(-?\d+)$/);
      if (indexMatch) {
        const idx = parseInt(indexMatch[1]);
        if (current && Array.isArray(current)) {
          if (idx < 0) {
            current = current[current.length + idx];
          } else {
            current = current[idx];
          }
        }
        continue;
      }

      // CSS 选择器
      if (current) {
        if (typeof current.select === 'function') {
          current = current.select(part);
        } else if (typeof current.find === 'function') {
          current = [current.find(part)];
        }
      }
    }

    if (current && typeof current.text === 'function') {
      return {
        text: current.text(),
        attr: (name: string) => (current.attr ? current.attr(name) : ''),
      };
    }

    if (Array.isArray(current) && current.length > 0) {
      const first = current[0];
      if (first && typeof first.text === 'function') {
        return {
          text: first.text(),
          attr: (name: string) => (first.attr ? first.attr(name) : ''),
        };
      }
    }

    return null;
  }

  /**
   * 应用规则提取文本
   */
  private extractText(html: string, rule: string): string {
    if (!rule) return '';

    // 处理多条规则 (&& 或 || 分隔)
    const rules = LegadoParser.parseMultiRule(rule);

    for (const r of rules) {
      // 处理正则规则
      if (r.startsWith('##')) {
        const regexMatch = r.match(/^##(.+?)###(.*)$/);
        if (regexMatch) {
          try {
            const regex = new RegExp(regexMatch[1], 's');
            const match = html.match(regex);
            if (match && match[1]) {
              let result = match[1].trim();
              // 应用后续过滤器
              const filterIndex = r.indexOf('###');
              if (filterIndex !== -1) {
                const filters = r.slice(filterIndex + 3).split('###');
                result = LegadoParser.applyFilters(result, filters);
              }
              return result;
            }
          } catch {
            continue;
          }
        }
      }

      // CSS 选择器规则
      const parts = r.split('@');
      let selector = parts[0];
      let attr = parts.length > 1 ? parts[parts.length - 1] : 'text';

      // 移除索引标记用于选择
      const selectorMatch = selector.match(/^(.+?)\.(-?\d+)$/);
      if (selectorMatch) {
        selector = selectorMatch[1];
      }

      const element = this.parseElement(html, selector);
      if (element) {
        let result = '';
        if (attr === 'text' || attr === 'textNodes') {
          result = element.text;
        } else {
          result = element.attr(attr);
        }

        // 应用过滤器
        const filterParts = r.split('##').slice(1);
        if (filterParts.length > 0) {
          result = LegadoParser.applyFilters(result, filterParts);
        }

        if (result) return result;
      }
    }

    return '';
  }

  /**
   * 搜索小说
   */
  async search(keyword: string): Promise<SearchResult[]> {
    if (!this.source.searchUrl || !this.source.ruleSearch) {
      throw new Error('该书源不支持搜索');
    }

    const urlConfig = LegadoParser.parseUrlTemplate(this.source.searchUrl, {
      key: keyword,
      page: 1,
    });

    let url = urlConfig.url;
    if (url.startsWith('/')) {
      url = this.baseUrl + url;
    }

    let html: string;

    if (urlConfig.method === 'POST') {
      const response = await this.client.post(url, urlConfig.body, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        responseType: 'arraybuffer',
      });
      html = response.data.toString();
    } else {
      html = await this.fetch(url, urlConfig.charset);
    }

    // 解析搜索结果列表
    const results: SearchResult[] = [];
    const bookListRule = this.source.ruleSearch.bookList;

    if (!bookListRule) {
      return results;
    }

    // 提取书籍列表项
    const parser = new SimpleHtmlParser(html);
    const bookElements = parser.select(bookListRule);

    for (let i = 0; i < bookElements.length; i++) {
      const bookHtml = bookElements[i].outerHTML;

      try {
        const name = this.extractText(bookHtml, this.source.ruleSearch.name || '');
        const author = this.extractText(bookHtml, this.source.ruleSearch.author || '');
        const bookUrl = this.extractText(bookHtml, this.source.ruleSearch.bookUrl || '');
        const cover = this.extractText(bookHtml, this.source.ruleSearch.coverUrl || '');
        const intro = this.extractText(bookHtml, this.source.ruleSearch.intro || '');

        if (name && bookUrl) {
          results.push({
            id: LegadoParser.resolveUrl(this.baseUrl, bookUrl),
            name,
            author: author || '未知',
            cover: cover ? LegadoParser.resolveUrl(this.baseUrl, cover) : undefined,
            intro: intro || undefined,
            source: this.id,
          });
        }
      } catch (error) {
        // 解析失败,跳过该项
        continue;
      }
    }

    return results;
  }

  /**
   * 获取小说详情
   */
  async getNovelInfo(id: string): Promise<NovelInfo> {
    const html = await this.fetch(id);
    const rules = this.source.ruleBookInfo;

    if (!rules) {
      throw new Error('缺少书籍信息规则');
    }

    const name = this.extractText(html, rules.name || '');
    const author = this.extractText(html, rules.author || '');
    const cover = this.extractText(html, rules.coverUrl || '');
    const intro = this.extractText(html, rules.intro || '');
    const kind = this.extractText(html, rules.kind || '');
    const lastChapter = this.extractText(html, rules.lastChapter || '');
    const tocUrl = this.extractText(html, rules.tocUrl || '');

    return {
      id,
      name: name || '未知书名',
      author: author || '未知',
      cover: cover ? LegadoParser.resolveUrl(this.baseUrl, cover) : undefined,
      intro: intro || undefined,
      category: kind || undefined,
      lastChapter: lastChapter || undefined,
      source: this.id,
    };
  }

  /**
   * 获取章节列表
   */
  async getChapterList(id: string): Promise<ChapterInfo[]> {
    const html = await this.fetch(id);
    const rules = this.source.ruleToc;

    if (!rules || !rules.chapterList) {
      throw new Error('缺少章节列表规则');
    }

    const chapters: ChapterInfo[] = [];
    const parser = new SimpleHtmlParser(html);
    const chapterElements = parser.select(rules.chapterList);

    for (let i = 0; i < chapterElements.length; i++) {
      const chapterHtml = chapterElements[i].outerHTML;

      try {
        const title = this.extractText(chapterHtml, rules.chapterName || '');
        let url = this.extractText(chapterHtml, rules.chapterUrl || '');

        if (title && url) {
          // 处理 URL 替换规则
          if (rules.chapterUrl && rules.chapterUrl.includes('##')) {
            const parts = rules.chapterUrl.split('##');
            if (parts.length > 2) {
              url = url.replace(new RegExp(parts[1], 'g'), parts[2] || '');
            }
          }

          chapters.push({
            id: LegadoParser.resolveUrl(this.baseUrl, url),
            title,
            index: i,
            url: LegadoParser.resolveUrl(this.baseUrl, url),
          });
        }
      } catch (error) {
        continue;
      }
    }

    return chapters;
  }

  /**
   * 获取章节内容
   */
  async getChapterContent(chapterId: string, novelId?: string): Promise<ChapterContent> {
    const html = await this.fetch(chapterId);
    const rules = this.source.ruleContent;

    if (!rules || !rules.content) {
      throw new Error('缺少内容规则');
    }

    let content = this.extractText(html, rules.content);

    // 应用内容替换规则
    if (rules.replaceRegex) {
      const replaceRules = rules.replaceRegex.split('##').filter((r) => r);
      for (const replaceRule of replaceRules) {
        if (replaceRule.includes('###')) {
          const [pattern, replacement] = replaceRule.split('###');
          try {
            content = content.replace(new RegExp(pattern, 'g'), replacement || '');
          } catch {
            // 无效正则,跳过
          }
        } else {
          try {
            content = content.replace(new RegExp(replaceRule, 'g'), '');
          } catch {
            // 无效正则,跳过
          }
        }
      }
    }

    // 清理内容
    content = content
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    // 尝试从页面提取章节标题
    const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
    const title = titleMatch ? titleMatch[1].split(/[-_|]/)[0].trim() : '';

    return {
      id: chapterId,
      title,
      content,
      index: 0,
    };
  }

  /**
   * 获取原始书源配置
   */
  getSourceConfig(): LegadoBookSource {
    return this.source;
  }
}

/**
 * 创建 Legado 书源实例
 */
export async function createLegadoSource(config: string | any): Promise<LegadoSource> {
  if (typeof config === 'string') {
    return LegadoSource.fromUrl(config);
  } else {
    return LegadoSource.fromJson(config);
  }
}