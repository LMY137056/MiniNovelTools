import axios from 'axios';
import iconv from 'iconv-lite';
import {
  NovelSource,
  SearchResult,
  NovelInfo,
  ChapterInfo,
  ChapterContent,
} from '../types';

const BASE_URL = 'http://www.xbiquge.la';

export class BiqugeSource implements NovelSource {
  readonly id = 'biquge';
  readonly name = '笔趣阁';

  private client = axios.create({
    timeout: 15000,
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    },
    responseType: 'arraybuffer',
  });

  private decodeResponse(data: Buffer): string {
    try {
      return data.toString('utf-8');
    } catch {
      try {
        return iconv.decode(data, 'GBK');
      } catch {
        return data.toString('utf-8');
      }
    }
  }

  /**
   * 移除 HTML 标签
   */
  private stripHtmlTags(html: string): string {
    return html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#\d+;/g, (match) => {
        const code = parseInt(match.slice(2, -1));
        return String.fromCharCode(code);
      });
  }

  /**
   * 提取正则匹配的第一个分组
   */
  private extractMatch(html: string, pattern: RegExp): string {
    const match = html.match(pattern);
    return match ? match[1].trim() : '';
  }

  /**
   * 提取所有正则匹配
   */
  private extractAllMatches(html: string, pattern: RegExp): RegExpExecArray[] {
    const matches: RegExpExecArray[] = [];
    let match: RegExpExecArray | null;
    const globalPattern = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g');
    while ((match = globalPattern.exec(html)) !== null) {
      matches.push(match);
    }
    return matches;
  }

  /**
   * 搜索小说
   */
  async search(keyword: string): Promise<SearchResult[]> {
    try {
      const url = `${BASE_URL}/modules/article/waps.php?searchkey=${encodeURIComponent(keyword)}`;
      const response = await this.client.get(url);
      const html = this.decodeResponse(response.data);

      // 解析搜索结果表格
      const results: SearchResult[] = [];

      // 匹配搜索结果行
      // 笔趣阁搜索结果通常是表格形式：<tr><td><a href="链接">书名</a></td><td>作者</td><td>分类</td></tr>
      const rowPattern = /<tr[^>]*>[\s\S]*?<td[^>]*><a[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a><\/td>[\s\S]*?<td[^>]*>([^<]*)<\/td>[\s\S]*?<td[^>]*>([^<]*)<\/td>[\s\S]*?<\/tr>/gi;

      let match: RegExpExecArray | null;
      while ((match = rowPattern.exec(html)) !== null) {
        const link = match[1];
        const name = this.stripHtmlTags(match[2]);
        const author = this.stripHtmlTags(match[3]);
        const category = this.stripHtmlTags(match[4]);

        // 提取书籍 ID
        const idMatch = link.match(/\/book\/(\d+)\//);
        const id = idMatch ? idMatch[1] : link;

        results.push({
          id,
          name,
          author,
          source: this.id,
        });
      }

      // 如果上面的模式没有匹配，尝试备用模式
      if (results.length === 0) {
        const altPattern = /<a[^>]*href="(\/book\/\d+\/)"[^>]*>([^<]+)<\/a>/gi;
        const authorPattern = /<td[^>]*>([^<]+)<\/td>/gi;

        const links = this.extractAllMatches(html, altPattern);

        for (let i = 0; i < links.length; i++) {
          const linkMatch = links[i];
          const link = linkMatch[1];
          const name = this.stripHtmlTags(linkMatch[2]);

          // 提取书籍 ID
          const idMatch = link.match(/\/book\/(\d+)\//);
          const id = idMatch ? idMatch[1] : link;

          results.push({
            id,
            name,
            author: '',
            source: this.id,
          });
        }
      }

      return results;
    } catch (error: any) {
      console.error('笔趣阁搜索失败:', error.message);
      return [];
    }
  }

  private extractNovelId(urlOrId: string): string {
    const urlMatch = urlOrId.match(/\/(\d+)\/(\d+)\/$/);
    if (urlMatch) {
      return urlMatch[2];
    }
    return urlOrId;
  }

  private extractCategoryId(urlOrId: string): string {
    const urlMatch = urlOrId.match(/\/(\d+)\/(\d+)\/$/);
    if (urlMatch) {
      return urlMatch[1];
    }
    return '141';
  }

  private getNovelUrl(urlOrId: string): string {
    if (urlOrId.startsWith('http')) {
      return urlOrId;
    }
    return `${BASE_URL}/book/${urlOrId}/`;
  }

  /**
   * 获取小说详情
   */
  async getNovelInfo(id: string): Promise<NovelInfo> {
    const url = this.getNovelUrl(id);
    const response = await this.client.get(url);
    const html = this.decodeResponse(response.data);
    const novelId = this.extractNovelId(id);

    // 提取书名
    let name = this.extractMatch(html, /<h1[^>]*>([^<]+)<\/h1>/);
    if (!name) {
      name = this.extractMatch(html, /<meta[^>]*property="og:title"[^>]*content="([^"]*)"[^>]*>/);
    }
    if (!name) {
      name = this.extractMatch(html, /<meta[^>]*property="og:novel:title"[^>]*content="([^"]*)"[^>]*>/);
    }

    // 提取作者
    let author = this.extractMatch(html, /<meta[^>]*property="og:novel:author"[^>]*content="([^"]*)"[^>]*>/);
    if (!author) {
      author = this.extractMatch(html, /作\s*者[：:]\s*<[^>]*>([^<]+)<\/a>/);
    }
    if (!author) {
      author = this.extractMatch(html, /作\s*者[：:]\s*([^\s<]+)/);
    }

    // 提取简介
    let intro = this.extractMatch(html, /<div[^>]*id="intro"[^>]*>([\s\S]*?)<\/div>/);
    if (intro) {
      intro = this.stripHtmlTags(intro).trim();
    }
    if (!intro) {
      intro = this.extractMatch(html, /<meta[^>]*property="og:description"[^>]*content="([^"]*)"[^>]*>/);
    }

    // 提取封面
    let cover = this.extractMatch(html, /<img[^>]*src="([^"]*(?:cover|fm)[^"]*)"[^>]*>/);
    if (!cover) {
      cover = this.extractMatch(html, /<meta[^>]*property="og:image"[^>]*content="([^"]*)"[^>]*>/);
    }
    if (cover && !cover.startsWith('http')) {
      cover = BASE_URL + cover;
    }

    // 提取状态
    const status = this.extractMatch(html, /<meta[^>]*property="og:novel:status"[^>]*content="([^"]*)"[^>]*>/);
    // 或者从页面文本提取
    const statusText = this.extractMatch(html, /状\s*态[：:]\s*([^\s<]+)/);
    const finalStatus = status || statusText;

    // 提取最新章节
    const lastChapter = this.extractMatch(html, /<meta[^>]*property="og:novel:latest_chapter_name"[^>]*content="([^"]*)"[^>]*>/);

    // 计算章节总数
    const chapterMatches = html.match(/<a[^>]*href="\/book\/\d+\/\d+\.html"[^>]*>/g);
    const chapterCount = chapterMatches ? chapterMatches.length : 0;

    return {
      id,
      name: name || `小说${id}`,
      author: author || '未知',
      cover,
      intro,
      status: finalStatus,
      lastChapter,
      source: this.id,
    };
  }

  /**
   * 获取章节列表
   */
  async getChapterList(id: string): Promise<ChapterInfo[]> {
    const url = this.getNovelUrl(id);
    const response = await this.client.get(url);
    const html = this.decodeResponse(response.data);
    const novelId = this.extractNovelId(id);

    const chapters: ChapterInfo[] = [];

    const chapterPattern = /<dd><a[^>]*href=['"](\/\d+\/\d+\/(\d+)\.html)['"][^>]*>([^<]+)<\/a><\/dd>/gi;

    let match: RegExpExecArray | null;
    let index = 0;
    while ((match = chapterPattern.exec(html)) !== null) {
      const chapterUrl = match[1];
      const chapterId = match[2];
      const title = this.stripHtmlTags(match[3]);

      chapters.push({
        id: chapterId,
        title,
        index,
        url: `http://www.xbiqugu.la${chapterUrl}`,
      });
      index++;
    }

    if (chapters.length === 0) {
      const altPattern = /<a[^>]*href=['"](\/\d+\/\d+\/\d+\.html)['"][^>]*>([^<]+)<\/a>/gi;
      let altMatch: RegExpExecArray | null;
      let altIndex = 0;
      while ((altMatch = altPattern.exec(html)) !== null) {
        const chapterUrl = altMatch[1];
        const title = this.stripHtmlTags(altMatch[2]);
        const chapterIdMatch = chapterUrl.match(/\/(\d+)\.html/);
        const chapterId = chapterIdMatch ? chapterIdMatch[1] : `${novelId}_${altIndex}`;

        chapters.push({
          id: chapterId,
          title,
          index: altIndex,
          url: `http://www.xbiqugu.la${chapterUrl}`,
        });
        altIndex++;
      }
    }

    return chapters;
  }

  /**
   * 获取章节内容
   */
  async getChapterContent(chapterId: string, novelId?: string): Promise<ChapterContent> {
    if (!novelId) {
      throw new Error('获取章节内容需要提供小说 ID');
    }

    const cleanNovelId = this.extractNovelId(novelId);
    const categoryId = this.extractCategoryId(novelId);
    const url = `http://www.xbiqugu.la/${categoryId}/${cleanNovelId}/${chapterId}.html`;
    const response = await this.client.get(url);
    const html = this.decodeResponse(response.data);

    let title = this.extractMatch(html, /<h1[^>]*>([^<]+)<\/h1>/);
    if (!title) {
      title = this.extractMatch(html, /<meta[^>]*property="og:title"[^>]*content="([^"]*)"[^>]*>/);
    }

    let content = '';

    const contentStart = html.indexOf('<div id="content">');
    if (contentStart !== -1) {
      const scriptStart = html.indexOf('<script', contentStart);
      if (scriptStart !== -1) {
        content = html.slice(contentStart + 17, scriptStart);
      }
    }

    if (!content) {
      const contentMatch = html.match(/<div[^>]*id="content"[^>]*>([\s\S]*?)<\/div>/);
      if (contentMatch) {
        content = contentMatch[1];
      }
    }

    if (!content) {
      const altContentMatch = html.match(/<div[^>]*class="content"[^>]*>([\s\S]*?)<\/div>/);
      if (altContentMatch) {
        content = altContentMatch[1];
      }
    }

    content = this.stripHtmlTags(content);

    content = content
      .replace(/最新网址[^换行]*$/gm, '')
      .replace(/www\.[a-z0-9]+\.com/gi, '')
      .replace(/最快更新[^换行]*/g, '')
      .replace(/无弹窗[^换行]*/g, '')
      .replace(/章节错误.*?举报/g, '')
      .replace(/亲,点击进去[^换行]*/g, '')
      .replace(/手机站全新改版升级地址[^换行]*/g, '')
      .replace(/给香书小说打分[^换行]*/g, '')
      .replace(/\s+/g, '\n')
      .trim();

    return {
      id: chapterId,
      title: title || `第${chapterId}章`,
      content,
      index: 0,
    };
  }
}