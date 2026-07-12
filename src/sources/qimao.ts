import axios from 'axios';
import {
  NovelSource,
  SearchResult,
  NovelInfo,
  ChapterInfo,
  ChapterContent,
} from '../types';

const API_BASE = 'http://api.nyxz188.com';

export class QimaoSource implements NovelSource {
  readonly id = 'qimao';
  readonly name = '七猫小说';

  private apiKey: string;
  private client = axios.create({
    baseURL: API_BASE,
    timeout: 15000,
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Content-Type': 'application/json',
    },
  });

  constructor(apiKey: string = '') {
    this.apiKey = apiKey;
  }

  setApiKey(key: string): void {
    this.apiKey = key;
  }

  private async request<T>(endpoint: string, params: Record<string, any> = {}): Promise<T> {
    if (!this.apiKey) {
      throw new Error('七猫小说 API Key 未配置，请先设置 API Key');
    }

    const response = await this.client.get(endpoint, {
      params: {
        key: this.apiKey,
        ...params,
      },
    });

    return response.data;
  }

  async search(keyword: string): Promise<SearchResult[]> {
    // TODO: 实现实际 API 调用
    // 示例结构，需要根据实际 API 文档调整
    try {
      const data = await this.request<any>('/qimao/search', { keyword });

      // 根据 API 实际返回格式解析
      const items = data.data || data.list || [];
      return items.map((item: any) => ({
        id: item.id || item.bookId,
        name: item.name || item.title,
        author: item.author,
        cover: item.cover || item.coverUrl,
        intro: item.intro || item.description,
        source: this.id,
      }));
    } catch (error) {
      console.error('七猫小说搜索失败:', error);
      return [];
    }
  }

  async getNovelInfo(id: string): Promise<NovelInfo> {
    // TODO: 实现实际 API 调用
    try {
      const data = await this.request<any>('/qimao/info', { id });

      return {
        id: data.data?.id || id,
        name: data.data?.name || data.data?.title,
        author: data.data?.author,
        cover: data.data?.cover,
        intro: data.data?.intro || data.data?.description,
        category: data.data?.category,
        status: data.data?.status === 1 ? '已完结' : '连载中',
        lastChapter: data.data?.lastChapter,
        updateTime: data.data?.updateTime,
        source: this.id,
      };
    } catch (error) {
      throw new Error(`获取小说信息失败: ${error}`);
    }
  }

  async getChapterList(id: string): Promise<ChapterInfo[]> {
    // TODO: 实现实际 API 调用
    try {
      const data = await this.request<any>('/qimao/chapters', { id });

      const chapters = data.data?.chapters || data.data || [];
      return chapters.map((item: any, index: number) => ({
        id: item.id || item.chapterId || `${id}_${index}`,
        title: item.title || item.name,
        index,
        url: item.url || '',
      }));
    } catch (error) {
      console.error('获取章节列表失败:', error);
      return [];
    }
  }

  async getChapterContent(chapterId: string, novelId?: string): Promise<ChapterContent> {
    // TODO: 实现实际 API 调用
    try {
      const data = await this.request<any>('/qimao/content', {
        id: novelId,
        chapterId,
      });

      return {
        id: chapterId,
        title: data.data?.title || '',
        content: data.data?.content || '',
        index: data.data?.index || 0,
      };
    } catch (error) {
      throw new Error(`获取章节内容失败: ${error}`);
    }
  }
}