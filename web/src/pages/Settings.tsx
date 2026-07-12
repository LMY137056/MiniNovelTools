import { useState, useEffect } from "react";
import {
  FolderOpen,
  FolderSearch,
  Save,
  RotateCcw,
  BookOpen,
  Download,
  Info,
  Layers,
  Zap,
  RefreshCcw,
  Settings as SettingsIcon,
  FileText,
  FileType,
  BookMarked,
  Smartphone,
  Book,
  Archive,
  Monitor,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Palette,
} from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { useNovelStore } from "@/stores/novelStore";
import { FORMAT_GROUPS, UNSUPPORTED_FORMATS, getFormatExt } from "@/utils/formats";
import type { DownloadFormat } from "@/services/novelApi";
import { novelApi } from "@/services/novelApi";

const GROUP_ICONS: Record<string, typeof FileText> = {
  common: FileText,
  kindle: Book,
  writing: FileType,
  archive: Archive,
  legacy: Monitor,
};

export default function Settings() {
  const {
    downloadPath,
    autoDownloadCover,
    splitByVolume,
    concurrency,
    maxRetries,
    downloadFormat,
    theme,
    setDownloadPath,
    setAutoDownloadCover,
    setSplitByVolume,
    setConcurrency,
    setMaxRetries,
    setDownloadFormat,
    setTheme,
    resetAllSettings,
  } = useNovelStore();

  const [pathInput, setPathInput] = useState(downloadPath);
  const [saveTip, setSaveTip] = useState("");
  const [calibreAvailable, setCalibreAvailable] = useState<boolean | null>(null);
  const [browsing, setBrowsing] = useState(false);
  const [browseError, setBrowseError] = useState("");

  useEffect(() => {
    setPathInput(downloadPath);
  }, [downloadPath]);

  useEffect(() => {
    novelApi.getFormats().then((data) => {
      setCalibreAvailable(data.calibreAvailable);
    }).catch(() => {
      setCalibreAvailable(null);
    });
  }, []);

  const handleSavePath = () => {
    setDownloadPath(pathInput.trim());
    setSaveTip("保存成功");
    setTimeout(() => setSaveTip(""), 2000);
  };

  const handleBrowse = async () => {
    setBrowsing(true);
    setBrowseError("");
    try {
      const selected = await novelApi.selectFolder("选择小说下载保存路径");
      setPathInput(selected);
      setDownloadPath(selected);
      setSaveTip("已选择路径并保存");
      setTimeout(() => setSaveTip(""), 2000);
    } catch (e: any) {
      setBrowseError(e.message || "选择文件夹失败");
    } finally {
      setBrowsing(false);
    }
  };

  const handleReset = () => {
    if (confirm("确定要恢复所有默认设置吗？")) {
      resetAllSettings();
      setPathInput("");
      setSaveTip("已恢复默认设置");
      setTimeout(() => setSaveTip(""), 2000);
    }
  };

  const concurrencyOptions = [8, 16, 32, 64, 128];
  const retryOptions = [0, 1, 3, 5, 10];

  const themeOptions = [
    {
      id: 'ember' as const,
      name: '暗夜余烬',
      nameEn: 'Ember',
      desc: '深黑 + 橙暖',
      colors: ['#07070b', '#ff7a18', '#ffb347'],
    },
    {
      id: 'abyss' as const,
      name: '深渊之蓝',
      nameEn: 'Abyss',
      desc: '大黑 + 五彩斑斓的蓝',
      colors: ['#04060f', '#4cc9f0', '#4895ef'],
    },
    {
      id: 'amber' as const,
      name: '晨曦琥珀',
      nameEn: 'Amber',
      desc: '深褐 + 琥珀金',
      colors: ['#0d0a06', '#f59e0b', '#fbbf24'],
    },
  ];

  const Toggle = ({ enabled, onChange }: { enabled: boolean; onChange: () => void }) => (
    <button
      onClick={onChange}
      className={`relative w-12 h-6 rounded-full transition-all duration-300 ${
        enabled ? "bg-orange-500" : "bg-white/10"
      }`}
    >
      <span
        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-lg transition-all duration-300 ${
          enabled ? "left-6" : "left-0.5"
        }`}
      />
    </button>
  );

  return (
    <div className="min-h-screen bg-app pt-24 pb-16 px-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <span className="text-orange-400/80 text-sm tracking-widest uppercase">Settings</span>
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-white mt-2">
            系统
            <span className="text-amber-400"> 设置</span>
          </h1>
        </div>

        {/* 下载设置 */}
        <GlassPanel className="p-6 mb-6 group hover:border-orange-500/15 transition-colors">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-2xl bg-orange-500/10 flex items-center justify-center group-hover:bg-orange-500/15 transition-colors">
              <Download className="w-5 h-5 text-orange-400" />
            </div>
            <div>
              <h2 className="font-semibold text-white text-lg">下载设置</h2>
              <p className="text-sm text-white/40">配置小说下载相关选项</p>
            </div>
          </div>

          {/* 主题选择 */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-white/80 text-sm flex items-center gap-2">
                  <Palette className="w-4 h-4 text-orange-400" />
                  界面主题
                </p>
                <p className="text-white/40 text-xs mt-1">
                  3 种主题均遵守设计理念：深色 + 暖色点缀，无紫色
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {themeOptions.map((opt) => {
                const isSelected = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setTheme(opt.id)}
                    className={`relative flex flex-col gap-2 p-3 rounded-xl text-left transition-all duration-200 ${
                      isSelected
                        ? "bg-gradient-to-br from-orange-500/20 to-amber-500/20 border border-orange-500/40"
                        : "bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-medium ${isSelected ? "text-orange-400" : "text-white/80"}`}>
                        {opt.name}
                      </span>
                      <span className={`text-xs ${isSelected ? "text-orange-300/70" : "text-white/30"}`}>
                        {opt.nameEn}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {opt.colors.map((c, i) => (
                        <span
                          key={i}
                          className="w-4 h-4 rounded-full border border-white/20"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                      <span className="text-xs text-white/40 ml-1">{opt.desc}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 下载路径 */}
          <div className="mb-6">
            <label className="block text-white/70 text-sm mb-2">
              下载路径
            </label>
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <FolderOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  type="text"
                  value={pathInput}
                  onChange={(e) => setPathInput(e.target.value)}
                  placeholder="请输入或点击浏览选择下载保存路径"
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder:text-white/20 focus:outline-none focus:border-orange-500/50 transition-colors"
                />
              </div>
              <button
                onClick={handleBrowse}
                disabled={browsing}
                className="px-4 py-2.5 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 text-orange-300 border border-orange-500/30 hover:border-orange-500/40 flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                title="打开 Windows 资源管理器选择文件夹"
              >
                <FolderSearch className="w-4 h-4" />
                {browsing ? "选择中..." : "浏览"}
              </button>
              <button
                onClick={handleSavePath}
                className="px-5 py-2.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/20 hover:border-orange-500/30 flex items-center gap-2 transition-all"
              >
                <Save className="w-4 h-4" />
                保存
              </button>
            </div>
            <p className="text-xs text-white/30 mt-2">
              {downloadPath ? (
                <span className="text-emerald-400/70">当前路径：{downloadPath}</span>
              ) : (
                <span>默认路径：程序运行目录下的 downloads 文件夹</span>
              )}
            </p>
            {saveTip && (
              <p className="text-xs text-emerald-400 mt-2">{saveTip}</p>
            )}
            {browseError && (
              <p className="text-xs text-rose-400 mt-2">{browseError}</p>
            )}
          </div>

          {/* 自动下载封面 */}
          <div className="flex items-center justify-between py-4 border-t border-white/5">
            <div>
              <p className="text-white/80 text-sm">自动下载封面</p>
              <p className="text-white/40 text-xs mt-1">
                下载小说时同步下载封面图片
              </p>
            </div>
            <Toggle enabled={autoDownloadCover} onChange={() => setAutoDownloadCover(!autoDownloadCover)} />
          </div>

          {/* 默认下载格式 */}
          <div className="py-4 border-t border-white/5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-white/80 text-sm">默认下载格式</p>
                <p className="text-white/40 text-xs mt-1">
                  设置下载时的默认文件格式，共 {FORMAT_GROUPS.reduce((s, g) => s + g.formats.length, 0)} 种可选
                </p>
              </div>
              {/* Calibre 状态 */}
              <div className="flex items-center gap-1.5 text-xs">
                {calibreAvailable === null ? (
                  <span className="text-white/30">检测中...</span>
                ) : calibreAvailable ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400/70">Calibre 已安装</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-amber-400/70">未安装 Calibre</span>
                  </>
                )}
              </div>
            </div>

            {/* 按分类展示所有格式 */}
            <div className="space-y-4 mt-4">
              {FORMAT_GROUPS.map((group) => {
                const GroupIcon = GROUP_ICONS[group.id] || FileText;
                return (
                  <div key={group.id} className="space-y-2">
                    <div className="flex items-center gap-1.5">
                      <GroupIcon className="w-3 h-3 text-orange-400/60" />
                      <span className="text-xs text-white/40 uppercase tracking-wider">{group.nameEn}</span>
                      <span className="text-xs text-white/30">/ {group.name}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {group.formats.map((fmt) => {
                        const isSelected = downloadFormat === fmt.id;
                        const needsCalibre = fmt.requiresCalibre && !calibreAvailable;
                        return (
                          <button
                            key={fmt.id}
                            onClick={() => setDownloadFormat(fmt.id)}
                            className={`relative flex flex-col items-start gap-0.5 px-3 py-2 rounded-lg text-left transition-all duration-200 ${
                              isSelected
                                ? "bg-gradient-to-br from-orange-500/20 to-amber-500/20 border border-orange-500/40"
                                : "bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 w-full">
                              <span className={`text-sm font-medium ${isSelected ? "text-orange-400" : "text-white/70"}`}>
                                {fmt.nameEn}
                              </span>
                              <span className={`text-xs ${isSelected ? "text-orange-300/70" : "text-white/30"}`}>
                                .{fmt.ext}
                              </span>
                              {fmt.requiresCalibre && (
                                <span className="ml-auto text-[10px] px-1 rounded bg-amber-500/10 text-amber-400/60 border border-amber-500/20">
                                  Calibre
                                </span>
                              )}
                            </div>
                            <span className={`text-xs leading-tight ${isSelected ? "text-orange-200/60" : "text-white/30"}`}>
                              {fmt.description}
                            </span>
                            {needsCalibre && (
                              <span className="text-[10px] text-amber-400/50 mt-0.5">
                                未安装 Calibre 将无法生成
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 不支持的格式 */}
            <div className="mt-5 pt-4 border-t border-white/5">
              <div className="flex items-center gap-1.5 mb-2">
                <XCircle className="w-3.5 h-3.5 text-red-400/60" />
                <span className="text-xs text-white/40 uppercase tracking-wider">Unsupported</span>
                <span className="text-xs text-white/30">/ 不支持生成的格式</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {UNSUPPORTED_FORMATS.map((fmt) => (
                  <div
                    key={fmt.id}
                    className="flex flex-col gap-0.5 px-3 py-2 rounded-lg bg-white/[0.02] border border-white/5 opacity-50 cursor-not-allowed"
                    title={fmt.reason}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium text-white/40">{fmt.name}</span>
                      <span className="text-xs text-white/20">{fmt.ext}</span>
                    </div>
                    <span className="text-[10px] text-white/20 leading-tight">{fmt.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 按卷分割 */}
          <div className="flex items-center justify-between py-4 border-t border-white/5">
            <div>
              <p className="text-white/80 text-sm">按卷分割</p>
              <p className="text-white/40 text-xs mt-1">
                将小说按卷分割为多个 .{getFormatExt(downloadFormat)} 文件
              </p>
            </div>
            <Toggle enabled={splitByVolume} onChange={() => setSplitByVolume(!splitByVolume)} />
          </div>
        </GlassPanel>

        {/* 高级下载设置 */}
        <GlassPanel className="p-6 mb-6 group hover:border-amber-500/15 transition-colors">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 flex items-center justify-center group-hover:bg-amber-500/15 transition-colors">
              <SettingsIcon className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-semibold text-white text-lg">高级设置</h2>
              <p className="text-sm text-white/40">并发、重试等高级选项</p>
            </div>
          </div>

          {/* 并发数 */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-white/80 text-sm flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-400" />
                  并发下载数
                </p>
                <p className="text-white/40 text-xs mt-1">
                  同时下载的章节数量，越高速度越快（最高 128）
                </p>
              </div>
              <span className="text-amber-400 font-bold text-lg">{concurrency}</span>
            </div>
            <div className="flex gap-2">
              {concurrencyOptions.map((n) => (
                <button
                  key={n}
                  onClick={() => setConcurrency(n)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    concurrency === n
                      ? "bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-400 border border-amber-500/30"
                      : "bg-white/5 text-white/50 border border-white/10 hover:bg-white/10 hover:text-white/70"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* 重试次数 */}
          <div className="pb-2">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-white/80 text-sm flex items-center gap-2">
                  <RefreshCcw className="w-4 h-4 text-amber-400" />
                  失败重试次数
                </p>
                <p className="text-white/40 text-xs mt-1">
                  章节下载失败时自动重试的次数
                </p>
              </div>
              <span className="text-amber-400 font-bold text-lg">{maxRetries}</span>
            </div>
            <div className="flex gap-2">
              {retryOptions.map((n) => (
                <button
                  key={n}
                  onClick={() => setMaxRetries(n)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    maxRetries === n
                      ? "bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-400 border border-amber-500/30"
                      : "bg-white/5 text-white/50 border border-white/10 hover:bg-white/10 hover:text-white/70"
                  }`}
                >
                  {n === 0 ? "不重试" : `${n} 次`}
                </button>
              ))}
            </div>
          </div>
        </GlassPanel>

        {/* 下载说明 */}
        <GlassPanel className="p-6 mb-6 group hover:border-emerald-500/15 transition-colors">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center group-hover:bg-emerald-500/15 transition-colors">
              <Info className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="font-semibold text-white text-lg">下载说明</h2>
              <p className="text-sm text-white/40">了解下载相关功能</p>
            </div>
          </div>

          <div className="space-y-3">
            {[
              "支持 17 种下载格式：TXT / Word / EPUB / MOBI / AZW3 / PRC / Markdown / ODT / RTF / FB2 / HTMLZ / CBZ / CBR / CHM / UMD / JAR / EXE",
              "Kindle 格式（MOBI/AZW3/PRC）和 CBR/CHM 需要安装 Calibre 提供 ebook-convert 命令",
              "TXT 编码为 UTF-8；Word 保留段落排版；EPUB 支持目录导航和封面",
              "每个小说会在下载目录下创建独立文件夹，命名格式：书名 - 作者",
              "不分割时直接生成合并文件，按卷分割时生成多卷文件",
              "同时生成 metadata.json 元数据文件，记录小说信息、下载时间和格式",
              "支持暂停 / 继续 / 取消下载，最多 128 并发，自动重试失败章节",
              "KFX/TPZ/LIT/HTXT/HSB/SKY 等私有加密格式无法生成，仅作展示说明",
            ].map((text, i) => (
              <div key={i} className="flex items-start gap-3 text-sm">
                <span className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400/70 text-xs shrink-0 mt-0.5 border border-emerald-500/20">
                  {i + 1}
                </span>
                <p className="text-white/60 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </GlassPanel>

        {/* 关于 */}
        <GlassPanel className="p-6 mb-6 group hover:border-orange-500/15 transition-colors">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-2xl bg-orange-500/10 flex items-center justify-center group-hover:bg-orange-500/15 transition-colors">
              <BookOpen className="w-5 h-5 text-orange-400" />
            </div>
            <div>
              <h2 className="font-semibold text-white text-lg">关于</h2>
              <p className="text-sm text-white/40">MiniNovelTools 小说下载器</p>
            </div>
          </div>

          <div className="text-sm text-white/50 space-y-1.5">
            <p>版本：1.2.0</p>
            <p>支持多源搜索，128 并发下载，一键合并全本</p>
          </div>
        </GlassPanel>

        {/* 重置按钮 */}
        <div className="flex justify-center pt-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/10 text-white/40 hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/5 transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            恢复默认设置
          </button>
        </div>
      </div>
    </div>
  );
}
