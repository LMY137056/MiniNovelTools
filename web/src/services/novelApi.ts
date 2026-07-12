import axios from 'axios';

const API_BASE = 'http://localhost:3001/api/novel';

export interface ApiSearchResult {
  id: string;
  name: string;
  author: string;
  cover?: string;
  intro?: string;
  category?: string;
  status?: string;
  source: string;
  sourceName?: string;
  chapterCount?: number;
}

export interface ApiNovelDetail {
  id: string;
  name: string;
  author: string;
  cover?: string;
  intro?: string;
  category?: string;
  status?: string;
  lastChapter?: string;
  updateTime?: string;
  source: string;
  chapterCount?: number;
}

export interface ApiChapter {
  id: string;
  title: string;
  index: number;
  url?: string;
}

export interface ApiChapterContent {
  id: string;
  title: string;
  content: string;
  index: number;
}

export interface ApiRankDefinition {
  id: string;
  name: string;
  source: string;
}

export interface ApiRankItem extends ApiSearchResult {
  rankNum?: number;
  category?: string;
  subCategory?: string;
  wordCount?: string;
  rankValue?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  total?: number;
  error?: string;
}

/** 下载格式类型（与后端 DownloadFormat 对齐） */
export type DownloadFormat =
  | 'txt' | 'word' | 'epub'
  | 'md' | 'fb2' | 'rtf'
  | 'htmlz' | 'cbz' | 'odt' | 'jar'
  | 'mobi' | 'azw3' | 'prc' | 'cbr' | 'chm'
  | 'umd' | 'exe';

/** 格式分类信息（来自后端 /api/novel/formats） */
export interface FormatInfo {
  id: DownloadFormat;
  name: string;
  ext: string;
  description: string;
  requiresCalibre?: boolean;
}

export interface FormatCategory {
  id: string;
  name: string;
  nameEn: string;
  formats: FormatInfo[];
}

export interface UnsupportedFormat {
  id: string;
  name: string;
  ext: string;
  reason: string;
}

export interface FormatsData {
  categories: FormatCategory[];
  unsupported: UnsupportedFormat[];
  calibreAvailable: boolean;
}

export const novelApi = {
  search: async (keyword: string, source?: string): Promise<ApiSearchResult[]> => {
    try {
      const params = new URLSearchParams({ keyword });
      if (source && source !== 'all') {
        params.set('source', source);
      }
      const response = await axios.get<ApiResponse<ApiSearchResult[]>>(`${API_BASE}/search?${params}`);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || '搜索失败');
    } catch (error: any) {
      console.error('API搜索失败:', error.message);
      throw error;
    }
  },

  detail: async (id: string, source?: string): Promise<ApiNovelDetail> => {
    try {
      const params = new URLSearchParams({ id });
      if (source) {
        params.set('source', source);
      }
      const response = await axios.get<ApiResponse<ApiNovelDetail>>(`${API_BASE}/detail?${params}`);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || '获取详情失败');
    } catch (error: any) {
      console.error('获取详情失败:', error.message);
      throw error;
    }
  },

  chapters: async (id: string, source?: string): Promise<ApiChapter[]> => {
    try {
      const params = new URLSearchParams({ id });
      if (source) {
        params.set('source', source);
      }
      const response = await axios.get<ApiResponse<ApiChapter[]>>(`${API_BASE}/chapters?${params}`);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || '获取章节失败');
    } catch (error: any) {
      console.error('获取章节失败:', error.message);
      throw error;
    }
  },

  content: async (chapterId: string, novelId?: string, source?: string): Promise<ApiChapterContent> => {
    try {
      const params = new URLSearchParams({ chapterId });
      if (novelId) {
        params.set('novelId', novelId);
      }
      if (source) {
        params.set('source', source);
      }
      const response = await axios.get<ApiResponse<ApiChapterContent>>(`${API_BASE}/content?${params}`);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || '获取内容失败');
    } catch (error: any) {
      console.error('获取内容失败:', error.message);
      throw error;
    }
  },

  health: async (): Promise<boolean> => {
    try {
      const response = await axios.get(`${API_BASE.replace('/novel', '')}/health`);
      return response.data.status === 'ok';
    } catch {
      return false;
    }
  },

  download: async (novelId: string, sourceId: string, downloadPath?: string, concurrency?: number, maxRetries?: number, splitByVolume?: boolean, format?: string): Promise<Response> => {
    const response = await fetch(`${API_BASE}/download`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ novelId, source: sourceId, downloadPath, concurrency, maxRetries, splitByVolume, format }),
    });
    if (!response.ok) {
      throw new Error(`下载请求失败: ${response.status} ${response.statusText}`);
    }
    return response;
  },

  getFormats: async (): Promise<FormatsData> => {
    const response = await axios.get<ApiResponse<FormatsData>>(`${API_BASE}/formats`);
    if (response.data.success) {
      return response.data.data;
    }
    throw new Error(response.data.error || '获取格式列表失败');
  },

  pauseDownload: async (taskId: string): Promise<boolean> => {
    const response = await axios.post(`${API_BASE}/download/${taskId}/pause`);
    return response.data.success;
  },

  resumeDownload: async (taskId: string): Promise<boolean> => {
    const response = await axios.post(`${API_BASE}/download/${taskId}/resume`);
    return response.data.success;
  },

  cancelDownload: async (taskId: string): Promise<boolean> => {
    const response = await axios.post(`${API_BASE}/download/${taskId}/cancel`);
    return response.data.success;
  },

  getDownloads: async (): Promise<any[]> => {
    const response = await axios.get(`${API_BASE}/downloads`);
    return response.data.data || [];
  },

  getDownloadStatus: async (taskId: string): Promise<any> => {
    const response = await axios.get(`${API_BASE}/download/${taskId}`);
    return response.data.data;
  },

  deleteDownload: async (taskId: string): Promise<boolean> => {
    const response = await axios.delete(`${API_BASE}/download/${taskId}`);
    return response.data.success;
  },

  selectFolder: async (description?: string): Promise<string> => {
    const params = new URLSearchParams();
    if (description) params.set('description', description);
    const response = await axios.get<ApiResponse<{ path: string }>>(`${API_BASE}/select-folder?${params}`);
    if (response.data.success) {
      return response.data.data.path;
    }
    throw new Error(response.data.error || '选择文件夹失败');
  },

  getRankList: async (): Promise<ApiRankDefinition[]> => {
    const response = await axios.get<ApiResponse<ApiRankDefinition[]>>(`${API_BASE}/rank`);
    return response.data.data || [];
  },

  getRank: async (sourceId: string, rankId: string): Promise<ApiRankItem[]> => {
    const response = await axios.get<ApiResponse<ApiRankItem[]>>(`${API_BASE}/rank/${sourceId}/${rankId}`);
    return response.data.data || [];
  },
};
