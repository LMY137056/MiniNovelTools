import { useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { AuroraBackground } from "@/components/ui/aurora-background";
import { ShootingStars } from "@/components/ui/shooting-stars";
import { SearchInput } from "@/components/ui/search-input";
import { GlassPanel } from "@/components/ui/glass-panel";
import { BlurFade } from "@/components/ui/blur-fade";
import NovelCard from "@/components/novel/NovelCard";
import SourceSelector from "@/components/novel/SourceSelector";
import { useNovelStore } from "@/stores/novelStore";
import { BookOpen, Sparkles, Zap, Download } from "lucide-react";

// 解析书籍 URL，提取 sourceId 和 bookId
// 支持：起点 https://www.qidian.com/book/123 / 番茄 https://fanqienovel.com/page/123
function parseBookUrl(url: string): { sourceId: string; bookId: string } | null {
  const qidianMatch = url.match(/qidian\.com\/book\/(\d+)/);
  if (qidianMatch) return { sourceId: "qidian", bookId: qidianMatch[1] };
  const fanqieMatch = url.match(/fanqienovel\.com\/page\/(\d+)/);
  if (fanqieMatch) return { sourceId: "fanqie", bookId: fanqieMatch[1] };
  return null;
}

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const keyword = searchParams.get("q") || "";

  const {
    searchResults,
    isSearching,
    searchKeyword,
    searchNovels,
    selectedSource,
    availableSources,
    setSelectedSource,
  } = useNovelStore();

  // 初始加载时，若 URL 有 q 参数则触发搜索
  useEffect(() => {
    if (keyword && keyword !== searchKeyword) {
      searchNovels(keyword);
    }
  }, [keyword, searchNovels, searchKeyword]);

  const handleSearch = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      setSearchParams({});
      return;
    }
    // 先检测是否为书籍 URL，是则直接跳转详情页
    const parsed = parseBookUrl(trimmed);
    if (parsed) {
      navigate(`/novel/${parsed.bookId}/${parsed.sourceId}`);
      return;
    }
    setSearchParams({ q: trimmed });
  };

  const hasSearched = searchKeyword !== "";

  return (
    <div className="min-h-screen bg-app">
      {/* Hero + 搜索区 */}
      {!hasSearched && (
        <AuroraBackground className="min-h-[calc(100vh-4rem)]">
          <div className="relative w-full">
            <div className="absolute inset-0 pointer-events-none">
              <ShootingStars className="h-full w-full" />
            </div>

            <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] px-6 text-center relative z-10 pt-8">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-orange-500/20 bg-orange-500/5 backdrop-blur-sm mb-8">
                <Sparkles className="w-4 h-4 text-orange-400" />
                <span className="text-sm text-orange-300/80 tracking-wide">多源聚合 · 极速下载</span>
              </div>

              <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl font-bold text-white leading-tight">
                发现你的
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-orange-400 via-amber-400 to-yellow-400">
                  下一本书
                </span>
              </h1>

              <p className="mt-6 text-lg text-white/50 max-w-xl leading-relaxed">
                聚合多个小说源，一键搜索，全本下载
              </p>

              <div className="mt-10 w-full max-w-xl">
                <SearchInput
                  placeholder="输入小说名称、作者，或粘贴书籍 URL..."
                  onSearch={handleSearch}
                  defaultValue={keyword}
                />
              </div>

              <div className="mt-10 flex items-center gap-8 text-white/30 text-sm">
                <div className="flex items-center gap-2">
                  <Download className="w-4 h-4 text-orange-400/60" />
                  <span>128 并发极速下载</span>
                </div>
                <div className="w-px h-4 bg-white/10" />
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400/60" />
                  <span>多源智能聚合</span>
                </div>
                <div className="w-px h-4 bg-white/10" />
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-yellow-400/60" />
                  <span>TXT 格式输出</span>
                </div>
              </div>
            </div>
          </div>
        </AuroraBackground>
      )}

      {/* 搜索结果区 */}
      {hasSearched && (
        <div className="pt-24 pb-16 px-6 min-h-screen">
          <div className="max-w-6xl mx-auto">
            {/* 搜索栏 + 源选择 */}
            <div className="mb-8">
              <GlassPanel className="p-5 mb-4">
                <SearchInput
                  placeholder="搜索小说名称、作者..."
                  onSearch={handleSearch}
                  defaultValue={keyword}
                />
              </GlassPanel>

              {availableSources.length > 1 && (
                <div className="flex items-center gap-3">
                  <span className="text-white/40 text-xs shrink-0">书源</span>
                  <SourceSelector
                    onSourceChange={setSelectedSource}
                    selectedSource={selectedSource}
                    sources={availableSources}
                  />
                </div>
              )}
            </div>

            {/* 加载中 */}
            {isSearching && (
              <div className="flex flex-col items-center justify-center py-32">
                <div className="relative">
                  <div className="h-12 w-12 rounded-full border-2 border-orange-500/20" />
                  <div className="h-12 w-12 rounded-full border-2 border-orange-500 border-t-transparent animate-spin absolute top-0 left-0" />
                </div>
                <p className="mt-4 text-white/40 text-sm">正在搜索...</p>
              </div>
            )}

            {/* 搜索结果 */}
            {!isSearching && searchResults.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <p className="text-white/50 text-sm">
                    共找到 <span className="text-white font-medium">{searchResults.length}</span> 个结果
                  </p>
                  <div className="flex items-center gap-2 text-white/30 text-xs">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>点击卡片查看详情</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {searchResults.map((novel, index) => (
                    <BlurFade key={`${novel.id}-${index}`} delay={index * 0.06}>
                      <NovelCard novel={novel} />
                    </BlurFade>
                  ))}
                </div>
              </div>
            )}

            {/* 无结果 */}
            {!isSearching && searchResults.length === 0 && (
              <div className="flex flex-col items-center justify-center py-32 text-center">
                <div className="w-20 h-20 rounded-2xl bg-white/[0.02] border border-white/[0.05] flex items-center justify-center mb-6">
                  <BookOpen className="w-10 h-10 text-white/20" />
                </div>
                <p className="text-white/50 text-lg">未找到相关小说</p>
                <p className="text-white/30 text-sm mt-2">请尝试更换关键词或切换其他书源</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
