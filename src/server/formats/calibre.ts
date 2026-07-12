import fs from 'fs';
import path from 'path';
import os from 'os';
import { execSync, exec } from 'child_process';
import type { NovelMeta, ChapterContent, FormatWriter } from './types';
import { epubWriter } from './text';
import { cbzWriter } from './archive';

/** 检测 Calibre ebook-convert 是否可用 */
let calibreAvailable: boolean | null = null;

export function isCalibreAvailable(): boolean {
  if (calibreAvailable !== null) return calibreAvailable;
  try {
    execSync('ebook-convert --version', { stdio: 'pipe', timeout: 5000 });
    calibreAvailable = true;
  } catch {
    calibreAvailable = false;
  }
  return calibreAvailable;
}

/** 生成临时 EPUB 文件路径 */
function getTempEpubPath(): string {
  const tmpDir = os.tmpdir();
  return path.join(tmpDir, `mnt_temp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.epub`);
}

/** 使用 Calibre ebook-convert 转换文件 */
function convertWithCalibre(inputPath: string, outputPath: string, extraArgs: string[] = []): Promise<void> {
  return new Promise((resolve, reject) => {
    const cmd = `ebook-convert "${inputPath}" "${outputPath}" ${extraArgs.join(' ')}`;
    exec(cmd, { timeout: 300000, maxBuffer: 10 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(`Calibre 转换失败: ${error.message}\n${stderr}`));
      } else {
        resolve();
      }
    });
  });
}

/** 通用 Calibre 转换流程：先生成 EPUB，再转换为目标格式 */
async function convertFromEpub(
  filePath: string,
  novel: NovelMeta,
  chapters: ChapterContent[],
  extraArgs: string[] = []
): Promise<void> {
  if (!isCalibreAvailable()) {
    throw new Error('此格式需要安装 Calibre（提供 ebook-convert 命令）。请从 https://calibre-ebook.com 下载安装后重试。');
  }

  const tempEpub = getTempEpubPath();
  try {
    // 先生成 EPUB
    await epubWriter.write(tempEpub, novel, chapters);
    // 转换为目标格式
    await convertWithCalibre(tempEpub, filePath, extraArgs);
  } finally {
    // 清理临时文件
    try { fs.unlinkSync(tempEpub); } catch {}
  }
}

// ==================== MOBI Kindle 旧版 ====================
export const mobiWriter: FormatWriter = {
  ext: 'mobi',
  description: 'MOBI Kindle 旧版通用格式，兼容性最好',
  requiresCalibre: true,
  write: async (filePath, novel, chapters) => {
    await convertFromEpub(filePath, novel, chapters, ['--output-profile=kindle']);
  },
};

// ==================== AZW3 Kindle 现代 ====================
export const azw3Writer: FormatWriter = {
  ext: 'azw3',
  description: 'AZW3 Kindle 现代格式，支持丰富排版，Kindle Fire 及以上设备',
  requiresCalibre: true,
  write: async (filePath, novel, chapters) => {
    await convertFromEpub(filePath, novel, chapters, ['--output-profile=kindle_fire']);
  },
};

// ==================== PRC Mobipocket 旧格式 ====================
export const prcWriter: FormatWriter = {
  ext: 'prc',
  description: 'PRC Mobipocket 旧格式，和 MOBI 同源，早年掌上设备',
  requiresCalibre: true,
  write: async (filePath, novel, chapters) => {
    await convertFromEpub(filePath, novel, chapters, ['--output-profile=mobile']);
  },
};

