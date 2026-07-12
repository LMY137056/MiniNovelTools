import fs from 'fs';
import path from 'path';
import iconv from 'iconv-lite';
import type { NovelMeta, ChapterContent, FormatWriter } from './types';
import { escapeHtml, splitParagraphs, writeFileSyncAsync } from './types';

/**
 * 查找并读取得意黑字体（Smiley Sans），返回 base64 编码
 * 查找顺序：web/public/fonts → 用户下载目录 → 项目根
 */
let smileySansBase64Cache: string | null = null;
function getSmileySansBase64(): string | null {
  if (smileySansBase64Cache !== null) return smileySansBase64Cache;
  const candidates = [
    path.join(__dirname, '../../../web/public/fonts/SmileySans-Oblique.ttf'),
    path.join(__dirname, '../../web/public/fonts/SmileySans-Oblique.ttf'),
    path.join(process.cwd(), 'web/public/fonts/SmileySans-Oblique.ttf'),
    'C:\\Users\\ll\\Downloads\\SmileySans-Oblique-2.ttf',
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const buf = fs.readFileSync(p);
        smileySansBase64Cache = buf.toString('base64');
        return smileySansBase64Cache;
      }
    } catch {}
  }
  return null;
}

/**
 * HTA 主题配置（IE 引擎不支持 CSS 变量，必须用硬编码颜色）
 * 3 种主题均遵守设计理念：深色 + 暖色点缀，无紫色
 */
interface HtaTheme {
  bg0: string; bg1: string;
  ink0: string; ink1: string; ink2: string; ink3: string;
  accent: string; accent2: string; accent3: string;
  glassBorderHover: string;
  bgGradient: string;
  bgLayerGradient: string;
  eyebrowColor: string; eyebrowBorder: string; eyebrowBg: string;
  tocActiveColor: string; tocActiveBg: string; tocActiveBorder: string;
  titleAfterGradient: string;
  progressGradient: string; progressShadow: string;
  heroTitleBeforeGradient: string;
  navPrimaryBg: string; navPrimaryBorder: string; navPrimaryColor: string;
}

const HTA_THEMES: Record<string, HtaTheme> = {
  ember: {
    bg0: '#07070b', bg1: '#0d0e14',
    ink0: '#f4f4f5', ink1: '#d4d4d8', ink2: '#a1a1aa', ink3: '#71717a',
    accent: '#ff7a18', accent2: '#ffb347', accent3: '#4cc9f0',
    glassBorderHover: 'rgba(255, 184, 77, 0.4)',
    bgGradient: 'linear-gradient(180deg, #07070b 0%, #0d0e14 100%)',
    bgLayerGradient: 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(255,122,24,0.12), transparent 60%), radial-gradient(ellipse 60% 40% at 100% 100%, rgba(72,149,239,0.08), transparent 60%), radial-gradient(ellipse 50% 50% at 0% 80%, rgba(76,201,240,0.06), transparent 60%), linear-gradient(180deg, #07070b 0%, #0d0e14 100%)',
    eyebrowColor: '#ffb347', eyebrowBorder: 'rgba(255,179,71,0.2)', eyebrowBg: 'rgba(255,122,24,0.05)',
    tocActiveColor: '#ffb347', tocActiveBg: 'linear-gradient(90deg, rgba(255,122,24,0.1), transparent)', tocActiveBorder: 'rgba(255,122,24,0.2)',
    titleAfterGradient: 'linear-gradient(90deg, transparent, #ff7a18, transparent)',
    progressGradient: 'linear-gradient(90deg, #ff7a18, #ffb347, #4cc9f0)', progressShadow: 'rgba(255,179,71,0.6)',
    heroTitleBeforeGradient: 'linear-gradient(90deg, #ff7a18, #ffb347, #4cc9f0, #ff7a18)',
    navPrimaryBg: 'linear-gradient(135deg, rgba(255,122,24,0.25), rgba(255,179,71,0.18))', navPrimaryBorder: 'rgba(255,122,24,0.35)', navPrimaryColor: '#ffb347',
  },
  abyss: {
    bg0: '#04060f', bg1: '#080d1a',
    ink0: '#eef2ff', ink1: '#c7d2fe', ink2: '#94a3b8', ink3: '#64748b',
    accent: '#4cc9f0', accent2: '#4895ef', accent3: '#ff7a18',
    glassBorderHover: 'rgba(72, 149, 239, 0.45)',
    bgGradient: 'linear-gradient(180deg, #04060f 0%, #080d1a 100%)',
    bgLayerGradient: 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(76,201,240,0.12), transparent 60%), radial-gradient(ellipse 60% 40% at 100% 100%, rgba(72,149,239,0.1), transparent 60%), radial-gradient(ellipse 50% 50% at 0% 80%, rgba(255,122,24,0.05), transparent 60%), linear-gradient(180deg, #04060f 0%, #080d1a 100%)',
    eyebrowColor: '#4cc9f0', eyebrowBorder: 'rgba(76,201,240,0.25)', eyebrowBg: 'rgba(76,201,240,0.05)',
    tocActiveColor: '#4cc9f0', tocActiveBg: 'linear-gradient(90deg, rgba(76,201,240,0.12), transparent)', tocActiveBorder: 'rgba(76,201,240,0.25)',
    titleAfterGradient: 'linear-gradient(90deg, transparent, #4cc9f0, transparent)',
    progressGradient: 'linear-gradient(90deg, #4cc9f0, #4895ef, #ff7a18)', progressShadow: 'rgba(76,201,240,0.6)',
    heroTitleBeforeGradient: 'linear-gradient(90deg, #4cc9f0, #4895ef, #ff7a18, #4cc9f0)',
    navPrimaryBg: 'linear-gradient(135deg, rgba(76,201,240,0.25), rgba(72,149,239,0.18))', navPrimaryBorder: 'rgba(76,201,240,0.35)', navPrimaryColor: '#4cc9f0',
  },
  amber: {
    bg0: '#0d0a06', bg1: '#14100a',
    ink0: '#fef3c7', ink1: '#fde68a', ink2: '#d6b656', ink3: '#92854a',
    accent: '#f59e0b', accent2: '#fbbf24', accent3: '#fb923c',
    glassBorderHover: 'rgba(245, 158, 11, 0.45)',
    bgGradient: 'linear-gradient(180deg, #0d0a06 0%, #14100a 100%)',
    bgLayerGradient: 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(245,158,11,0.12), transparent 60%), radial-gradient(ellipse 60% 40% at 100% 100%, rgba(251,191,36,0.08), transparent 60%), radial-gradient(ellipse 50% 50% at 0% 80%, rgba(252,146,60,0.06), transparent 60%), linear-gradient(180deg, #0d0a06 0%, #14100a 100%)',
    eyebrowColor: '#fbbf24', eyebrowBorder: 'rgba(251,191,36,0.25)', eyebrowBg: 'rgba(245,158,11,0.05)',
    tocActiveColor: '#fbbf24', tocActiveBg: 'linear-gradient(90deg, rgba(245,158,11,0.12), transparent)', tocActiveBorder: 'rgba(245,158,11,0.25)',
    titleAfterGradient: 'linear-gradient(90deg, transparent, #f59e0b, transparent)',
    progressGradient: 'linear-gradient(90deg, #f59e0b, #fbbf24, #fb923c)', progressShadow: 'rgba(251,191,36,0.6)',
    heroTitleBeforeGradient: 'linear-gradient(90deg, #f59e0b, #fbbf24, #fb923c, #f59e0b)',
    navPrimaryBg: 'linear-gradient(135deg, rgba(245,158,11,0.25), rgba(251,191,36,0.18))', navPrimaryBorder: 'rgba(245,158,11,0.35)', navPrimaryColor: '#fbbf24',
  },
};

