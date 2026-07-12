import axios from 'axios';
import {
  NovelSource,
  SearchResult,
  NovelInfo,
  ChapterInfo,
  ChapterContent,
  RankItem,
  RankDefinition,
} from '../types';

const API_BASE = 'http://101.35.133.34:5000';

export class FanqieSource implements NovelSource {
  readonly id = 'fanqie';
  readonly name = '番茄小说';

  private client = axios.create({
    baseURL: API_BASE,
    timeout: 15000,
    headers: {
      'User-Agent': 'FanqieNovel/7.2.5.32 (Android; 28)',
      'Accept': 'application/json',
    },
  });

  async search(keyword: string): Promise<SearchResult[]> {
    try {
      const response = await this.client.get('/api/search', {
        params: {
          key: keyword,
          tab_type: 3,
        },
      });

      const outer = response.data;
      if (!outer || outer.code !== 200) {
        return [];
      }

      const inner = outer.data;
      if (!inner || !inner.search_tabs) {
        return [];
      }

      const novelTab = inner.search_tabs.find((tab: any) => tab.tab_type === 3);
      if (!novelTab || !Array.isArray(novelTab.data)) {
        return [];
      }

      return novelTab.data
        .filter((item: any) => item.book_data && item.book_data[0])
        .map((item: any) => {
          const book = item.book_data[0];
          return {
            id: book.book_id || item.book_id,
            name: book.book_name || '',
            author: book.author || '',
            cover: book.thumb_url || book.expand_thumb_url,
            intro: book.abstract || book.book_abstract_v2 || '',
            source: this.id,
          };
        });
    } catch (error: any) {
      console.error('番茄小说搜索失败:', error.message);
      return [];
    }
  }

  async getNovelInfo(id: string): Promise<NovelInfo> {
    try {
      const response = await this.client.get('/api/detail', {
        params: {
          book_id: id,
        },
      });

      const outer = response.data;
      const data = outer?.data?.data || outer?.data || response.data;

      return {
        id: data.book_id || data.id || id,
        name: data.book_name || data.title || data.name,
        author: data.author,
        cover: data.thumb_url || data.cover,
        intro: data.abstract || data.intro || data.longIntro || data.book_abstract_v2,
        category: data.category || data.classification,
        status: this.parseStatus(data.creation_status || data.status),
        lastChapter: data.last_chapter_name || data.lastChapter,
        updateTime: data.update_time || data.updateTime,
        source: this.id,
      };
    } catch (error: any) {
      throw new Error(`获取番茄小说详情失败: ${error.message}`);
    }
  }

  async getChapterList(id: string): Promise<ChapterInfo[]> {
    try {
      const response = await this.client.get('/api/book', {
        params: {
          book_id: id,
        },
      });

      const outer = response.data;
      const inner = outer?.data || {};
      const bookData = inner.data || inner;

      const volumes = bookData.chapterListWithVolume || bookData.itemList || bookData.chapters || [];

      const chapters: ChapterInfo[] = [];
      let index = 0;

      if (Array.isArray(volumes)) {
        for (const volume of volumes) {
          if (Array.isArray(volume)) {
            for (const ch of volume) {
              chapters.push({
                id: ch.itemId || ch.item_id || ch.id || `${id}_${index}`,
                title: ch.title || ch.name || ch.chapter_name || '',
                index,
                url: '',
              });
              index++;
            }
          } else if (typeof volume === 'object') {
            const volChapters = Object.values(volume).filter((v: any) => v && v.itemId);
            for (const ch of volChapters as any[]) {
              chapters.push({
                id: ch.itemId || ch.item_id || ch.id || `${id}_${index}`,
                title: ch.title || ch.name || ch.chapter_name || '',
                index,
                url: '',
              });
              index++;
            }
          }
        }
      }

      return chapters;
    } catch (error: any) {
      throw new Error(`获取番茄小说章节列表失败: ${error.message}`);
    }
  }

