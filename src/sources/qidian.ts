import axios from 'axios';
import * as cheerio from 'cheerio';
import { decode as decodeEntities } from 'html-entities';
import {
  NovelSource,
  SearchResult,
  NovelInfo,
  ChapterInfo,
  ChapterContent,
  RankItem,
  RankDefinition,
} from '../types';

/**
 * 起点中文网小说源
 * 基于移动端 HTML 爬取，参考 https://github.com/xuduogui/QiDianAPI
 *
 * 页面数据嵌入在 <script id="vite-plugin-ssr_pageContext" type="application/json"> 标签内
 * 结构: { pageContext: { pageProps: { pageData: { bookInfo, authorInfo, vs, chapterInfo, ... } } } }
 *
 * 搜索：https://m.qidian.com/search?kw=xxx (HTML, a[data-bid])
 * 详情：https://m.qidian.com/book/{id} (pageData.bookInfo)
 * 目录：https://m.qidian.com/book/{id}/catalog (pageData.vs[])
 * 内容：https://m.qidian.com/chapter/{bookId}/{chapterId}/ (pageData.chapterInfo)
 */
export class QidianSource implements NovelSource {
  readonly id = 'qidian';
  readonly name = '起点中文网';

  private client = axios.create({
    timeout: 15000,
    headers: {
      'User-Agent':
        'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9',
    },
  });

  /** 从 HTML 中提取 pageContext JSON 数据（直接用正则，避免 cheerio 对 JSON 的实体解码） */
  private extractPageData(html: string): any | null {
    // 起点移动端使用 vite-plugin-ssr，数据嵌入在带 id 的 script 标签里
    const regex = /<script id="vite-plugin-ssr_pageContext"[^>]*>([\s\S]*?)<\/script>/;
    const match = html.match(regex);
    if (!match) {
      // 备用：查找任意包含 pageContext + pageData 的 script
      const fallbackRegex = /<script[^>]*>(\{[^]*?pageContext[^]*?pageData[^]*?\})<\/script>/;
      const fm = html.match(fallbackRegex);
      if (!fm) return null;
      try {
        return JSON.parse(fm[1])?.pageContext?.pageProps?.pageData || null;
      } catch {
        return null;
      }
    }
    try {
      const json = JSON.parse(match[1]);
      return json?.pageContext?.pageProps?.pageData || null;
    } catch (e: any) {
      console.error('[起点] pageContext JSON 解析失败:', e.message);
      return null;
    }
  }