/**
 * 生成所有 3 个主题的 CSS（IE 兼容，无 CSS 变量，body.class 前缀）
 * 切换主题只需 document.body.className = 'abyss'
 */
function buildAllHtaThemeCss(): string {
  const blocks: string[] = [];
  for (const themeName of Object.keys(HTA_THEMES)) {
    const t = HTA_THEMES[themeName];
    const prefix = `body.${themeName}`;
    blocks.push(`/* ${themeName} */
${prefix} { background: ${t.bg0}; color: ${t.ink0}; }
${prefix} .bg-layer { background: ${t.bgLayerGradient}; }
${prefix} .hero-eyebrow { color: ${t.eyebrowColor}; border-color: ${t.eyebrowBorder}; background: ${t.eyebrowBg}; }
${prefix} .hero-title { color: ${t.ink0}; }
${prefix} .hero-title::before { background: ${t.heroTitleBeforeGradient}; background-size: 300% 100%; }
${prefix} .hero-meta { color: ${t.ink3}; }
${prefix} .hero-meta .dot { background: ${t.accent}; }
${prefix} .hero-intro { color: ${t.ink2}; }
${prefix} .glass-card { background: rgba(255,255,255,0.04); border-color: rgba(255,255,255,0.1); }
${prefix} .glass-card:hover { border-color: ${t.glassBorderHover}; }
${prefix} .toc-label { color: ${t.ink2}; }
${prefix} .toc-label strong { color: ${t.ink0}; }
${prefix} .toc-toggle { color: ${t.ink2}; }
${prefix} .toc-panel.open .toc-toggle { color: ${t.accent2}; }
${prefix} .toc-item { color: ${t.ink2}; }
${prefix} .toc-item:hover { color: ${t.ink0}; }
${prefix} .toc-item.active { color: ${t.tocActiveColor}; background: ${t.tocActiveBg}; border-color: ${t.tocActiveBorder}; }
${prefix} .toc-item.active .toc-num { color: ${t.accent}; }
${prefix} .toc-num { color: ${t.ink3}; }
${prefix} .chapter-num { color: ${t.ink3}; }
${prefix} .chapter-title { color: ${t.ink0}; }
${prefix} .chapter-title::after { background: ${t.titleAfterGradient}; }
${prefix} .chapter-content p { color: ${t.ink1}; }
${prefix} .chapter-content p:first-letter { color: ${t.accent2}; }
${prefix} .topbar-btn { color: ${t.ink1}; }
${prefix} .topbar-btn:hover { color: ${t.ink0}; }
${prefix} .topbar-btn.primary { background: ${t.navPrimaryBg}; border-color: ${t.navPrimaryBorder}; color: ${t.navPrimaryColor}; }
${prefix} .topbar-title { color: ${t.ink2}; }
${prefix} .nav-btn { color: ${t.ink1}; border-color: rgba(255,255,255,0.1); }
${prefix} .nav-btn:hover:not(:disabled) { color: ${t.ink0}; border-color: ${t.glassBorderHover}; }
${prefix} .nav-btn.primary { background: ${t.navPrimaryBg}; border-color: ${t.navPrimaryBorder}; color: ${t.navPrimaryColor}; }
${prefix} .nav-info { color: ${t.ink2}; }
${prefix} .nav-info strong { color: ${t.ink0}; }
${prefix} .font-btn { color: ${t.ink1}; }
${prefix} .font-btn:hover { color: ${t.accent2}; }
${prefix} .font-label { color: ${t.ink3}; }
${prefix} .sparkle { background: ${t.accent2}; box-shadow: 0 0 8px 1px ${t.progressShadow}; }
${prefix} .progress-bar { background: ${t.progressGradient}; box-shadow: 0 0 10px ${t.progressShadow}; }
${prefix} .meteor { box-shadow: 0 0 6px 2px ${t.progressShadow}; }
${prefix} .meteor::before { background: linear-gradient(90deg, ${t.accent2}, transparent); }`);
  }
  return blocks.join('\n');
}

