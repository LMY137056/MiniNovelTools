import axios from 'axios';

/**
 * Legado 书源规则定义
 */
export interface LegadoBookSource {
  bookSourceName: string;
  bookSourceUrl: string;
  bookSourceGroup?: string;
  bookSourceComment?: string;
  bookSourceType?: number;
  enabled?: boolean;
  searchUrl?: string;
  ruleSearch?: LegadoSearchRule;
  ruleBookInfo?: LegadoBookInfoRule;
  ruleToc?: LegadoTocRule;
  ruleContent?: LegadoContentRule;
  ruleExplore?: LegadoExploreRule;
  exploreUrl?: string;
  lastUpdateTime?: number;
  weight?: number;
  customOrder?: number;
}

export interface LegadoSearchRule {
  bookList?: string;
  name?: string;
  author?: string;
  bookUrl?: string;
  coverUrl?: string;
  intro?: string;
  kind?: string;
  lastChapter?: string;
  wordCount?: string;
  checkKeyWord?: string;
}

export interface LegadoBookInfoRule {
  name?: string;
  author?: string;
  coverUrl?: string;
  intro?: string;
  kind?: string;
  lastChapter?: string;
  tocUrl?: string;
  downloadUrls?: string;
}

export interface LegadoTocRule {
  chapterList?: string;
  chapterName?: string;
  chapterUrl?: string;
  nextTocUrl?: string;
}

export interface LegadoContentRule {
  content?: string;
  nextContentUrl?: string;
  replaceRegex?: string;
  imageStyle?: string;
}

export interface LegadoExploreRule {
  bookList?: string;
  name?: string;
  author?: string;
  bookUrl?: string;
  coverUrl?: string;
  intro?: string;
  kind?: string;
  lastChapter?: string;
  wordCount?: string;
}

/**
 * 解析后的规则类型
 */
export enum SelectorType {
  CSS = 'css',
  XPATH = 'xpath',
  JSONPATH = 'jsonpath',
  REGEX = 'regex',
  JS = 'js',
  TEXT = 'text',
}

/**
 * 解析后的选择器
 */
export interface ParsedSelector {
  type: SelectorType;
  expression: string;
  attribute?: string;
  filters?: string[];
}

/**
 * 书源解析器
 * 用于解析 Legado/阅读App 的书源 JSON 定义
 */
