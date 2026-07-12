import { useNavigate } from "react-router-dom";
import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NovelItem } from "@/utils/mockData";

interface NovelCardProps {
  novel: NovelItem;
}

export default function NovelCard({ novel }: NovelCardProps) {
  const navigate = useNavigate();

  const statusColor =
    novel.status === "已完结"
      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/20"
      : "bg-orange-500/15 text-orange-400 border-orange-500/20";

  return (
    <div
      onClick={() => navigate(`/novel/${novel.id}/${novel.sourceId}`)}
      className={cn(
        "group cursor-pointer rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-4",
        "hover:bg-white/[0.06] hover:border-orange-500/20 transition-all duration-300",
        "hover:shadow-lg hover:shadow-orange-500/5"
      )}
    >
      <div className="flex gap-4">
        <div className="w-24 h-32 flex-shrink-0 overflow-hidden rounded-xl relative">
          <img
            src={novel.cover}
            alt={novel.name}
            className="w-full h-full object-cover rounded-xl transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <h3 className="font-serif text-lg font-semibold text-white truncate group-hover:text-orange-400 transition-colors">
            {novel.name}
          </h3>

          <div className="flex items-center gap-2 text-sm text-white/50 flex-wrap">
            <span>{novel.author}</span>
            {novel.category && (
              <>
                <span className="text-white/20">|</span>
                <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-xs text-white/60">
                  {novel.category}
                </span>
              </>
            )}
            {novel.status && (
              <span className={cn("px-2 py-0.5 rounded-md border text-xs", statusColor)}>
                {novel.status}
              </span>
            )}
          </div>

          <p className="text-sm text-white/40 line-clamp-2 leading-relaxed">{novel.intro}</p>

          <div className="flex items-center gap-1 text-xs text-white/30 mt-auto">
            <BookOpen className="w-3 h-3" />
            <span>
              {novel.chapterCount > 0
                ? `${novel.chapterCount} 章`
                : "点击查看章节"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
