import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BlurFade } from "@/components/ui/blur-fade";
import { GlassPanel } from "@/components/ui/glass-panel";
import { useNovelStore } from "@/stores/novelStore";
import type { ApiRankDefinition } from "@/services/novelApi";
import { Trophy, Crown, Medal, Award, BookOpen, ExternalLink, Loader2 } from "lucide-react";

// 源名称映射
const SOURCE_NAMES: Record<string, string> = {
  qidian: "起点中文网",
  fanqie: "番茄小说",
};

// 源官网 URL（新窗口打开）
const SOURCE_SITES: Record<string, string> = {
  qidian: "https://www.qidian.com/",
  fanqie: "https://fanqienovel.com/",
};

// 排名图标颜色
function getRankStyle(rank: number): string {
  if (rank === 1) return "text-amber-400";
  if (rank === 2) return "text-slate-300";
  if (rank === 3) return "text-orange-600";
  return "text-white/30";
}

function getRankBg(rank: number): string {
  if (rank === 1) return "bg-amber-500/20 border-amber-500/30";
  if (rank === 2) return "bg-slate-400/20 border-slate-400/30";
  if (rank === 3) return "bg-orange-600/20 border-orange-600/30";
  return "bg-white/5 border-white/10";
}

export default function Ranking() {
  const navigate = useNavigate();
  const {
    rankList,
    currentRankItems,
    isLoadingRank,
    currentRankId,
    fetchRankList,
    fetchRank,
  } = useNovelStore();

  useEffect(() => {
    fetchRankList();
  }, [fetchRankList]);

  // 默认加载第一个榜单
  useEffect(() => {
    if (rankList.length > 0 && !currentRankId) {
      const first = rankList[0];
      fetchRank(first.source, first.id);
    }
  }, [rankList, currentRankId, fetchRank]);

  const handleRankClick = (rank: ApiRankDefinition) => {
    fetchRank(rank.source, rank.id);
  };

  return (
    <div className="min-h-screen bg-app">
      {/* 标题区 */}
      <div className="relative pt-20 pb-6 px-4">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-orange-500/5 rounded-full blur-3xl" />
          <div className="absolute top-10 right-1/4 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto">
          <BlurFade>
            <div className="flex items-center justify-between mb-6">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/30">
                    <Trophy className="w-5 h-5 text-orange-400" />
                  </div>
                  <h1 className="text-3xl font-bold text-white">小说榜单 / Top Rankings</h1>
                </div>
                <p className="text-white/40 text-sm ml-13">各大书源权威榜单，发现热门好书</p>
              </div>
              {/* 官网链接（新窗口打开） */}
              <div className="flex items-center gap-2">
                <a
                  href={SOURCE_SITES.qidian}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-sm transition-all"
                  title="在新窗口打开起点中文网官网"
                >
                  <ExternalLink className="w-4 h-4" />
                  起点官网
                </a>
                <a
                  href={SOURCE_SITES.fanqie}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-sm transition-all"
                  title="在新窗口打开番茄小说官网"
                >
                  <ExternalLink className="w-4 h-4" />
                  番茄官网
                </a>
              </div>
            </div>
          </BlurFade>

          {/* 榜单切换标签 - 平铺，带源前缀 */}
          <BlurFade delay={0.1}>
            {rankList.length === 0 ? (
              <div className="text-white/30 text-sm mb-6">加载榜单列表中...</div>
            ) : (
              <div className="flex flex-wrap gap-2 mb-6">
                {rankList.map((rank) => {
                  const isActive = currentRankId === rank.id;
                  const sourceName = SOURCE_NAMES[rank.source] || rank.source;
                  return (
                    <button
                      key={`${rank.source}-${rank.id}`}
                      onClick={() => handleRankClick(rank)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm transition-all border ${
                        isActive
                          ? "bg-orange-500/20 border-orange-500/40 text-orange-300"
                          : "bg-white/5 border-white/10 text-white/50 hover:text-white/80 hover:border-white/20"
                      }`}
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>{rank.name}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                        isActive ? "bg-orange-500/20 text-orange-400/80" : "bg-white/5 text-white/30"
                      }`}>{sourceName}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </BlurFade>
        </div>
      </div>

      {/* 榜单内容 */}
      <div className="max-w-7xl mx-auto px-4 pb-16">
        {isLoadingRank ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-orange-400 animate-spin" />
            <span className="ml-3 text-white/40">加载榜单数据中...</span>
          </div>
        ) : currentRankItems.length === 0 ? (
          <GlassPanel className="p-12 text-center">
            <BookOpen className="w-12 h-12 text-white/20 mx-auto mb-4" />
            <p className="text-white/40">暂无榜单数据</p>
          </GlassPanel>
        ) : (
          <div className="grid gap-3">
            {currentRankItems.map((item, idx) => {
              const rank = item.rankNum || idx + 1;
              return (
                <BlurFade key={`${item.source}-${item.id}-${idx}`} delay={idx * 0.03}>
                  <div
                    onClick={() => navigate(`/novel/${item.id}/${item.source}`)}
                    className={`group flex items-start gap-4 p-4 rounded-2xl border cursor-pointer transition-all hover:scale-[1.01] ${getRankBg(rank)} backdrop-blur-sm hover:shadow-lg hover:shadow-orange-500/5`}
                  >
                    {/* 排名 */}
                    <div className="flex-shrink-0 flex items-center justify-center w-12 h-12">
                      {rank <= 3 ? (
                        rank === 1 ? <Crown className={`w-7 h-7 ${getRankStyle(rank)}`} /> :
                        rank === 2 ? <Medal className={`w-7 h-7 ${getRankStyle(rank)}`} /> :
                        <Award className={`w-7 h-7 ${getRankStyle(rank)}`} />
                      ) : (
                        <span className={`text-xl font-bold ${getRankStyle(rank)}`}>{rank}</span>
                      )}
                    </div>

                    {/* 封面 */}
                    {item.cover && (
                      <div className="flex-shrink-0 w-16 h-22 rounded-lg overflow-hidden bg-white/5">
                        <img
                          src={item.cover}
                          alt=""
                          className="w-full h-full object-cover"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => { (e.target as HTMLImageElement).parentElement!.style.display = "none"; }}
                        />
                      </div>
                    )}

                    {/* 信息 */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-white font-medium text-base truncate group-hover:text-orange-300 transition-colors">
                          {item.name}
                        </h3>
                        {item.rankValue && (
                          <span className="flex-shrink-0 px-2 py-0.5 rounded-md bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs">
                            {item.rankValue}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-white/40 mb-1">
                        <span>{item.author}</span>
                        {item.category && <span className="px-1.5 py-0.5 rounded bg-white/5">{item.category}</span>}
                        {item.subCategory && <span className="text-white/30">{item.subCategory}</span>}
                        {item.wordCount && <span>{item.wordCount}</span>}
                      </div>
                      {item.intro && (
                        <p className="text-sm text-white/40 line-clamp-2 leading-relaxed">{item.intro}</p>
                      )}
                    </div>
                  </div>
                </BlurFade>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