  async getChapterContent(chapterId: string, novelId?: string): Promise<ChapterContent> {
    try {
      const response = await this.client.get('/api/content', {
        params: {
          tab: '小说',
          item_id: chapterId,
          book_id: novelId || '',
        },
      });

      const outer = response.data;
      const data = outer?.data || {};

      return {
        id: chapterId,
        title: data.title || data.chapter_title || data.chapter_name || '',
        content: data.content || data.chapter_body || '',
        index: data.index || data.chapter_index || 0,
      };
    } catch (error: any) {
      throw new Error(`获取番茄小说章节内容失败: ${error.message}`);
    }
  }

  /**
   * 批量获取章节内容
   */
  async getBatchChapterContent(chapterIds: string[], novelId: string): Promise<ChapterContent[]> {
    try {
      const response = await this.client.get('/api/content', {
        params: {
          tab: '批量',
          item_ids: chapterIds.join(','),
          book_id: novelId,
        },
      });

      const data = response.data?.data || response.data;
      const chapters = Array.isArray(data) ? data : [data];

      return chapters.map((item: any) => ({
        id: item.item_id || item.id,
        title: item.title || item.chapter_name || '',
        content: item.content || item.chapter_body || '',
        index: item.index || item.chapter_index || 0,
      }));
    } catch (error: any) {
      throw new Error(`批量获取番茄小说章节内容失败: ${error.message}`);
    }
  }

  /**
   * 解析小说状态
   */
  private parseStatus(status: any): string | undefined {
    if (status === undefined || status === null) return undefined;
    if (status === 1 || status === '1' || status === '完结' || status === '已完结') return '已完结';
    if (status === 0 || status === '0' || status === '连载' || status === '连载中') return '连载中';
    return String(status);
  }

  // ==================== 榜单功能 ====================

  /** 番茄可用榜单定义 */
  private static readonly RANK_DEFS: RankDefinition[] = [
    { id: 'peak', name: '番茄巅峰榜', source: 'fanqie' },
  ];

  getRankList(): RankDefinition[] {
    return FanqieSource.RANK_DEFS;
  }

  async getRank(rankId: string): Promise<RankItem[]> {
    try {
      // 从番茄网页端 https://fanqienovel.com/rank 提取 __INITIAL_STATE__
      const response = await axios.get('https://fanqienovel.com/rank', {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'zh-CN,zh;q=0.9',
        },
        timeout: 15000,
      });

      const html = typeof response.data === 'string' ? response.data : '';
      const state = this.extractInitialState(html);
      if (!state || !state.rank || !Array.isArray(state.rank.book_list)) {
        console.warn('[番茄] 榜单页面无 book_list 数据');
        return [];
      }

      console.log(`[番茄] 巅峰榜: ${state.rank.book_list.length} 条结果`);
      return state.rank.book_list.map((book: any, idx: number): RankItem => ({
        id: String(book.bookId || book.book_id || ''),
        name: book.bookName || book.book_name || '',
        author: book.author || '',
        cover: book.thumbUri || book.thumb_uri || book.cover || '',
        intro: book.abstract || book.description || '',
        source: this.id,
        rankNum: book.currentPos || (idx + 1),
        category: book.category || book.categoryV2 || '',
        wordCount: book.wordNumber ? `${(parseInt(book.wordNumber) / 10000).toFixed(1)}万字` : '',
        rankValue: '',
      }));
    } catch (error: any) {
      console.error('[番茄] 获取巅峰榜失败:', error.message);
      return [];
    }
  }

  /** 从 HTML 中提取 __INITIAL_STATE__ JSON */
  private extractInitialState(html: string): any | null {
    const i = html.indexOf('__INITIAL_STATE__');
    if (i < 0) return null;
    const jsonStart = html.indexOf('{', i);
    if (jsonStart < 0) return null;
    const scriptEnd = html.indexOf('</script>', jsonStart);
    if (scriptEnd < 0) return null;
    let jsonStr = html.substring(jsonStart, scriptEnd);
    // 从末尾往前找最后一个能成功 parse 的 } 位置
    let lastBrace = jsonStr.lastIndexOf('}');
    while (lastBrace > 0) {
      try {
        return JSON.parse(jsonStr.substring(0, lastBrace + 1));
      } catch {
        lastBrace = jsonStr.lastIndexOf('}', lastBrace - 1);
      }
    }
    return null;
  }
}