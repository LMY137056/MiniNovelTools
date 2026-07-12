export interface NovelInfo {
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
}

export interface ChapterInfo {
  id: string;
  title: string;
  index: number;
  url: string;
}

export interface ChapterContent {
  id: string;
  title: string;
  content: string;
  index: number;
}

export interface SearchResult {
  id: string;
  name: string;
  author: string;
  cover?: string;
  intro?: string;
  source: string;
}

export interface DownloadOptions {
  outputDir: string;
  format: 'txt' | 'epub' | 'html';
  concurrency?: number;
  useAria2?: boolean;
  aria2RpcUrl?: string;
  aria2Secret?: string;
}

export interface Aria2Task {
  gid: string;
  status: 'active' | 'waiting' | 'paused' | 'error' | 'complete' | 'removed';
  fileName?: string;
  totalLength?: number;
  completedLength?: number;
  downloadSpeed?: number;
}

/** 榜单条目（比 SearchResult 多排名和分类信息） */
export interface RankItem extends SearchResult {
  rankNum?: number;
  category?: string;
  subCategory?: string;
  wordCount?: string;
  rankValue?: string; // 月票数/推荐数等
}

/** 榜单定义 */
export interface RankDefinition {
  id: string;
  name: string;
  source: string;
}

export interface NovelSource {
  readonly id: string;
  readonly name: string;
  search(keyword: string): Promise<SearchResult[]>;
  getNovelInfo(id: string): Promise<NovelInfo>;
  getChapterList(id: string): Promise<ChapterInfo[]>;
  getChapterContent(chapterId: string, novelId?: string): Promise<ChapterContent>;
  /** 获取可用榜单列表（可选实现） */
  getRankList?(): RankDefinition[];
  /** 获取榜单数据（可选实现） */
  getRank?(rankId: string): Promise<RankItem[]>;
}

export interface AudioChapterInfo extends ChapterInfo {
  duration?: number; // 音频时长(秒)
  size?: number; // 文件大小(字节)
}

export interface AudioChapterContent {
  id: string;
  title: string;
  audioUrl: string;
  duration?: number;
  index: number;
}

export interface ToneOption {
  id: string;
  name: string;
  description?: string;
}

export interface AudiobookSource extends NovelSource {
  getAudioUrl(bookId: string, chapterId: string): Promise<string>;
  getTones(bookId: string): Promise<ToneOption[]>;
  getAudioChapterList(id: string): Promise<AudioChapterInfo[]>;
}
