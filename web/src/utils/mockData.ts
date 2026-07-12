export interface NovelItem {
  id: string;
  name: string;
  author: string;
  cover: string;
  intro: string;
  category: string;
  status: string;
  lastChapter: string;
  updateTime: string;
  source: string;
  sourceId: string;
  chapterCount: number;
}

export interface SourceConfig {
  id: string;
  name: string;
}

export const availableSources: SourceConfig[] = [
  { id: "fanqie", name: "番茄小说" },
  { id: "qidian", name: "起点中文网" },
];

export interface ChapterItem {
  id: string;
  title: string;
  index: number;
}

export interface DownloadTask {
  id: string;
  novelId: string;
  novelName: string;
  progress: number;
  totalChapters: number;
  completedChapters: number;
  speed: string;
  status: "downloading" | "complete" | "error" | "paused";
  startedAt: string;
  downloadPath?: string;
  failedCount?: number;
}
