import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Zap, RefreshCcw, BookOpen, Download, ChevronDown, ChevronUp, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { LiquidButton } from "@/components/ui/liquid-button";
import { useNovelStore } from "@/stores/novelStore";
import type { NovelItem } from "@/utils/mockData";
import { FORMAT_GROUPS, getFormatInfo } from "@/utils/formats";
import type { DownloadFormat } from "@/services/novelApi";

interface DownloadPanelProps {
  novel: NovelItem;
}

const CONCURRENCY_OPTIONS = [8, 16, 32, 64, 128];
const RETRY_OPTIONS = [0, 1, 3, 5, 10];

export default function DownloadPanel({ novel }: DownloadPanelProps) {
  const navigate = useNavigate();
  const {
    startDownload,
    concurrency: globalConcurrency,
    maxRetries: globalMaxRetries,
    splitByVolume: globalSplitByVolume,
    downloadFormat: globalFormat,
  } = useNovelStore();

  const [concurrency, setConcurrency] = useState(globalConcurrency);
  const [maxRetries, setMaxRetries] = useState(globalMaxRetries);
  const [splitByVolume, setSplitByVolume] = useState(globalSplitByVolume);
  const [format, setFormat] = useState<DownloadFormat>(globalFormat);
  const [showAllFormats, setShowAllFormats] = useState(false);

  const handleDownload = () => {
    startDownload(novel.id, concurrency, maxRetries, splitByVolume, format);
    navigate("/downloads");
  };

  // 常用格式（始终显示）+ 其他格式（折叠）
  const commonGroup = FORMAT_GROUPS[0];
  const otherGroups = FORMAT_GROUPS.slice(1);
  const currentFormatInfo = getFormatInfo(format);

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-5 space-y-5">
      <div className="flex items-center gap-2">
        <Download className="w-4 h-4 text-orange-400" />
        <h3 className="font-serif text-lg font-semibold text-white">下载设置</h3>
      </div>

      {/* Download Format */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm text-white/60">下载格式</span>
            <span className="text-xs text-white/30">
              .{currentFormatInfo?.ext || "txt"}
            </span>
            {currentFormatInfo?.requiresCalibre && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400/70 border border-amber-500/20">
                需 Calibre
              </span>
            )}
          </div>
          <button
            onClick={() => setShowAllFormats(!showAllFormats)}
            className="flex items-center gap-1 text-xs text-white/40 hover:text-white/70 transition-colors"
          >
            {showAllFormats ? "收起" : "全部格式"}
            {showAllFormats ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        {/* 常用格式（始终显示） */}
        <div className="grid grid-cols-3 gap-1.5">
          {commonGroup.formats.map((opt) => {
            const isSelected = format === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setFormat(opt.id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                  isSelected
                    ? "bg-gradient-to-br from-orange-500/20 to-amber-500/20 text-white border border-orange-500/30"
                    : "text-white/40 hover:text-white/70 hover:bg-white/[0.04] border border-white/5"
                )}
              >
                <span>{opt.nameEn}</span>
                <span className="text-[10px] opacity-50">.{opt.ext}</span>
              </button>
            );
          })}
        </div>

        {/* 其他格式（折叠/展开） */}
        {showAllFormats && (
          <div className="space-y-3 mt-3 pt-3 border-t border-white/5">
            {otherGroups.map((group) => (
              <div key={group.id} className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-white/40 uppercase tracking-wider">{group.nameEn}</span>
                  <span className="text-[10px] text-white/20">/ {group.name}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {group.formats.map((opt) => {
                    const isSelected = format === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => setFormat(opt.id)}
                        title={opt.description}
                        className={cn(
                          "flex flex-col items-center justify-center gap-0.5 py-2 rounded-lg text-xs font-medium transition-all duration-200",
                          isSelected
                            ? "bg-gradient-to-br from-orange-500/20 to-amber-500/20 text-white border border-orange-500/30"
                            : "text-white/40 hover:text-white/70 hover:bg-white/[0.04] border border-white/5"
                        )}
                      >
                        <span>{opt.nameEn}</span>
                        <span className="text-[9px] opacity-50">.{opt.ext}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-white/30">
          {currentFormatInfo?.description || "纯文本格式，体积小，兼容性高"}
        </p>
        {currentFormatInfo?.requiresCalibre && (
          <p className="text-[10px] text-amber-400/50 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            此格式需要安装 Calibre（ebook-convert），未安装时下载会失败
          </p>
        )}
      </div>

      {/* Concurrency */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" />
          <label className="text-sm text-white/60">并发下载数</label>
        </div>
        <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-1 gap-1">
          {CONCURRENCY_OPTIONS.map((n) => (
            <button
              key={n}
              onClick={() => setConcurrency(n)}
              className={cn(
                "flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                concurrency === n
                  ? "bg-gradient-to-r from-orange-500/20 to-amber-500/20 text-white border border-orange-500/30"
                  : "text-white/40 hover:text-white/70 hover:bg-white/[0.04]"
              )}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="text-xs text-white/30">同时下载的章节数量，越高速度越快</p>
      </div>

      {/* Retry Count */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <RefreshCcw className="w-4 h-4 text-amber-400" />
          <label className="text-sm text-white/60">失败重试次数</label>
        </div>
        <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-1 gap-1">
          {RETRY_OPTIONS.map((n) => (
            <button
              key={n}
              onClick={() => setMaxRetries(n)}
              className={cn(
                "flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                maxRetries === n
                  ? "bg-gradient-to-r from-orange-500/20 to-amber-500/20 text-white border border-orange-500/30"
                  : "text-white/40 hover:text-white/70 hover:bg-white/[0.04]"
              )}
            >
              {n === 0 ? "不重试" : `${n}次`}
            </button>
          ))}
        </div>
        <p className="text-xs text-white/30">章节下载失败时自动重试的次数</p>
      </div>

      {/* Split by Volume Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-emerald-400" />
          <label className="text-sm text-white/60">按卷分割</label>
        </div>
        <button
          onClick={() => setSplitByVolume(!splitByVolume)}
          className={cn(
            "relative w-11 h-6 rounded-full transition-colors duration-300",
            splitByVolume ? "bg-emerald-500" : "bg-white/10"
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-lg transition-transform duration-300",
              splitByVolume && "translate-x-5"
            )}
          />
        </button>
      </div>
      <p className="text-xs text-white/30 -mt-3">
        {splitByVolume
          ? `将小说按卷分割为多个 .${currentFormatInfo?.ext || "txt"} 文件`
          : `下载为单个合并 .${currentFormatInfo?.ext || "txt"} 文件`}
      </p>

      {/* Download Button */}
      <LiquidButton
        onClick={handleDownload}
        className="w-full py-3 text-white font-semibold text-base"
      >
        一键下载
      </LiquidButton>
    </div>
  );
}