// ==================== CBR RAR 压缩漫画 ====================
export const cbrWriter: FormatWriter = {
  ext: 'cbr',
  description: 'CBR RAR 压缩漫画格式，各类阅读 APP 通用',
  requiresCalibre: true,
  write: async (filePath, novel, chapters) => {
    // Calibre 不直接支持 CBR 输出，先生成 CBZ 再尝试转换
    // 如果 Calibre 不可用或不支持 CBR，回退到 CBZ 格式但保持 .cbr 扩展名
    if (isCalibreAvailable()) {
      const tempCbz = filePath.replace(/\.cbr$/, '_temp.cbz');
      try {
        await cbzWriter.write(tempCbz, novel, chapters);
        // 尝试用 Calibre 转换 CBZ -> CBR（可能不支持，回退到重命名）
        try {
          await convertWithCalibre(tempCbz, filePath);
        } catch {
          // Calibre 不支持 CBR 输出，直接将 CBZ 重命名为 CBR
          fs.renameSync(tempCbz, filePath);
        }
      } finally {
        try { if (fs.existsSync(tempCbz)) fs.unlinkSync(tempCbz); } catch {}
      }
    } else {
      // 无 Calibre：生成 CBZ 内容但使用 .cbr 扩展名（部分阅读器仍可识别 ZIP 结构）
      await cbzWriter.write(filePath, novel, chapters);
    }
  },
};

// ==================== CHM Windows 编译帮助文档 ====================
export const chmWriter: FormatWriter = {
  ext: 'chm',
  description: 'CHM Windows 编译帮助文档，可做小说合集，电脑才能打开',
  requiresCalibre: true,
  write: async (filePath, novel, chapters) => {
    // Calibre 不支持 CHM 输出（仅支持输入）
    // 生成一个包含全部章节的 HTML 文件，附带 HHP 配置
    // 用户可使用 Microsoft HTML Help Workshop (hhc.exe) 编译为真正的 CHM
    const { escapeHtml, splitParagraphs } = await import('./types');

    const chapterHtml = chapters.map((ch) => {
      const paragraphs = splitParagraphs(ch.content)
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join('\n');
      return `<h2>${escapeHtml(ch.title)}</h2>\n${paragraphs}`;
    }).join('\n\n');

    const html = `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(novel.title)}</title>
<style>
body { font-family: SimSun, serif; line-height: 1.8; padding: 20px; }
h1 { text-align: center; }
h2 { color: #0066cc; }
p { text-indent: 2em; }
</style>
</head>
<body>
<h1>${escapeHtml(novel.title)}</h1>
<p style="text-align:center">作者: ${escapeHtml(novel.author)}</p>
${novel.intro ? `<p style="text-align:center"><em>${escapeHtml(novel.intro)}</em></p>` : ''}
${chapterHtml}
</body>
</html>`;

    // 生成 .hhp 配置文件（用户可用 hhc.exe 编译为真正的 CHM）
    const hhpDir = path.dirname(filePath);
    const baseName = path.basename(filePath, '.chm');
    const hhpPath = path.join(hhpDir, `${baseName}.hhp`);

    const hhp = `[OPTIONS]
Compatibility=1.1 or later
Compiled file=${baseName}.chm
Contents file=${baseName}.hhc
Default topic=index.html
Display compile progress=Yes
Full-text search=Yes
Language=0x804 中文(简体)
Title=${novel.title}

[FILES]
index.html

[INFOTYPES]`;

    const hhc = `<!DOCTYPE HTML PUBLIC "-//IETF//DTD HTML//EN">
<HTML>
<HEAD>
<meta name="GENERATOR" content="Microsoft&reg; HTML Help Workshop 4.1">
<!-- Sitemap 1.0 -->
</HEAD>
<BODY>
<UL>
${chapters.map((ch) => `  <LI><OBJECT type="text/sitemap">
    <param name="Name" value="${escapeHtml(ch.title)}">
    <param name="Local" value="index.html">
  </OBJECT>`).join('\n')}
</UL>
</BODY>
</HTML>`;

    // 写入 HTML 和配置文件
    fs.writeFileSync(path.join(hhpDir, 'index.html'), html, 'utf-8');
    fs.writeFileSync(hhpPath, hhp, 'utf-8');
    fs.writeFileSync(path.join(hhpDir, `${baseName}.hhc`), hhc, 'utf-8');

    // 尝试用 hhc.exe 编译（如果安装了 HTML Help Workshop）
    try {
      execSync(`hhc "${hhpPath}"`, { stdio: 'pipe', timeout: 60000 });
    } catch {
      // hhc.exe 不可用，将 HTML 打包为单文件（不是真正的 CHM）
      // 创建一个包含 HTML 的文件作为占位
      fs.writeFileSync(filePath, html, 'utf-8');
    }
  },
};
