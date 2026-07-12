import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { BackgroundBeams } from "@/components/ui/background-beams";
import { GlassPanel } from "@/components/ui/glass-panel";
import ChapterList from "@/components/novel/ChapterList";
import DownloadPanel from "@/components/novel/DownloadPanel";
import { useNovelStore } from "@/stores/novelStore";
import { ArrowLeft, BookOpen, User, Tag, Clock, FileText } from "lucide-react";

export default function NovelDetail() {
  const { id, sourceId } = useParams<{ id: string; sourceId?: string }>();
  const navigate = useNavigate();
  const { currentNovel, currentChapters, selectNovel, isLoadingDetail, detailError } = useNovelStore();

  useEffect(() => {
    if (id) {
      selectNovel(id, sourceId);
    }
  }, [id, sourceId, selectNovel]);

  if (isLoadingDetail) {
    return (
      <div className="min-h-screen bg-app flex flex-col items-center justify-center gap-4">
        <div className="relative">
          <div className="h-12 w-12 rounded-full border-2 border-orange-500/20" />
          <div className="h-12 w-12 rounded-full border-2 border-orange-500 border-t-transparent animate-spin absolute top-0 left-0" />
        </div>
        <p className="text-white/50 text-sm">正在加载小说详情...</p>
      </div>
    );
  }

  if (detailError || !currentNovel) {
    return (
      <div className="min-h-screen bg-app flex flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-500/5 border border-red-500/10 flex items-center justify-center">
          <BookOpen className="w-8 h-8 text-red-400/40" />
        </div>
        <p className="text-white/60 text-lg">
          {detailError || "未找到该小说"}
        </p>
        <button
          onClick={() => navigate("/")}
          className="px-6 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 text-sm transition-all hover:border-orange-500/30 hover:text-orange-400"
        >
          返回搜索
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app pt-24 pb-16 px-6 relative">
      <BackgroundBeams className="pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-white/40 hover:text-orange-400 transition-colors mb-6 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span className="text-sm">返回</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 左栏 - 小说信息 */}
          <div className="lg:col-span-1">
            <GlassPanel className="p-6 sticky top-24">
              {/* 封面 */}
              <div className="aspect-[3/4] rounded-2xl overflow-hidden mb-6 border border-white/5 group relative">
                <img
                  src={currentNovel.cover}
                  alt={currentNovel.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>

              {/* 书名 */}
              <h1 className="font-serif text-2xl font-bold text-white mb-4 leading-tight">
                {currentNovel.name}
              </h1>

              {/* 信息 */}
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3 text-white/60 text-sm">
                  <User className="w-4 h-4 text-orange-400/60 shrink-0" />
                  <span className="truncate">{currentNovel.author}</span>
                </div>
                {currentNovel.category && (
                  <div className="flex items-center gap-3 text-white/60 text-sm">
                    <Tag className="w-4 h-4 text-amber-400/60 shrink-0" />
                    <span>{currentNovel.category}</span>
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-yellow-400/60 shrink-0" />
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      currentNovel.status === "已完结"
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        : "bg-orange-500/10 text-orange-400 border border-orange-500/20"
                    }`}
                  >
                    {currentNovel.status}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-white/60 text-sm">
                  <FileText className="w-4 h-4 text-orange-400/60 shrink-0" />
                  <span>{currentNovel.chapterCount} 章</span>
                </div>
                {currentNovel.lastChapter && (
                  <div className="flex items-center gap-3 text-white/40 text-xs">
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span className="truncate">最新: {currentNovel.lastChapter}</span>
                  </div>
                )}
              </div>

              {/* 分隔线 */}
              <div className="h-px bg-gradient-to-r from-transparent via-orange-500/15 to-transparent mb-6" />

              {/* 简介 */}
              <div className="mb-6">
                <h3 className="text-sm text-white/40 uppercase tracking-wider mb-3">简介</h3>
                <p className="text-white/50 text-sm leading-relaxed line-clamp-6 whitespace-pre-line">
                  {currentNovel.intro}
                </p>
              </div>

              {/* 下载面板 */}
              <DownloadPanel novel={currentNovel} />
            </GlassPanel>
          </div>

          {/* 右栏 - 章节列表 */}
          <div className="lg:col-span-2">
            <ChapterList chapters={currentChapters} novelId={id || ""} />
          </div>
        </div>
      </div>
    </div>
  );
}