/** 生成 <style id="theme-styles"> 标签（包含全部 3 主题） */
function getHtaThemeStyleTag(): string {
  return `<style id="theme-styles">\n${buildAllHtaThemeCss()}\n</style>`;
}

// ==================== UMD 国产按键机小说格式 ====================
/**
 * UMD 格式（通用移动文档）
 * 国产按键机经典小说格式，当年 MP4、塞班手机主流
 * 采用 TLV（Type-Length-Value）二进制结构，内容 GBK 编码
 */
export const umdWriter: FormatWriter = {
  ext: 'umd',
  description: 'UMD 国产按键机经典小说格式，塞班手机/MP4 主流',
  write: async (filePath, novel, chapters) => {
    const buffers: Buffer[] = [];

    // UMD 文件头：0x82 表示文本类型
    buffers.push(Buffer.from([0x82]));

    // 固定头部段 (type 0x09)
    const headerData = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00]);
    const headerLen = Buffer.alloc(2);
    headerLen.writeUInt16LE(headerData.length + 5, 0);
    buffers.push(Buffer.from([0x09]), headerLen, headerData);

    // 标题段 (type 0x02)
    const titleGbk = iconv.encode(novel.title, 'gbk');
    const titleLen = Buffer.alloc(2);
    titleLen.writeUInt16LE(titleGbk.length + 5, 0);
    buffers.push(Buffer.from([0x02]), titleLen, titleGbk);

    // 作者段 (type 0x03)
    const authorGbk = iconv.encode(novel.author, 'gbk');
    const authorLen = Buffer.alloc(2);
    authorLen.writeUInt16LE(authorGbk.length + 5, 0);
    buffers.push(Buffer.from([0x03]), authorLen, authorGbk);

    // 日期段 (type 0x04)
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const dayCode = Buffer.from([0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
    dayCode.writeUInt16LE(year, 1);
    dayCode[3] = month;
    dayCode[4] = day;
    buffers.push(dayCode);

    // 章节数段 (type 0x05)
    const chapterCountBuf = Buffer.alloc(7);
    chapterCountBuf[0] = 0x05;
    chapterCountBuf.writeUInt16LE(chapters.length, 1);
    // 章节偏移量表
    let offset = 0;
    const offsetBufs: Buffer[] = [];
    for (const ch of chapters) {
      const contentGbk = iconv.encode(ch.content, 'gbk');
      const offsetEntry = Buffer.alloc(4);
      offsetEntry.writeUInt32LE(offset, 0);
      offsetBufs.push(offsetEntry);
      offset += contentGbk.length;
    }

    // 章节标题段
    for (let i = 0; i < chapters.length; i++) {
      const titleGbk = iconv.encode(chapters[i].title, 'gbk');
      const titleEntry = Buffer.alloc(4);
      titleEntry.writeUInt16LE(titleGbk.length, 0);
      titleEntry.writeUInt16LE(i + 1, 2);
      buffers.push(titleEntry, titleGbk);
    }

    // 内容段 (type 0x06)
    let totalContentLength = 0;
    const contentBuffers: Buffer[] = [];
    for (const ch of chapters) {
      const contentGbk = iconv.encode(ch.content, 'gbk');
      contentBuffers.push(contentGbk);
      totalContentLength += contentGbk.length;
    }

    const contentLenBuf = Buffer.alloc(7);
    contentLenBuf[0] = 0x06;
    contentLenBuf.writeUInt32LE(totalContentLength, 1);
    buffers.push(contentLenBuf);

    // 写入实际内容
    for (const cb of contentBuffers) {
      buffers.push(cb);
    }

    // 随机校验段 (type 0x0F)
    const randomCheck = Buffer.from([0x0f, 0xe9, 0x8a, 0xb1, 0x00, 0x00, 0x00]);
    buffers.push(randomCheck);

    // 文件结束标记 (type 0x01)
    buffers.push(Buffer.from([0x01, 0x00, 0x00, 0x00, 0x00]));

    const result = Buffer.concat(buffers);
    await writeFileSyncAsync(filePath, result);
  },
};

