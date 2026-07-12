import axios from 'axios';
import {
  NovelSource,
  SearchResult,
  NovelInfo,
  ChapterInfo,
  ChapterContent,
} from '../types';

const API_BASE = 'https://api.pingcc.cn';

export class ZhuishushenqiSource implements NovelSource {
  readonly id = 'zhuishushenqi';
  readonly name = '追书神器';

  private client = axios.create({
    baseURL: API_BASE,
    timeout: 15000,
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    },
  });

  async search(keyword: string): Promise<SearchResult[]> {
    try {
      const encodedKeyword = encodeURIComponent(keyword);
      const response = await this.client.get(`/fiction/search/title/${encodedKeyword}`);

      const data = response.data;
      if (!data || !Array.isArray(data.data)) {
        return [];
      }

      return data.data.map((item: any) => ({
        id: item._id || item.id,
        name: item.title || item.name,
        author: item.author,
        cover: item.cover,
        intro: item.longIntro || item.intro,
        source: this.id,
      }));
    } catch (err: any) {
      console.warn('追书神器搜索失败，尝试备用API...');
      return this.searchBackup(keyword);
    }
  }

  private async searchBackup(keyword: string): Promise<SearchResult[]> {
    try {
      const res = await axios.get(
        `http://api.zhuishushenqi.com/book/fuzzy-search?query=${encodeURIComponent(keyword)}`,
        {
          timeout: 10000,
          headers: {
            'User-Agent': 'ZhuiShuShenQi/3.248.081512 (Android; 28)',
          },
        }
      );

      const books = res.data?.books || [];
      return books.map((item: any) => ({
        id: item._id,
        name: item.title,
        author: item.author,
        cover: item.cover ? `https://statics.zhuishushenqi.com${item.cover}` : undefined,
        intro: item.longIntro,
        source: this.id,
      }));
    } catch {
      return [];
    }
  }

  async getNovelInfo(id: string): Promise<NovelInfo> {
    try {
      const response = await this.client.get(`/fiction/info/${id}`);
      const data = response.data?.data || response.data;

      return {
        id: data._id || data.id || id,
        name: data.title || data.name,
        author: data.author,
        cover: data.cover,
        intro: data.longIntro || data.intro,
        category: data.cat || data.category,
        status: data.over === true || data.over === 1 ? '已完结' : data.over === false || data.over === 0 ? '连载中' : undefined,
        lastChapter: data.lastChapter,
        updateTime: data.updated,
        source: this.id,
      };
    } catch {
      return this.getNovelInfoBackup(id);
    }
  }

  private async getNovelInfoBackup(id: string): Promise<NovelInfo> {
    const res = await axios.get(
      `http://api.zhuishushenqi.com/book/${id}`,
      {
        headers: { 'User-Agent': 'ZhuiShuShenQi/3.248.081512 (Android; 28)' },
      }
    );
    const data = res.data;
    return {
      id: data._id,
      name: data.title,
      author: data.author,
      cover: data.cover ? `https://statics.zhuishushenqi.com${data.cover}` : undefined,
      intro: data.longIntro,
      category: data.cat,
      status: data.over === true ? '已完结' : '连载中',
      lastChapter: data.lastChapter,
      updateTime: data.updated,
      source: this.id,
    };
  }

  async getChapterList(id: string): Promise<ChapterInfo[]> {
    try {
      const response = await this.client.get(`/fiction/chapters/${id}`);
      const chapters = response.data?.data?.chapters || response.data?.chapters || [];

      return chapters.map((item: any, index: number) => ({
        id: item.link || item._id || `${id}_${index}`,
        title: item.title || item.name,
        index,
        url: item.link || item.url || '',
      }));
    } catch {
      return this.getChapterListBackup(id);
    }
  }

  private async getChapterListBackup(id: string): Promise<ChapterInfo[]> {
    const res = await axios.get(
      `http://api.zhuishushenqi.com/mix-atoc/${id}?view=chapters`,
      {
        headers: { 'User-Agent': 'ZhuiShuShenQi/3.248.081512 (Android; 28)' },
      }
    );
    const mixToc = res.data?.mixToc || {};
    const chapters = mixToc.chapters || [];

    return chapters.map((item: any, index: number) => ({
      id: item.link,
      title: item.title,
      index,
      url: item.link,
    }));
  }

  async getChapterContent(chapterId: string, novelId?: string): Promise<ChapterContent> {
    try {
      const encodedLink = encodeURIComponent(chapterId);
      const response = await this.client.get(`/fiction/content/${novelId}/${encodedLink}`);
      const data = response.data?.data || response.data;

      return {
        id: chapterId,
        title: data.title || '',
        content: data.chapterBody?.body || data.body || data.content || '',
        index: 0,
      };
    } catch {
      return this.getChapterContentBackup(chapterId);
    }
  }

  private async getChapterContentBackup(link: string): Promise<ChapterContent> {
    const encodedLink = encodeURIComponent(link);
    const res = await axios.get(
      `http://api.zhuishushenqi.com/chapter/${encodedLink}?k=2124b73d7e2e1945&t=1529046617`,
      {
        headers: { 'User-Agent': 'ZhuiShuShenQi/3.248.081512 (Android; 28)' },
      }
    );
    const chapter = res.data?.chapter || {};
    return {
      id: link,
      title: chapter.title || '',
      content: chapter.body || '',
      index: 0,
    };
  }
}