  async search(keyword: string): Promise<SearchResult[]> {
    // 起点搜索偶尔被 WAF 拦截返回空页面，最多重试 3 次
    const maxRetries = 3;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // 每次重试使用略微不同的 UA，降低被 WAF 命中概率
        const ua = attempt === 1
          ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1'
          : `Mozilla/5.0 (iPhone; CPU iPhone OS 17_${attempt} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.${attempt} Mobile/15E148 Safari/604.${attempt}`;
        const response = await this.client.get('https://m.qidian.com/search', {
          params: { kw: keyword, page: 1 },
          headers: { 'User-Agent': ua },
        });

        const html = typeof response.data === 'string' ? response.data : '';
        const results = this.parseSearchHtml(html, keyword);

        if (results.length > 0) {
          console.log(`[起点] 搜索 "${keyword}" (第${attempt}次): ${results.length} 条结果`);
          return results;
        }

        // 0 条结果：可能是 WAF 拦截，输出调试信息
        const hasBid = /data-bid="\d+/.test(html);
        const hasCaptcha = /captcha|waf|验证|安全检查/i.test(html);
        console.warn(`[起点] 搜索 "${keyword}" (第${attempt}次): 0 条结果 (html=${html.length}字节, hasBid=${hasBid}, hasCaptcha=${hasCaptcha})`);

        // 如果 HTML 里有 data-bid 但解析出 0 条，说明解析逻辑有 bug，直接返回避免无意义重试
        if (hasBid) {
          console.warn(`[起点] HTML 含 data-bid 但解析为空，可能选择器不匹配`);
          return this.parseSearchHtmlFallback(html, keyword);
        }

        // 未被拦截但确实无结果，直接返回
        if (!hasCaptcha && html.length > 5000) {
          return [];
        }

        // 可能被 WAF 拦截，等待后重试
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 800 * attempt));
        }
      } catch (error: any) {
        console.error(`[起点] 搜索 "${keyword}" (第${attempt}次) 异常:`, error.message);
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 800 * attempt));
        }
      }
    }
    return [];
  }

  /** 主解析逻辑：a[data-bid] + class 子串匹配 */
  private parseSearchHtml(html: string, keyword: string): SearchResult[] {
    if (!html) return [];
    const $ = cheerio.load(html);
    const results: SearchResult[] = [];

    $('a[data-bid]').each((_, el) => {
      const $el = $(el);
      const bid = $el.attr('data-bid');
      if (!bid) return;

      const name = decodeEntities(
        $el.find('[class*="searchBookName"], [class*="bookName"]').first().text().trim()
      );
      if (!name) return;

      const author = decodeEntities(
        $el.find('[class*="searchBookAuthor"], [class*="author"]').first().text().trim()
      );
      const intro = decodeEntities(
        $el.find('[class*="searchBookDesc"], [class*="desc"]').first().text().trim()
      );
      const imgSrc = $el.find('img[data-src]').attr('data-src') || $el.find('img').attr('src') || '';
      const cover = imgSrc
        ? (imgSrc.startsWith('//') ? `https:${imgSrc}` : imgSrc)
        : `https://bookcover.yuewen.com/qdbimg/349573/${bid}/180`;

      results.push({ id: bid, name, author, cover, intro, source: this.id });
    });

    return results;
  }

  /** 备用解析：用正则直接提取 data-bid + 附近文本（cheerio 选择器失效时使用） */
  private parseSearchHtmlFallback(html: string, keyword: string): SearchResult[] {
    const results: SearchResult[] = [];
    // 匹配 data-bid="数字" 所在的 <a> 块，提取 bid 和后续 800 字符内的书名/作者/简介
    const blockRegex = /data-bid="(\d+)"[^>]*>([\s\S]{0,1200}?)<\/a>/g;
    let m: RegExpExecArray | null;
    while ((m = blockRegex.exec(html)) !== null) {
      const bid = m[1];
      const block = m[2];
      // 书名：<h2 class="...searchBookName..."><mark>书名</mark></h2> 或直接取 <h2> 文本
      const nameMatch = block.match(/<h2[^>]*class="[^"]*searchBookName[^"]*"[^>]*>([\s\S]*?)<\/h2>/);
      const name = nameMatch
        ? decodeEntities(nameMatch[1].replace(/<[^>]+>/g, '').trim())
        : '';
      if (!name) continue;
      const authorMatch = block.match(/<p[^>]*class="[^"]*searchBookAuthor[^"]*"[^>]*>([\s\S]*?)<\/p>/);
      const author = authorMatch ? decodeEntities(authorMatch[1].replace(/<[^>]+>/g, '').trim()) : '';
      const descMatch = block.match(/<p[^>]*class="[^"]*searchBookDesc[^"]*"[^>]*>([\s\S]*?)<\/p>/);
      const intro = descMatch ? decodeEntities(descMatch[1].replace(/<[^>]+>/g, '').trim()) : '';
      const cover = `https://bookcover.yuewen.com/qdbimg/349573/${bid}/180`;
      results.push({ id: bid, name, author, cover, intro, source: this.id });
    }
    console.log(`[起点] 备用正则解析 "${keyword}": ${results.length} 条结果`);
    return results;
  }

  async getNovelInfo(id: string): Promise<NovelInfo> {
    try {
      const response = await this.client.get(`https://m.qidian.com/book/${id}`);
      const pageData = this.extractPageData(response.data);

      if (pageData?.bookInfo) {
        const bi = pageData.bookInfo;
        const status = bi.bookStatus === '完本' || bi.actionStatus === '已经完本'
          ? '已完结'
          : '连载中';
        const category = [bi.chanName, bi.subCateName].filter(Boolean).join(' / ');

        return {
          id,
          name: decodeEntities(bi.bookName || `小说${id}`),
          author: decodeEntities(bi.authorName || pageData.authorInfo?.authorName || '未知'),
          cover: `https://bookcover.yuewen.com/qdbimg/349573/${id}/180`,
          intro: decodeEntities(bi.desc || bi.intro || ''),
          category,
          status,
          lastChapter: decodeEntities(bi.updChapterName || ''),
          updateTime: bi.updTime || '',
          source: this.id,
        };
      }

      // 备用：HTML 解析（meta 标签和 h1）
      const $ = cheerio.load(response.data);
      const title = $('title').text().split('(')[0].trim() || '';
      const ogTitle = $('meta[property="og:title"]').attr('content') || '';
      const ogAuthor = $('meta[property="og:author"]').attr('content') || '';
      const ogDesc = $('meta[property="og:description"]').attr('content') || '';
      const ogImage = $('meta[property="og:image"]').attr('content') || '';
      const ogStatus = $('meta[property="og:novel:status"]').attr('content') || '';

      return {
        id,
        name: decodeEntities(ogTitle || title || `小说${id}`),
        author: decodeEntities(ogAuthor || '未知'),
        cover: ogImage || `https://bookcover.yuewen.com/qdbimg/349573/${id}/180`,
        intro: decodeEntities(ogDesc),
        status: ogStatus === '完结' || ogStatus === '已完结' ? '已完结' : '连载中',
        source: this.id,
      };
    } catch (error: any) {
      console.error('起点获取小说信息失败:', error.message);
      return {
        id,
        name: `小说${id}`,
        author: '未知',
        cover: `https://bookcover.yuewen.com/qdbimg/349573/${id}/180`,
        source: this.id,
      };
    }
  }

  async getChapterList(id: string): Promise<ChapterInfo[]> {
    try {
      const response = await this.client.get(`https://m.qidian.com/book/${id}/catalog`);
      const pageData = this.extractPageData(response.data);

      if (!pageData || !Array.isArray(pageData.vs)) {
        console.log(`[起点] 小说 ${id}: 章节列表为空`);
        return [];
      }

      const chapters: ChapterInfo[] = [];
      let index = 0;

      for (const volume of pageData.vs) {
        if (!volume.cs) continue;
        for (const ch of volume.cs) {
          const chapterId = String(ch.id || ch.cU || index);
          chapters.push({
            id: chapterId,
            title: decodeEntities(ch.cN || `第${index + 1}章`),
            index: index++,
            url: `https://m.qidian.com/chapter/${id}/${chapterId}/`,
          });
        }
      }

      console.log(`[起点] 小说 ${id}: ${chapters.length} 章`);
      return chapters;
    } catch (error: any) {
      console.error('起点获取章节列表失败:', error.message);
      return [];
    }
  }

  async getChapterContent(chapterId: string, novelId?: string): Promise<ChapterContent> {
    if (!novelId) {
      return { id: chapterId, title: chapterId, content: '', index: 0 };
    }

    try {
      const url = `https://m.qidian.com/chapter/${novelId}/${chapterId}/`;
      const response = await this.client.get(url);
      const pageData = this.extractPageData(response.data);

      if (pageData?.chapterInfo) {
        const chapterInfo = pageData.chapterInfo;
        const rawContent = chapterInfo.content || '';
        // 清理 HTML 标签
        const content = rawContent
          .replace(/<p[^>]*>/g, '\n')
          .replace(/<\/p>/g, '')
          .replace(/<[^>]+>/g, '')
          .replace(/&nbsp;/g, ' ')
          .replace(/&#160;/g, ' ')
          .trim();

        return {
          id: chapterId,
          title: decodeEntities(chapterInfo.chapterName || chapterInfo.cN || chapterId),
          content: decodeEntities(content),
          index: 0,
        };
      }

      // 备用：HTML 解析
      const $ = cheerio.load(response.data);
      const title = $('[class*="chapterTitle"], [class*="chapterName"], h1').first().text().trim();
      const content = $('[class*="content"], .read-content').first().text().trim();

      return {
        id: chapterId,
        title: decodeEntities(title) || chapterId,
        content: decodeEntities(content),
        index: 0,
      };
    } catch (error: any) {
      console.error('起点获取章节内容失败:', error.message);
      return {
        id: chapterId,
        title: chapterId,
        content: '',
        index: 0,
      };
    }
  }

  // ==================== 榜单功能 ====================

  /** 起点可用榜单定义 */
  private static readonly RANK_DEFS: RankDefinition[] = [
    { id: 'yuepiao', name: '月票榜', source: 'qidian' },
    { id: 'hotsales', name: '畅销榜', source: 'qidian' },
    { id: 'readindex', name: '阅读指数榜', source: 'qidian' },
    { id: 'newFans', name: '书友榜', source: 'qidian' },
    { id: 'newpRank', name: 'VIP新作榜', source: 'qidian' },
  ];

  getRankList(): RankDefinition[] {
    return QidianSource.RANK_DEFS;
  }

  async getRank(rankId: string): Promise<RankItem[]> {
    try {
      // 有独立页面的榜单（20 条完整数据）
      const fullPageRanks = ['yuepiao', 'hotsales', 'readindex'];
      if (fullPageRanks.includes(rankId)) {
        return await this.fetchRankFromPage(rankId);
      }
      // 从榜单首页获取的概览榜单（5 条）
      return await this.fetchRankFromHome(rankId);
    } catch (error: any) {
      console.error(`[起点] 获取榜单 ${rankId} 失败:`, error.message);
      return [];
    }
  }

  /** 从独立榜单页面获取（月票/畅销/阅读指数，20 条） */
  private async fetchRankFromPage(rankId: string): Promise<RankItem[]> {
    const url = `https://m.qidian.com/rank/${rankId}`;
    const response = await this.client.get(url);
    const pageData = this.extractPageData(response.data);
    if (!pageData || !Array.isArray(pageData.records)) {
      console.warn(`[起点] 榜单 ${rankId} 无 records 数据`);
      return [];
    }
    return pageData.records.map((rec: any): RankItem => ({
      id: String(rec.bid || ''),
      name: decodeEntities(String(rec.bName || '')),
      author: decodeEntities(String(rec.bAuth || '')),
      cover: `https://bookcover.yuewen.com/qdbimg/349573/${rec.bid}/180`,
      intro: decodeEntities(String(rec.desc || '')),
      source: this.id,
      rankNum: rec.rankNum,
      category: rec.cat,
      subCategory: rec.subCat,
      wordCount: rec.cnt,
      rankValue: rec.rankCnt,
    }));
  }

  /** 从榜单首页获取概览（书友榜/VIP新作等，5 条） */
  private async fetchRankFromHome(rankId: string): Promise<RankItem[]> {
    const response = await this.client.get('https://m.qidian.com/rank');
    const pageData = this.extractPageData(response.data);
    if (!pageData || !Array.isArray(pageData[rankId])) {
      console.warn(`[起点] 榜单首页无 ${rankId} 数据`);
      return [];
    }
    return pageData[rankId].map((rec: any): RankItem => ({
      id: String(rec.bid || ''),
      name: decodeEntities(String(rec.bName || '')),
      author: decodeEntities(String(rec.bAuth || '')),
      cover: `https://bookcover.yuewen.com/qdbimg/349573/${rec.bid}/180`,
      intro: decodeEntities(String(rec.desc || '')),
      source: this.id,
      rankNum: rec.rankNum,
      category: rec.cat,
      subCategory: rec.subCat,
      wordCount: rec.cnt,
      rankValue: rec.rankCnt,
    }));
  }
}