// ==================== EXE 自包含阅读器（HTA 格式 · Aceternity UI 风格） ====================
/**
 * 生成 HTA (HTML Application) 自包含阅读器
 * 设计理念：反主流 · 玻璃拟态 · 深色暖调 · Aceternity UI 微交互
 *  - 深黑底 + 五彩斑斓的蓝/橙暖色点缀（避免紫色）
 *  - 玻璃拟态按钮（半透明 + 模糊背景）
 *  - 文字悬浮描边渐变效果（Text Hover Effect）
 *  - 流星划过背景（Meteor Effect）
 *  - 闪烁粒子（Sparkles）
 *  - 集成得意黑字体（Smiley Sans）
 */
export const exeWriter: FormatWriter = {
  ext: 'hta',
  description: 'EXE 自包含阅读器（HTA 格式），Aceternity UI 风格玻璃拟态界面，双击直接阅读，Windows 专用',
  write: async (filePath, novel, chapters) => {
    const chaptersJson = JSON.stringify(
      chapters.map((ch) => ({
        title: ch.title,
        paragraphs: splitParagraphs(ch.content),
      }))
    );

    // 嵌入得意黑字体（base64）
    const fontBase64 = getSmileySansBase64();
    const fontFace = fontBase64
      ? `@font-face { font-family: "Smiley Sans"; src: url(data:font/ttf;base64,${fontBase64}) format("truetype"); font-weight: 400; font-style: normal; font-display: block; }`
      : '';

    const hta = `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<title>${escapeHtml(novel.title)} - 阅读器</title>
<HTA:APPLICATION
  ID="novelReader"
  APPLICATIONNAME="${escapeHtml(novel.title)}"
  BORDER="thick"
  BORDERSTYLE="complex"
  CAPTION="yes"
  ICON=""
  MAXIMIZEBUTTON="yes"
  MINIMIZEBUTTON="yes"
  SCROLL="yes"
  SHOWINTASKBAR="yes"
  SINGLEINSTANCE="yes"
  WINDOWSTATE="maximize"
  INNERBORDER="no"
  SCROLLFLAT="yes"
  SELECTION="yes"
  CONTEXTMENU="yes"
/>
<style>
${fontFace}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { height: 100%; }
body {
  font-family: "Smiley Sans", "Microsoft YaHei", "PingFang SC", sans-serif;
  overflow-x: hidden;
  position: relative;
  -webkit-font-smoothing: antialiased;
}

/* ==================== 背景层：深空 + 流星 + 闪烁 ==================== */
.bg-layer {
  position: fixed; top: 0; left: 0; right: 0; bottom: 0;
  z-index: 0; pointer-events: none; overflow: hidden;
}
.bg-grid {
  position: absolute; top: 0; left: 0; right: 0; bottom: 0;
  background-image:
    linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px);
  background-size: 60px 60px;
}
.meteor {
  position: absolute; top: -10px; left: 50%;
  width: 2px; height: 2px; border-radius: 50%;
  background: #fff;
  animation: meteor-fall 6s linear infinite;
}
.meteor::before {
  content: ''; position: absolute; top: 50%; transform: translateY(-50%);
  width: 120px; height: 1px;
}
@keyframes meteor-fall {
  0% { transform: rotate(215deg) translateX(0); opacity: 1; }
  70% { opacity: 1; }
  100% { transform: rotate(215deg) translateX(-800px); opacity: 0; }
}
.sparkle {
  position: absolute; width: 3px; height: 3px; border-radius: 50%;
  opacity: 0;
  animation: sparkle-twinkle 4s ease-in-out infinite;
}
@keyframes sparkle-twinkle {
  0%, 100% { opacity: 0; transform: scale(0.5); }
  50% { opacity: 0.9; transform: scale(1.2); }
}

/* ==================== 顶部导航栏（玻璃拟态） ==================== */
.topbar {
  position: fixed; top: 16px; left: 50%; transform: translateX(-50%);
  z-index: 100; display: flex; align-items: center; gap: 6px;
  padding: 8px 10px;
  background: rgba(13, 14, 20, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 999px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}
.topbar-btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 7px 14px; font-size: 13px; font-weight: 500;
  cursor: pointer; user-select: none;
  border: 1px solid transparent; border-radius: 999px;
  background: transparent; transition: all 0.3s ease;
}
.topbar-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.1);
}
.topbar-btn:active { transform: scale(0.96); }
.topbar-divider { width: 1px; height: 20px; background: rgba(255, 255, 255, 0.1); margin: 0 4px; }
.topbar-title {
  font-family: "Smiley Sans", sans-serif;
  font-size: 14px;
  max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  padding: 0 10px;
}

/* ==================== 主容器 ==================== */
.shell {
  position: relative; z-index: 10;
  max-width: 820px; margin: 0 auto;
  padding: 80px 28px 120px;
}

/* ==================== Hero 标题区 ==================== */
.hero { text-align: center; padding: 40px 0 50px; }
.hero-eyebrow {
  display: inline-block; font-size: 11px; letter-spacing: 3px;
  text-transform: uppercase;
  padding: 4px 14px; margin-bottom: 20px;
  border: 1px solid rgba(255, 179, 71, 0.2); border-radius: 999px;
}
.hero-title {
  font-family: "Smiley Sans", sans-serif;
  font-size: 42px; font-weight: 400;
  line-height: 1.2; letter-spacing: -0.02em;
  margin-bottom: 16px;
  position: relative; display: inline-block;
}
.hero-title::before {
  content: attr(data-text); position: absolute; top: 0; left: 0; right: 0; bottom: 0;
  background-size: 300% 100%;
  -webkit-background-clip: text; background-clip: text;
  color: transparent; opacity: 0;
  transition: opacity 0.6s ease;
  pointer-events: none;
}
.hero-title:hover::before { opacity: 1; animation: text-gradient-shift 4s linear infinite; }
@keyframes text-gradient-shift {
  0% { background-position: 0% 50%; }
  100% { background-position: 300% 50%; }
}
.hero-meta {
  display: flex; justify-content: center; gap: 20px; flex-wrap: wrap;
  font-size: 13px;
}
.hero-meta span { display: inline-flex; align-items: center; gap: 6px; }
.hero-meta .dot { width: 4px; height: 4px; border-radius: 50%; }
.hero-intro {
  margin-top: 24px; padding: 16px 22px;
  font-size: 14px; line-height: 1.8;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px; text-align: left;
}

/* ==================== 玻璃卡片通用 ==================== */
.glass-card {
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  transition: border-color 0.3s ease;
}

/* ==================== 目录面板 ==================== */
.toc-panel { margin-bottom: 28px; overflow: hidden; }
.toc-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 16px 22px; cursor: pointer; user-select: none;
}
.toc-label {
  font-size: 13px; letter-spacing: 1px;
  text-transform: uppercase;
}
.toc-label strong {
  font-family: "Smiley Sans", sans-serif;
  margin-right: 8px; font-weight: 400;
}
.toc-toggle {
  width: 28px; height: 28px; display: flex; align-items: center; justify-content: center;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.1);
  transition: transform 0.4s ease;
}
.toc-panel.open .toc-toggle { transform: rotate(180deg); }
.toc-list {
  max-height: 0; overflow: hidden;
  transition: max-height 0.5s ease;
}
.toc-panel.open .toc-list { max-height: 360px; overflow-y: auto; }
.toc-list::-webkit-scrollbar { width: 6px; }
.toc-list::-webkit-scrollbar-track { background: transparent; }
.toc-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 3px; }
.toc-list-inner { padding: 4px 12px 16px; }
.toc-item {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 12px; margin: 2px 0;
  font-size: 13px;
  border-radius: 10px; cursor: pointer;
  transition: all 0.25s ease;
  border: 1px solid transparent;
}
.toc-item:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.1); transform: translateX(4px);
}
.toc-num {
  font-family: "Smiley Sans", sans-serif;
  font-size: 11px; min-width: 36px;
}

/* ==================== 章节内容 ==================== */
.reader-card { padding: 48px 44px 56px; min-height: 600px; }
.chapter-num {
  text-align: center; font-size: 11px; letter-spacing: 4px;
  text-transform: uppercase; margin-bottom: 12px;
}
.chapter-title {
  font-family: "Smiley Sans", sans-serif;
  text-align: center; font-size: 26px; font-weight: 400;
  margin-bottom: 36px;
  position: relative; padding-bottom: 20px;
}
.chapter-title::after {
  content: ''; position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);
  width: 60px; height: 2px; border-radius: 1px;
}
.chapter-content p {
  font-size: 17px; line-height: 1.95;
  text-indent: 2em;
  margin: 0 0 0.9em; letter-spacing: 0.02em;
}

/* ==================== 底部导航 ==================== */
.bottom-nav {
  position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
  z-index: 100; display: flex; align-items: center; gap: 8px;
  padding: 8px;
  background: rgba(13, 14, 20, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 999px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
}
.nav-btn {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 10px 22px; font-size: 13px; font-weight: 500;
  font-family: "Smiley Sans", sans-serif;
  cursor: pointer; user-select: none;
  border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 999px;
  background: rgba(255, 255, 255, 0.04);
  transition: all 0.3s ease;
}
.nav-btn:hover:not(:disabled) {
  border-color: rgba(255, 184, 77, 0.4);
  background: rgba(255, 255, 255, 0.08);
  box-shadow: 0 0 20px rgba(255, 122, 24, 0.15);
  transform: translateY(-1px);
}
.nav-btn:active:not(:disabled) { transform: translateY(0) scale(0.97); }
.nav-btn:disabled { opacity: 0.3; cursor: not-allowed; }
.nav-info {
  font-family: "Smiley Sans", sans-serif;
  font-size: 13px; padding: 0 14px;
}
.nav-info strong { font-weight: 400; }

/* ==================== 浮动字体控制 ==================== */
.font-ctrl {
  position: fixed; top: 16px; right: 16px; z-index: 100;
  display: flex; align-items: center; gap: 6px;
  padding: 6px 10px;
  background: rgba(13, 14, 20, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 999px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
}
.font-btn {
  width: 30px; height: 30px; display: flex; align-items: center; justify-content: center;
  font-family: "Smiley Sans", sans-serif;
  font-size: 13px; cursor: pointer;
  border: 1px solid transparent; border-radius: 999px;
  background: transparent; transition: all 0.25s ease;
}
.font-btn:hover { background: rgba(255, 255, 255, 0.08); border-color: rgba(255, 255, 255, 0.1); }
.font-btn:active { transform: scale(0.92); }
.font-label { font-size: 10px; padding: 0 4px; letter-spacing: 1px; }
.font-value {
  font-family: "Smiley Sans", sans-serif;
  font-size: 12px; min-width: 22px; text-align: center;
  font-variant-numeric: tabular-nums;
}
/* range 滑块（跨浏览器 + IE 回退） */
.font-slider {
  -webkit-appearance: none; appearance: none;
  width: 100px; height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px; outline: none; cursor: pointer;
  border: 1px solid rgba(255, 255, 255, 0.08);
}
/* WebKit 滑块拇指 */
.font-slider::-webkit-slider-thumb {
  -webkit-appearance: none; appearance: none;
  width: 14px; height: 14px; border-radius: 50%;
  background: linear-gradient(135deg, #ff7a18, #ffb347);
  border: 2px solid #0d0e14;
  box-shadow: 0 0 8px rgba(255, 122, 24, 0.5);
  cursor: pointer; transition: transform 0.15s ease;
}
.font-slider::-webkit-slider-thumb:hover { transform: scale(1.25); }
.font-slider::-webkit-slider-thumb:active { transform: scale(1.1); }
/* Firefox 滑块拇指 */
.font-slider::-moz-range-thumb {
  width: 14px; height: 14px; border-radius: 50%;
  background: linear-gradient(135deg, #ff7a18, #ffb347);
  border: 2px solid #0d0e14;
  box-shadow: 0 0 8px rgba(255, 122, 24, 0.5);
  cursor: pointer;
}
/* IE 滑块拇指（IE 用 ::-ms-thumb） */
.font-slider::-ms-thumb {
  width: 14px; height: 14px; border-radius: 50%;
  background: #ff7a18;
  border: 2px solid #0d0e14;
  cursor: pointer;
}
.font-slider::-ms-track {
  width: 100px; height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border: none; border-radius: 2px;
}
.font-slider::-ms-fill-lower { background: rgba(255, 122, 24, 0.3); border-radius: 2px; }
.font-slider::-ms-fill-upper { background: rgba(255, 255, 255, 0.1); border-radius: 2px; }

/* ==================== 进度条 ==================== */
.progress-track {
  position: fixed; top: 0; left: 0; right: 0; z-index: 200; height: 2px;
  background: rgba(255, 255, 255, 0.03);
}
.progress-bar {
  height: 100%; width: 0%;
  transition: width 0.4s ease;
}

/* ==================== 滚动条 ==================== */
::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.08); border-radius: 4px; }

/* ==================== 响应式 ==================== */
@media (max-width: 640px) {
  .shell { padding: 70px 16px 100px; }
  .reader-card { padding: 32px 22px 40px; }
  .hero-title { font-size: 28px; }
  .topbar { top: 8px; }
  .font-ctrl { top: 8px; right: 8px; }
  .bottom-nav { bottom: 12px; }
  .nav-btn { padding: 8px 16px; font-size: 12px; }
  .topbar-title { display: none; }
}
</style>
${getHtaThemeStyleTag()}
</head>
<body>

<!-- 背景层 -->
<div class="bg-layer">
  <div class="bg-grid"></div>
  <div id="meteors"></div>
  <div id="sparkles"></div>
</div>

<!-- 顶部进度条 -->
<div class="progress-track"><div class="progress-bar" id="progress-bar"></div></div>

<!-- 顶部导航 -->
<div class="topbar">
  <span class="topbar-btn" onclick="scrollToTop()" title="回到顶部">TOP</span>
  <span class="topbar-btn primary" onclick="toggleToc()">目录</span>
  <span class="topbar-btn" onclick="cycleTheme()" title="切换主题">主题</span>
  <span class="topbar-divider"></span>
  <span class="topbar-title">${escapeHtml(novel.title)}</span>
</div>

<!-- 字体控制（滑块无级调节） -->
<div class="font-ctrl" id="font-ctrl">
  <span class="font-label">字号</span>
  <button class="font-btn" onclick="changeFontSize(-1)">A-</button>
  <input type="range" id="font-slider" class="font-slider" min="13" max="30" step="1" value="17" oninput="onSliderChange(this.value)" onchange="onSliderChange(this.value)" />
  <span class="font-value" id="font-value">17</span>
  <button class="font-btn" onclick="changeFontSize(1)">A+</button>
</div>

<!-- 主体 -->
<div class="shell">

  <!-- Hero -->
  <section class="hero">
    <span class="hero-eyebrow">MINI NOVEL READER</span>
    <h1 class="hero-title" data-text="${escapeHtml(novel.title)}">${escapeHtml(novel.title)}</h1>
    <div class="hero-meta">
      <span><span class="dot"></span>作者 ${escapeHtml(novel.author)}</span>
      <span><span class="dot"></span>共 ${chapters.length} 章</span>
      <span><span class="dot"></span>MiniNovelTools</span>
    </div>
    ${novel.intro ? `<div class="hero-intro">${escapeHtml(novel.intro)}</div>` : ''}
  </section>

  <!-- 目录 -->
  <section class="glass-card toc-panel" id="toc-panel">
    <div class="toc-header" onclick="toggleToc()">
      <div class="toc-label"><strong>目录</strong>CHAPTERS</div>
      <div class="toc-toggle">▾</div>
    </div>
    <div class="toc-list">
      <div class="toc-list-inner" id="toc-list"></div>
    </div>
  </section>

  <!-- 章节正文 -->
  <section class="glass-card reader-card">
    <div class="chapter-num" id="chapter-num">CHAPTER 01</div>
    <h2 class="chapter-title" id="chapter-title"></h2>
    <div class="chapter-content" id="content"></div>
  </section>

</div>

<!-- 底部导航 -->
<div class="bottom-nav">
  <button class="nav-btn" id="prev-btn" onclick="prevChapter()">← 上一章</button>
  <span class="nav-info"><strong id="cur-num">1</strong> / ${chapters.length}</span>
  <button class="nav-btn primary" id="next-btn" onclick="nextChapter()">下一章 →</button>
</div>

<script>
var chapters = ${chaptersJson};
var total = chapters.length;
var currentChapter = 0;
var fontSize = 17;

// IE 引擎不支持 padStart，手动实现
function pad(n, len) {
  var s = String(n);
  while (s.length < len) s = '0' + s;
  return s;
}

// 3 主题切换（body.className 方式，IE 完美兼容）
var themes = ['ember', 'abyss', 'amber'];
var themeIdx = 0;
function applyTheme(name) {
  document.body.className = name;
}
function cycleTheme() {
  themeIdx = (themeIdx + 1) % themes.length;
  applyTheme(themes[themeIdx]);
  try { localStorage.setItem('mnt-theme', themes[themeIdx]); } catch (e) {}
}
function loadTheme() {
  try {
    var saved = localStorage.getItem('mnt-theme');
    if (saved && themes.indexOf(saved) >= 0) {
      themeIdx = themes.indexOf(saved);
    }
  } catch (e) {}
  applyTheme(themes[themeIdx]);
}

// 生成流星
function genMeteors() {
  var c = document.getElementById('meteors');
  for (var i = 0; i < 6; i++) {
    var m = document.createElement('div');
    m.className = 'meteor';
    m.style.left = (Math.random() * 100) + '%';
    m.style.animationDelay = (Math.random() * 6) + 's';
    m.style.animationDuration = (4 + Math.random() * 4) + 's';
    c.appendChild(m);
  }
}

// 生成闪烁粒子
function genSparkles() {
  var c = document.getElementById('sparkles');
  for (var i = 0; i < 30; i++) {
    var s = document.createElement('div');
    s.className = 'sparkle';
    s.style.left = (Math.random() * 100) + '%';
    s.style.top = (Math.random() * 100) + '%';
    s.style.animationDelay = (Math.random() * 4) + 's';
    s.style.animationDuration = (3 + Math.random() * 4) + 's';
    if (Math.random() > 0.6) s.style.background = '#4cc9f0';
    c.appendChild(s);
  }
}

// 渲染目录
function renderToc() {
  var list = document.getElementById('toc-list');
  var html = '';
  for (var i = 0; i < total; i++) {
    html += '<div class="toc-item" onclick="goToChapter(' + i + ')">' +
      '<span class="toc-num">' + pad(i + 1, 3) + '</span>' +
      '<span>' + escapeHtmlToc(chapters[i].title) + '</span>' +
      '</div>';
  }
  list.innerHTML = html;
}

function escapeHtmlToc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// 渲染章节
function renderChapter() {
  var ch = chapters[currentChapter];
  var num = pad(currentChapter + 1, 2);
  document.getElementById('chapter-num').textContent = 'CHAPTER ' + num;
  document.getElementById('chapter-title').textContent = ch.title;
  var html = '';
  for (var i = 0; i < ch.paragraphs.length; i++) {
    html += '<p>' + escapeHtmlToc(ch.paragraphs[i]) + '</p>';
  }
  document.getElementById('content').innerHTML = html;
  applyFontSize();
  document.getElementById('cur-num').textContent = currentChapter + 1;
  document.getElementById('prev-btn').disabled = currentChapter === 0;
  document.getElementById('next-btn').disabled = currentChapter === total - 1;

  // 更新进度条
  var pct = Math.round(((currentChapter + 1) / total) * 100);
  document.getElementById('progress-bar').style.width = pct + '%';

  // 更新目录激活项
  var items = document.getElementsByClassName('toc-item');
  for (var i = 0; i < items.length; i++) {
    if (i === currentChapter) items[i].classList.add('active');
    else items[i].classList.remove('active');
  }

  setScrollY(0);
}

function prevChapter() { if (currentChapter > 0) { currentChapter--; renderChapter(); } }
function nextChapter() { if (currentChapter < total - 1) { currentChapter++; renderChapter(); } }
function goToChapter(idx) { currentChapter = idx; renderChapter(); closeToc(); }

function toggleToc() {
  var p = document.getElementById('toc-panel');
  p.classList.toggle('open');
  if (p.classList.contains('open')) {
    var items = document.getElementsByClassName('toc-item');
    if (items.length > 0) items[currentChapter].scrollIntoView({ block: 'nearest' });
  }
}
function closeToc() { document.getElementById('toc-panel').classList.remove('open'); }

function changeFontSize(delta) {
  fontSize = Math.max(13, Math.min(30, fontSize + delta));
  syncSlider();
  applyFontSize();
}
function onSliderChange(val) {
  fontSize = Math.max(13, Math.min(30, parseInt(val, 10) || 17));
  syncSlider();
  applyFontSize();
}
function syncSlider() {
  var s = document.getElementById('font-slider');
  var v = document.getElementById('font-value');
  if (s) s.value = fontSize;
  if (v) v.textContent = fontSize;
}
function applyFontSize() {
  var paras = document.getElementsByTagName('p');
  for (var i = 0; i < paras.length; i++) {
    paras[i].style.fontSize = fontSize + 'px';
  }
}

function scrollToTop() {
  wheelTarget = 0;
  animateWheel();
}

// ==================== 鼠标滚轮无级平滑滚动（IE 兼容） ====================
function currentY() {
  return window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
}
function maxY() {
  var sh = document.documentElement.scrollHeight || document.body.scrollHeight || 0;
  var ih = window.innerHeight || document.documentElement.clientHeight || 0;
  return Math.max(0, sh - ih);
}
function setScrollY(y) {
  if (document.documentElement) document.documentElement.scrollTop = y;
  if (document.body) document.body.scrollTop = y;
}

// 鼠标滚轮平滑滚动：小步快追，避免一次飞太远卡死
var wheelTarget = 0;
var wheelTimer = null;

function onWheel(e) {
  e = e || window.event;
  var delta = 0;
  if (e.wheelDelta) { delta = e.wheelDelta > 0 ? -1 : 1; }   // IE/WebKit
  else if (e.detail) { delta = e.detail > 0 ? 1 : -1; }      // Firefox
  if (!delta) return;

  // 单次滚动 60px，可累积但有上限
  var base = wheelTimer ? wheelTarget : currentY();
  wheelTarget = Math.max(0, Math.min(maxY(), base + delta * 60));
  animateWheel();

  if (e.preventDefault) e.preventDefault();
  e.returnValue = false;
}

function animateWheel() {
  if (wheelTimer) clearTimeout(wheelTimer);
  var step = function() {
    var cur = currentY();
    var diff = wheelTarget - cur;
    if (Math.abs(diff) < 1) {
      setScrollY(wheelTarget);
      wheelTimer = null;
      return;
    }
    setScrollY(cur + diff * 0.25);  // 每帧追近 25%
    wheelTimer = setTimeout(step, 16);
  };
  step();
}

// 单一事件源
if (window.addEventListener) {
  window.addEventListener('DOMMouseScroll', onWheel, false);
}
document.onmousewheel = onWheel;

// 键盘快捷键
document.onkeydown = function(e) {
  if (e.keyCode === 37) prevChapter();       // 左
  else if (e.keyCode === 39) nextChapter();   // 右
  else if (e.keyCode === 27) closeToc();      // Esc
};

// 初始化
loadTheme();
genMeteors();
genSparkles();
renderToc();
renderChapter();
applyFontSize();
</script>
</body>
</html>`;

    await writeFileSyncAsync(filePath, hta, 'utf-8');
  },
};
