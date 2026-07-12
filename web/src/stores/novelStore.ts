import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { NovelItem, ChapterItem, DownloadTask, SourceConfig } from "@/utils/mockData";
import { availableSources } from "@/utils/mockData";
import { novelApi, type ApiSearchResult, type DownloadFormat, type ApiRankDefinition, type ApiRankItem } from "@/services/novelApi";

interface NovelStore {
  searchKeyword: string;
  searchResults: NovelItem[];
  isSearching: boolean;
  currentNovel: NovelItem | null;
  currentChapters: ChapterItem[];
  isLoadingDetail: boolean;
  detailError: string | null;
  downloads: DownloadTask[];
  activeDownloadId: string | null;
  selectedSource: string;
  availableSources: SourceConfig[];
  downloadPath: string;
  autoDownloadCover: boolean;
  splitByVolume: boolean;
  concurrency: number;
  maxRetries: number;
  downloadFormat: DownloadFormat;
  theme: 'ember' | 'abyss' | 'amber';
  rankList: ApiRankDefinition[];
  currentRankItems: ApiRankItem[];
  isLoadingRank: boolean;
  currentRankId: string | null;

  setSearchKeyword: (keyword: string) => void;
  setSelectedSource: (sourceId: string) => void;
  searchNovels: (keyword: string) => Promise<void>;
  selectNovel: (id: string, sourceId?: string) => void;
  startDownload: (novelId: string, concurrency?: number, maxRetries?: number, splitByVolume?: boolean, format?: DownloadFormat) => void;
  pauseDownload: (taskId: string) => void;
  resumeDownload: (taskId: string) => void;
  cancelDownload: (taskId: string) => void;
  setDownloads: (downloads: DownloadTask[]) => void;
  setDownloadPath: (path: string) => void;
  setAutoDownloadCover: (enabled: boolean) => void;
  setSplitByVolume: (enabled: boolean) => void;
  setConcurrency: (n: number) => void;
  setMaxRetries: (n: number) => void;
  setDownloadFormat: (format: DownloadFormat) => void;
  setTheme: (theme: 'ember' | 'abyss' | 'amber') => void;
  removeDownload: (taskId: string) => void;
  resetAllSettings: () => void;
  fetchRankList: () => Promise<void>;
  fetchRank: (sourceId: string, rankId: string) => Promise<void>;
}

function convertApiResultToNovelItem(apiResult: ApiSearchResult): NovelItem {
  return {
    id: apiResult.id,
    name: apiResult.name,
    author: apiResult.author,
    cover: apiResult.cover || "",
    intro: apiResult.intro || "",
    category: apiResult.category || "",
    status: apiResult.status || "",
    lastChapter: "",
    updateTime: "",
    source: apiResult.sourceName || apiResult.source,
    sourceId: apiResult.source,
    chapterCount: apiResult.chapterCount || 0,
  };
}

