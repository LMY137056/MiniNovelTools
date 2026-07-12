import { useNavigate } from "react-router-dom";
import { BookOpen, Trash2, Pause, Play, XCircle, Download, Sparkles, CheckCircle, AlertCircle, Folder } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { ProgressRing } from "@/components/ui/progress-ring";
import { LiquidButton } from "@/components/ui/liquid-button";
import { BlurFade } from "@/components/ui/blur-fade";
import { useNovelStore } from "@/stores/novelStore";
import type { DownloadTask } from "@/utils/mockData";

const statusConfig: Record<
  DownloadTask["status"],
  { label: string; className: string; dotClass: string }
> = {
  downloading: {
    label: "下载中",
    className: "bg-orange-500/10 text-orange-400 border border-orange-500/20",
    dotClass: "bg-orange-500",
  },
  paused: {
    label: "已暂停",
    className: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
    dotClass: "bg-amber-500",
  },
  complete: {
    label: "已完成",
    className: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
    dotClass: "bg-emerald-500",
  },
  error: {
    label: "出错",
    className: "bg-red-500/10 text-red-400 border border-red-500/20",
    dotClass: "bg-red-500",
  },
};

export default function Downloads() {
  const navigate = useNavigate();
  const { downloads, removeDownload, pauseDownload, resumeDownload, cancelDownload, concurrency } = useNovelStore();

  const activeDownloads = downloads.filter(d => d.status === "downloading" || d.status === "paused");
  const completedDownloads = downloads.filter(d => d.status === "complete");
  const errorDownloads = downloads.filter(d => d.status === "error");

  return (
    <div className="min-h-screen bg-app pt-24 pb-16 px-6">
      <div className="max-w-5xl mx-auto">
        {/* 标题 */}
        <div className="mb-10">
          <span className="text-orange-400/80 text-sm tracking-widest uppercase">Downloads</span>
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-white mt-2">
            下载
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-orange-400 to-amber-400"> 管理</span>
          </h1>
        </div>

        {/* 统计卡片 */}
        <div className="grid grid-cols-3 gap-4 mb-10">
          <GlassPanel className="p-5 group hover:border-orange-500/20 transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex items-center justify-center group-hover:bg-orange-500/15 transition-colors">
                <Download className="w-5 h-5 text-orange-400" />
              </div>
              <div>
                <p className="text-3xl font-bold text-white">{activeDownloads.length}</p>
                <p className="text-xs text-white/40 mt-0.5">进行中</p>
              </div>
            </div>
          </GlassPanel>
          <GlassPanel className="p-5 group hover:border-emerald-500/20 transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center group-hover:bg-emerald-500/15 transition-colors">
                <CheckCircle className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-3xl font-bold text-white">{completedDownloads.length}</p>
                <p className="text-xs text-white/40 mt-0.5">已完成</p>
              </div>
            </div>
          </GlassPanel>
          <GlassPanel className="p-5 group hover:border-amber-500/20 transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center group-hover:bg-amber-500/15 transition-colors">
                <Sparkles className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <p className="text-3xl font-bold text-white">{concurrency}</p>
                <p className="text-xs text-white/40 mt-0.5">并发数</p>
              </div>
            </div>
          </GlassPanel>
        </div>

        {/* 进行中 */}
        {activeDownloads.length > 0 && (
          <div className="mb-10">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
              </span>
              正在下载
            </h2>
            <div className="space-y-4">
              {activeDownloads.map((task, index) => {
                const status = statusConfig[task.status];
                return (
                  <BlurFade key={task.id} delay={index * 0.06}>
                    <GlassPanel className="p-5 group hover:border-orange-500/20 transition-colors">
                      <div className="flex items-center gap-6">
                        <div className="shrink-0">
                          <ProgressRing
                            progress={task.progress}
                            size={72}
                            strokeWidth={6}
                            color="#f97316"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-serif text-lg font-bold text-white truncate">
                              {task.novelName}
                            </h3>
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium shrink-0 ${status.className}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${status.dotClass} ${task.status === 'downloading' ? 'animate-pulse' : ''}`} />
                              {status.label}
                            </span>
                          </div>
                          <p className="text-white/50 text-sm">
                            已完成 <span className="text-white/80 font-medium">{task.completedChapters}</span> / {task.totalChapters} 章
                          </p>
                          <p className="text-white/30 text-xs mt-1">
                            速度: {task.speed}
                          </p>
                          {task.downloadPath && (
                            <p className="text-white/40 text-xs mt-2 flex items-center gap-1.5">
                              <Folder className="w-3 h-3 text-emerald-400/60" />
                              <span className="truncate">{task.downloadPath}</span>
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {task.status === "downloading" && (
                            <button
                              onClick={() => pauseDownload(task.id)}
                              className="p-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 hover:border-amber-500/30 transition-all"
                              title="暂停"
                            >
                              <Pause className="w-4 h-4" />
                            </button>
                          )}
                          {task.status === "paused" && (
                            <button
                              onClick={() => resumeDownload(task.id)}
                              className="p-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 hover:border-emerald-500/30 transition-all"
                              title="继续"
                            >
                              <Play className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              if (confirm("确定要取消下载吗？")) {
                                cancelDownload(task.id);
                              }
                            }}
                            className="p-2.5 rounded-xl bg-red-500/5 hover:bg-red-500/15 text-red-400 border border-red-500/10 hover:border-red-500/30 transition-all"
                            title="取消"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => removeDownload(task.id)}
                            className="p-2.5 rounded-xl hover:bg-white/5 text-white/20 hover:text-red-400 hover:bg-red-500/5 transition-all"
                            title="删除"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </GlassPanel>
                  </BlurFade>
                );
              })}
            </div>
          </div>
        )}

        {/* 已完成 */}
        {completedDownloads.length > 0 && (
          <div className="mb-10">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              已完成
            </h2>
            <div className="space-y-3">
              {completedDownloads.map((task, index) => (
                <BlurFade key={task.id} delay={index * 0.04}>
                  <GlassPanel className="p-5 group hover:border-emerald-500/15 transition-colors">
                    <div className="flex items-center gap-6">
                      <div className="shrink-0">
                        <ProgressRing
                          progress={100}
                          size={56}
                          strokeWidth={5}
                          color="#10b981"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-serif text-base font-bold text-white truncate">
                            {task.novelName}
                          </h3>
                          <span className="text-xs text-white/50 shrink-0">
                            {task.completedChapters} 章
                          </span>
                        </div>
                        <p className="text-white/40 text-xs">
                          {task.startedAt}
                        </p>
                        {task.downloadPath && (
                          <p className="text-emerald-400/60 text-xs mt-1 flex items-center gap-1.5">
                            <Folder className="w-3 h-3" />
                            <span className="truncate">{task.downloadPath}</span>
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => removeDownload(task.id)}
                        className="p-2 rounded-xl hover:bg-white/5 text-white/20 hover:text-red-400 hover:bg-red-500/5 transition-all"
                        title="删除记录"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </GlassPanel>
                </BlurFade>
              ))}
            </div>
          </div>
        )}

        {/* 失败 */}
        {errorDownloads.length > 0 && (
          <div className="mb-10">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400" />
              下载失败
            </h2>
            <div className="space-y-3">
              {errorDownloads.map((task, index) => (
                <BlurFade key={task.id} delay={index * 0.04}>
                  <GlassPanel className="p-5 border-red-500/20 hover:border-red-500/30 transition-colors">
                    <div className="flex items-center gap-6">
                      <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-6 h-6 text-red-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-serif text-base font-bold text-white truncate">
                            {task.novelName}
                          </h3>
                          <span className="text-xs text-red-400 shrink-0">失败</span>
                        </div>
                        <p className="text-white/40 text-xs">{task.startedAt}</p>
                      </div>
                      <button
                        onClick={() => removeDownload(task.id)}
                        className="p-2 rounded-xl hover:bg-red-500/10 text-white/30 hover:text-red-400 transition-all"
                        title="删除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </GlassPanel>
                </BlurFade>
              ))}
            </div>
          </div>
        )}

        {/* 空状态 */}
        {downloads.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-20 h-20 rounded-2xl bg-orange-500/5 border border-orange-500/10 flex items-center justify-center mb-6">
              <BookOpen className="w-10 h-10 text-orange-400/30" />
            </div>
            <p className="text-white/50 text-lg mb-2">暂无下载任务</p>
            <p className="text-white/30 text-sm mb-8">搜索你喜欢的小说，开始下载吧</p>
            <LiquidButton
              variant="primary"
              onClick={() => navigate("/")}
              className="!px-8 !py-3"
            >
              去搜索小说
            </LiquidButton>
          </div>
        )}
      </div>
    </div>
  );
}