export class LegadoParser {
  /**
   * 从 URL 获取并解析书源
   */
  static async fetchAndParse(url: string): Promise<LegadoBookSource> {
    try {
      const response = await axios.get(url, {
        timeout: 15000,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      const data = response.data;

      // 支持单个书源或书源数组
      const source = Array.isArray(data) ? data[0] : data;
      return this.parse(source);
    } catch (error: any) {
      throw new Error(`获取书源失败: ${error.message}`);
    }
  }

  /**
   * 解析书源 JSON
   */
  static parse(source: any): LegadoBookSource {
    return {
      bookSourceName: source.bookSourceName || '',
      bookSourceUrl: source.bookSourceUrl || '',
      bookSourceGroup: source.bookSourceGroup,
      bookSourceComment: source.bookSourceComment,
      bookSourceType: source.bookSourceType || 0,
      enabled: source.enabled ?? true,
      searchUrl: source.searchUrl,
      ruleSearch: source.ruleSearch,
      ruleBookInfo: source.ruleBookInfo,
      ruleToc: source.ruleToc,
      ruleContent: source.ruleContent,
      ruleExplore: source.ruleExplore,
      exploreUrl: source.exploreUrl,
      lastUpdateTime: source.lastUpdateTime,
      weight: source.weight || 0,
      customOrder: source.customOrder,
    };
  }

  /**
   * 解析选择器表达式
   * Legado 支持多种选择器语法:
   * - CSS选择器: .class, #id, tag
   * - XPath: //div[@class='xxx']
   * - JSONPath: $.data.list
   * - 正则: ##regex##
   * - JS表达式: @js:...
   */
  static parseSelector(expression: string): ParsedSelector {
    if (!expression) {
      return { type: SelectorType.TEXT, expression: '' };
    }

    // 移除首尾空白
    let expr = expression.trim();

    // 处理属性提取 (@attr)
    let attribute: string | undefined;
    const attrMatch = expr.match(/@(\w+)$/);
    if (attrMatch) {
      attribute = attrMatch[1];
      expr = expr.slice(0, -attrMatch[0].length).trim();
    }

    // 处理过滤器 (##filter)
    let filters: string[] = [];
    const filterParts = expr.split('##');
    if (filterParts.length > 1) {
      expr = filterParts[0].trim();
      filters = filterParts.slice(1).map((f) => f.trim());
    }

    // 判断选择器类型
    let type: SelectorType;
    if (expr.startsWith('//') || expr.startsWith('./')) {
      type = SelectorType.XPATH;
    } else if (expr.startsWith('$.') || expr.startsWith('$[')) {
      type = SelectorType.JSONPATH;
    } else if (expr.startsWith('@js:')) {
      type = SelectorType.JS;
      expr = expr.slice(4).trim();
    } else if (expr.startsWith('##') && expr.endsWith('##')) {
      type = SelectorType.REGEX;
    } else if (expr.startsWith('id.') || expr.startsWith('class.') || expr.startsWith('@')) {
      type = SelectorType.CSS;
      // 处理简写语法: id.xxx -> #xxx, class.xxx -> .xxx
      if (expr.startsWith('id.')) {
        expr = '#' + expr.slice(3);
      } else if (expr.startsWith('class.')) {
        expr = '.' + expr.slice(6);
      } else if (expr.startsWith('@tag.')) {
        expr = expr.slice(5);
      } else if (expr.startsWith('@')) {
        // @tag.attr -> tag[attr]
        expr = expr.slice(1);
      }
    } else {
      // 默认为 CSS 选择器
      type = SelectorType.CSS;
    }

    return { type, expression: expr, attribute, filters };
  }

  /**
   * 解析 URL 模板
   * 支持变量: {{key}}, {{page}} 等
   */
  static parseUrlTemplate(
    template: string,
    params: Record<string, string | number>
  ): { url: string; method: string; body?: string; charset?: string } {
    let url = template;
    let method = 'GET';
    let body: string | undefined;
    let charset: string | undefined;

    // 检查是否有配置对象 (逗号分隔的 JSON)
    const commaIndex = template.indexOf(',{');
    if (commaIndex !== -1) {
      try {
        const urlPart = template.slice(0, commaIndex);
        const configPart = template.slice(commaIndex + 1);
        const config = JSON.parse(configPart);

        url = urlPart;
        method = config.method?.toUpperCase() || 'GET';
        body = config.body;
        charset = config.charset;
      } catch {
        // JSON 解析失败,使用原始 URL
      }
    }

    // 替换参数
    for (const [key, value] of Object.entries(params)) {
      const placeholder = `{{${key}}}`;
      url = url.replace(new RegExp(placeholder, 'g'), encodeURIComponent(String(value)));

      if (body) {
        body = body.replace(new RegExp(placeholder, 'g'), String(value));
      }
    }

    // 构建完整 URL (如果需要)
    if (url.startsWith('/')) {
      // 相对路径,需要基础 URL
      // 这将在实际请求时处理
    }

    return { url, method, body, charset };
  }

  /**
   * 应用过滤器到文本
   */
  static applyFilters(text: string, filters: string[]): string {
    let result = text;

    for (const filter of filters) {
      if (!filter) continue;

      // 正则替换: pattern###replacement
      if (filter.includes('###')) {
        const [pattern, replacement] = filter.split('###');
        try {
          const regex = new RegExp(pattern, 'g');
          result = result.replace(regex, replacement || '');
        } catch {
          // 无效的正则,跳过
        }
      }
      // 简单的文本替换
      else if (filter.includes('##')) {
        const [pattern, replacement] = filter.split('##');
        result = result.replace(new RegExp(pattern, 'g'), replacement || '');
      }
      // 文本移除
      else {
        result = result.replace(new RegExp(filter, 'g'), '');
      }
    }

    return result.trim();
  }

  /**
   * 处理多条规则 (&& 或 || 分隔)
   * && 表示依次尝试,返回第一个非空结果
   * || 表示依次尝试,返回第一个非空结果
   */
  static parseMultiRule(rule: string): string[] {
    if (!rule) return [];

    // && 和 || 语义相同,都是依次尝试
    return rule.split(/&&|\|\|/).map((r) => r.trim());
  }

  /**
   * 从基础 URL 提取域名
   */
  static getBaseUrl(url: string): string {
    try {
      const parsed = new URL(url);
      return `${parsed.protocol}//${parsed.host}`;
    } catch {
      return url;
    }
  }

  /**
   * 解析相对 URL
   */
  static resolveUrl(base: string, relative: string): string {
    if (!relative) return '';
    if (relative.startsWith('http://') || relative.startsWith('https://')) {
      return relative;
    }

    try {
      const baseUrl = new URL(base);
      return new URL(relative, baseUrl).href;
    } catch {
      return relative;
    }
  }
}