export const useNovelStore = create<NovelStore>()(
  persist(
    (set, get) => ({
      searchKeyword: "",
      searchResults: [],
      isSearching: false,
      currentNovel: null,
      currentChapters: [],
      isLoadingDetail: false,
      detailError: null,
      downloads: [],
      activeDownloadId: null,
      selectedSource: "all",
      availableSources: availableSources,
      downloadPath: "",
      autoDownloadCover: true,
      splitByVolume: false,
      concurrency: 64,
      maxRetries: 3,
      downloadFormat: 'txt',
      theme: 'ember',
      rankList: [],
      currentRankItems: [],
      isLoadingRank: false,
      currentRankId: null,

      setSearchKeyword: (keyword) => set({ searchKeyword: keyword }),

      setSelectedSource: (sourceId) => {
        set({ selectedSource: sourceId });
        const { searchKeyword, searchNovels } = get();
        if (searchKeyword) {
          searchNovels(searchKeyword);
        }
      },

      searchNovels: async (keyword) => {
        set({ isSearching: true, searchKeyword: keyword });

        const { selectedSource } = get();

        try {
          const results = await novelApi.search(keyword, selectedSource);
          const novelItems = results.map(convertApiResultToNovelItem);
          set({ searchResults: novelItems, isSearching: false });
        } catch (error) {
          console.error("搜索失败:", error);
          set({ searchResults: [], isSearching: false });
        }
      },

      selectNovel: async (id, sourceId) => {
        const { searchResults } = get();

        let novelSource = sourceId;
        if (!novelSource) {
          const result = searchResults.find(r => r.id === id);
          if (result) {
            novelSource = result.sourceId;
          }
        }

        set({ isLoadingDetail: true, detailError: null, currentNovel: null, currentChapters: [] });

        if (novelSource) {
          try {
            const detail = await novelApi.detail(id, novelSource);
            const chapters = await novelApi.chapters(id, novelSource);
            const novelItem: NovelItem = {
              id: detail.id,
              name: detail.name,
              author: detail.author,
              cover: detail.cover || "",
              intro: detail.intro || "",
              category: detail.category || "",
              status: detail.status || "",
              lastChapter: detail.lastChapter || "",
              updateTime: detail.updateTime || "",
              source: detail.source,
              sourceId: detail.source,
              chapterCount: chapters.length,
            };
            const chapterItems: ChapterItem[] = chapters.map((ch, idx) => ({
              id: ch.id,
              title: ch.title,
              index: idx,
            }));
            set({ currentNovel: novelItem, currentChapters: chapterItems, isLoadingDetail: false });
            return;
          } catch (error) {
            console.error("获取详情失败:", error);
            set({ detailError: `获取详情失败: ${(error as Error).message}`, isLoadingDetail: false });
            return;
          }
        }

        set({ detailError: "未指定小说来源", isLoadingDetail: false });
      },

      startDownload: async (novelId, overrideConcurrency?: number, overrideMaxRetries?: number, overrideSplitByVolume?: boolean, overrideFormat?: DownloadFormat) => {
        const { currentNovel, downloadPath, concurrency: globalConcurrency, maxRetries: globalMaxRetries, splitByVolume: globalSplitByVolume, downloadFormat: globalFormat } = get();
        if (!currentNovel) return;

        const novel = currentNovel;
        const taskId = `dl_${Date.now()}`;
        const task: DownloadTask = {
          id: taskId,
          novelId,
          novelName: novel.name,
          progress: 0,
          totalChapters: novel.chapterCount,
          completedChapters: 0,
          speed: "计算中...",
          status: "downloading",
          startedAt: new Date().toLocaleString(),
          downloadPath: downloadPath || '',
        };
        set((state) => ({
          downloads: [task, ...state.downloads],
          activeDownloadId: taskId,
        }));

        const concurrency = overrideConcurrency !== undefined ? overrideConcurrency : globalConcurrency;
        const maxRetries = overrideMaxRetries !== undefined ? overrideMaxRetries : globalMaxRetries;
        const splitByVolume = overrideSplitByVolume !== undefined ? overrideSplitByVolume : globalSplitByVolume;
        const format = overrideFormat !== undefined ? overrideFormat : globalFormat;

        try {
          const response = await novelApi.download(novelId, novel.sourceId, downloadPath, concurrency, maxRetries, splitByVolume, format);
          const reader = response.body?.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          if (!reader) {
            throw new Error('无法读取下载流');
          }

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (!line.trim()) continue;
              try {
                const update = JSON.parse(line);
                if (update.status === 'start') {
                  set((state) => ({
                    downloads: state.downloads.map((d) =>
                      d.id === taskId
                        ? { ...d, totalChapters: update.total }
                        : d
                    ),
                  }));
                } else if (update.status === 'downloading' || update.status === 'paused') {
                  set((state) => ({
                    downloads: state.downloads.map((d) =>
                      d.id === taskId
                        ? {
                            ...d,
                            progress: update.progress,
                            completedChapters: update.completed,
                            totalChapters: update.total,
                            speed: update.speed || '计算中...',
                            status: update.status === 'paused' ? 'paused' as const : 'downloading' as const,
                          }
                        : d
                    ),
                  }));
                } else if (update.status === 'complete' || update.success === true) {
                  set((state) => ({
                    downloads: state.downloads.map((d) =>
                      d.id === taskId
                        ? {
                            ...d,
                            progress: 100,
                            completedChapters: update.completed,
                            totalChapters: update.total,
                            status: 'complete' as const,
                            speed: '已完成',
                            downloadPath: update.downloadPath || downloadPath || '',
                          }
                        : d
                    ),
                  }));
                  return;
                } else if (update.status === 'error') {
                  set((state) => ({
                    downloads: state.downloads.map((d) =>
                      d.id === taskId
                        ? { ...d, status: 'error' as const, speed: '下载失败' }
                        : d
                    ),
                  }));
                  return;
                }
              } catch {
              }
            }
          }

          // 流正常结束但未收到 complete 事件，标记为完成
          set((state) => ({
            downloads: state.downloads.map((d) =>
              d.id === taskId && d.status === 'downloading'
                ? { ...d, status: 'complete' as const, progress: 100, speed: '已完成' }
                : d
            ),
          }));
        } catch (error) {
          console.error('下载失败:', error);
          set((state) => ({
            downloads: state.downloads.map((d) =>
              d.id === taskId
                ? { ...d, status: 'error' as const, speed: '下载失败' }
                : d
            ),
          }));
        }
      },

      pauseDownload: async (taskId) => {
        try {
          await novelApi.pauseDownload(taskId);
          set((state) => ({
            downloads: state.downloads.map((d) =>
              d.id === taskId ? { ...d, status: 'paused' as const } : d
            ),
          }));
        } catch (error) {
          console.error('暂停失败:', error);
        }
      },

      resumeDownload: async (taskId) => {
        try {
          await novelApi.resumeDownload(taskId);
          set((state) => ({
            downloads: state.downloads.map((d) =>
              d.id === taskId ? { ...d, status: 'downloading' as const } : d
            ),
          }));
        } catch (error) {
          console.error('继续失败:', error);
        }
      },

      cancelDownload: async (taskId) => {
        try {
          await novelApi.cancelDownload(taskId);
          set((state) => ({
            downloads: state.downloads.map((d) =>
              d.id === taskId ? { ...d, status: 'error' as const, speed: '0 KB/s' } : d
            ),
          }));
        } catch (error) {
          console.error('取消失败:', error);
        }
      },

      setDownloads: (downloads) => set({ downloads }),
      removeDownload: (taskId) => {
        novelApi.deleteDownload(taskId).catch(() => {});
        set((state) => ({
          downloads: state.downloads.filter(d => d.id !== taskId),
        }));
      },

      setDownloadPath: (path) => set({ downloadPath: path }),
      setAutoDownloadCover: (enabled) => set({ autoDownloadCover: enabled }),
      setSplitByVolume: (enabled) => set({ splitByVolume: enabled }),
      setConcurrency: (n) => set({ concurrency: Math.min(Math.max(1, n), 128) }),
      setMaxRetries: (n) => set({ maxRetries: Math.max(0, n) }),
      setDownloadFormat: (format) => set({ downloadFormat: format }),
      setTheme: (theme) => {
        set({ theme });
        if (typeof document !== 'undefined') {
          document.documentElement.setAttribute('data-theme', theme);
        }
      },

      resetAllSettings: () => {
        set({
          downloadPath: "",
          autoDownloadCover: true,
          splitByVolume: false,
          selectedSource: "all",
          concurrency: 64,
          maxRetries: 3,
          downloadFormat: 'txt',
          theme: 'ember',
        });
        if (typeof document !== 'undefined') {
          document.documentElement.setAttribute('data-theme', 'ember');
        }
      },

      fetchRankList: async () => {
        try {
          const ranks = await novelApi.getRankList();
          set({ rankList: ranks });
        } catch (e) {
          console.error('获取榜单列表失败:', e);
        }
      },

      fetchRank: async (sourceId: string, rankId: string) => {
        set({ isLoadingRank: true, currentRankId: rankId });
        try {
          const items = await novelApi.getRank(sourceId, rankId);
          set({ currentRankItems: items, isLoadingRank: false });
        } catch (e) {
          console.error('获取榜单数据失败:', e);
          set({ currentRankItems: [], isLoadingRank: false });
        }
      },
    }),
    {
      name: "noveldl-settings",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        downloadPath: state.downloadPath,
        autoDownloadCover: state.autoDownloadCover,
        splitByVolume: state.splitByVolume,
        selectedSource: state.selectedSource,
        concurrency: state.concurrency,
        maxRetries: state.maxRetries,
        downloadFormat: state.downloadFormat,
        theme: state.theme,
        downloads: state.downloads.filter(d => d.status !== 'downloading'),
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.theme && typeof document !== 'undefined') {
          document.documentElement.setAttribute('data-theme', state.theme);
        }
      },
    }
  )
);
