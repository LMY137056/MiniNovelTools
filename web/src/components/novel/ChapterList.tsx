import { useState } from "react";
import { ChevronDown, ChevronUp, List } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChapterItem } from "@/utils/mockData";

interface ChapterListProps {
  chapters: ChapterItem[];
  novelId: string;
}

const INITIAL_VISIBLE_COUNT = 30;

export default function ChapterList({ chapters, novelId: _novelId }: ChapterListProps) {
  const [expanded, setExpanded] = useState(false);

  const visibleChapters = expanded
    ? chapters
    : chapters.slice(0, INITIAL_VISIBLE_COUNT);

  const hasMore = chapters.length > INITIAL_VISIBLE_COUNT;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <List className="w-4 h-4 text-orange-400" />
          <h3 className="font-serif text-lg font-semibold text-white">章节列表</h3>
        </div>
        <span className="text-sm text-white/40">共 {chapters.length} 章</span>
      </div>

      <div className="max-h-[560px] overflow-y-auto custom-scroll">
        {visibleChapters.map((chapter) => (
          <div
            key={chapter.id}
            className={cn(
              "flex items-center gap-3 px-5 py-3 border-b border-white/[0.03]",
              "transition-all duration-200 hover:bg-white/[0.04]"
            )}
          >
            <span className="text-orange-400/70 font-mono text-sm w-12 text-right flex-shrink-0">
              {chapter.index + 1}
            </span>
            <span className="text-sm text-white/70 truncate">
              {chapter.title}
            </span>
          </div>
        ))}
      </div>

      {hasMore && (
        <button
          onClick={() => setExpanded(!expanded)}
          className={cn(
            "w-full flex items-center justify-center gap-2 py-3",
            "text-sm text-white/50 hover:text-white/80",
            "transition-colors duration-200 hover:bg-white/[0.04]"
          )}
        >
          {expanded ? (
            <>
              收起
              <ChevronUp className="w-4 h-4" />
            </>
          ) : (
            <>
              展开全部 {chapters.length - INITIAL_VISIBLE_COUNT} 章
              <ChevronDown className="w-4 h-4" />
            </>
          )}
        </button>
      )}
    </div>
  );
}
