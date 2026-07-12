import axios from 'axios';
import {
  AudiobookSource,
  SearchResult,
  NovelInfo,
  ChapterInfo,
  ChapterContent,
  AudioChapterInfo,
  ToneOption,
} from '../types';

const API_BASE = 'https://www.52api.cn/api/xmly';

export class XimalayaSource implements AudiobookSource {
  readonly id = 'ximalaya';
  readonly name = '喜马拉雅听书';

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

  private async request<T>(params: Record<string, any> = {}): Promise<T> {
    if (!this.apiKey) {
      throw new Error('喜马拉雅 API Key 未配置，请先设置 API Key');
    }

    const response = await this.client.get('', {
      params: {
        key: this.apiKey,
        ...params,
      },
    });

    return response.data;
  }

  async search(keyword: string): Promise<SearchResult[]> {
    // TODO: 实现实际 API 调用
    try {
      const data = await this.request<any>({
        action: 'search',
        keyword,
      });

      const items = data.data || data.list || [];
      return items.map((item: any) => ({
        id: item.id || item.albumId,
        name: item.title || item.name,
        author: item.author || item.anchorName,
        cover: item.cover || item.coverUrl,
        intro: item.intro || item.description,
        source: this.id,
      }));
    } catch (error) {
      console.error('喜马拉雅搜索失败:', error);
      return [];
    }
  }

  async getNovelInfo(id: string): Promise<NovelInfo> {
    // TODO: 实现实际 API 调用
    try {
      const data = await this.request<any>({
        action: 'info',
        id,
      });

      return {
        id: data.data?.id || id,
        name: data.data?.title || data.data?.name,
        author: data.data?.author || data.data?.anchorName,
        cover: data.data?.cover,
        intro: data.data?.intro || data.data?.description,
        category: data.data?.category,
        status: data.data?.isCompleted ? '已完结' : '连载中',
        lastChapter: data.data?.lastChapter,
        updateTime: data.data?.updateTime,
        source: this.id,
      };
    } catch (error) {
      throw new Error(`获取有声书信息失败: ${error}`);
    }
  }

  async getChapterList(id: string): Promise<ChapterInfo[]> {
    // 委托给 getAudioChapterList
    const audioChapters = await this.getAudioChapterList(id);
    return audioChapters;
  }

  async getAudioChapterList(id: string): Promise<AudioChapterInfo[]> {
    // TODO: 实现实际 API 调用
    try {
      const data = await this.request<any>({
        action: 'chapters',
        id,
      });

      const chapters = data.data?.chapters || data.data || [];
      return chapters.map((item: any, index: number) => ({
        id: item.id || item.trackId || `${id}_${index}`,
        title: item.title || item.name,
        index,
        url: item.url || '',
        duration: item.duration,
        size: item.size,
      }));
    } catch (error) {
      console.error('获取章节列表失败:', error);
      return [];
    }
  }

  async getChapterContent(chapterId: string, novelId?: string): Promise<ChapterContent> {
    // 有声书通常不提供文本内容
    const audioUrl = await this.getAudioUrl(novelId || '', chapterId);
    return {
      id: chapterId,
      title: '',
      content: `[有声内容] ${audioUrl}`,
      index: 0,
    };
  }

  async getAudioUrl(bookId: string, chapterId: string): Promise<string> {
    // TODO: 实现实际 API 调用
    try {
      const data = await this.request<any>({
        action: 'audio',
        bookId,
        chapterId,
      });

      return data.data?.audioUrl || data.data?.url || '';
    } catch (error) {
      throw new Error(`获取音频地址失败: ${error}`);
    }
  }

  async getTones(bookId: string): Promise<ToneOption[]> {
    // TODO: 实现实际 API 调用（如果 API 支持多音色）
    try {
      const data = await this.request<any>({
        action: 'tones',
        id: bookId,
      });

      const tones = data.data?.tones || [];
      return tones.map((item: any) => ({
        id: item.id || item.toneId,
        name: item.name || item.toneName,
        description: item.description,
      }));
    } catch (error) {
      // 如果 API 不支持，返回空数组
      console.warn('获取音色选项失败:', error);
      return [];
    }
  }
}