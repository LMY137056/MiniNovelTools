import fs from 'fs';
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
} from 'docx';
import EPub, { type Chapter as EpubChapter } from 'epub-gen-memory';
import type { NovelMeta, ChapterContent, FormatWriter } from './types';
import { escapeHtml, escapeXml, splitParagraphs, writeFileSyncAsync } from './types';

// ==================== TXT 纯文本 ====================
export const txtWriter: FormatWriter = {
  ext: 'txt',
  description: 'TXT 纯文本格式，体积小，兼容性高',
  streaming: true,
  write: async (filePath, novel, chapters) => {
    const stream = fs.createWriteStream(filePath, 'utf-8');
    stream.write(`${novel.title}\n作者: ${novel.author}\n\n`);
    if (novel.intro) stream.write(`简介: ${novel.intro}\n\n`);
    for (const ch of chapters) {
      stream.write(`${ch.title}\n\n${ch.content}\n\n`);
    }
    await new Promise<void>((resolve, reject) => {
      stream.end((err?: Error) => (err ? reject(err) : resolve()));
    });
  },
};

// ==================== Word 文档 ====================
export const wordWriter: FormatWriter = {
  ext: 'docx',
  description: 'Word 文档格式，保留段落排版，适合阅读和编辑',
  write: async (filePath, novel, chapters) => {
    const children: Paragraph[] = [];

    // 标题页
    children.push(new Paragraph({
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: novel.title, bold: true })],
    }));
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: `作者: ${novel.author}`, size: 24 })],
      spacing: { after: 400 },
    }));

    // 章节内容
    for (const ch of chapters) {
      children.push(new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: ch.title, bold: true })],
        spacing: { before: 300, after: 200 },
      }));
      const paragraphs = splitParagraphs(ch.content);
      for (const p of paragraphs) {
        children.push(new Paragraph({
          children: [new TextRun({ text: p, size: 24 })],
          spacing: { line: 360 },
          alignment: AlignmentType.JUSTIFIED,
        }));
      }
    }

    const doc = new Document({ sections: [{ children }] });
    const buffer = await Packer.toBuffer(doc);
    fs.writeFileSync(filePath, buffer);
  },
};

// ==================== EPUB 电子书 ====================
export const epubWriter: FormatWriter = {
  ext: 'epub',
  description: 'EPUB 电子书格式，支持目录导航，适合手机和阅读器',
  write: async (filePath, novel, chapters) => {
    const epubChapters = chapters.map((ch) => {
      const paragraphs = splitParagraphs(ch.content)
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join('');
      return {
        title: ch.title,
        content: paragraphs || '<p></p>',
      };
    });

    const options: any = {
      title: novel.title,
      author: novel.author,
      lang: 'zh',
      version: 3,
      tocTitle: '目录',
      prependChapterTitles: true,
      numberChaptersInTOC: false,
    };
    if (novel.intro) options.description = novel.intro;
    if (novel.cover) options.cover = novel.cover;

    const buffer = await EPub(options, epubChapters as unknown as EpubChapter[]);
    fs.writeFileSync(filePath, buffer as unknown as Buffer);
  },
};

// ==================== Markdown ====================
export const markdownWriter: FormatWriter = {
  ext: 'md',
  description: 'Markdown 轻量标记格式，适合网文作者存稿，可一键转 txt/epub',
  write: async (filePath, novel, chapters) => {
    let md = `# ${novel.title}\n\n`;
    md += `> **作者**: ${novel.author}\n\n`;
    if (novel.intro) {
      md += `> **简介**: ${novel.intro.replace(/\n/g, '\n> ')}\n\n`;
    }
    if (novel.category) {
      md += `> **分类**: ${novel.category}\n\n`;
    }
    md += `---\n\n`;
    for (const ch of chapters) {
      md += `## ${ch.title}\n\n`;
      md += `${ch.content}\n\n---\n\n`;
    }
    await writeFileSyncAsync(filePath, md, 'utf-8');
  },
};

// ==================== FictionBook2 (FB2) ====================
export const fb2Writer: FormatWriter = {
  ext: 'fb2',
  description: 'FictionBook2 XML 格式，俄语区主流，自带元数据，Calibre 可打开',
  write: async (filePath, novel, chapters) => {
    const sections = chapters.map((ch) => {
      const paragraphs = splitParagraphs(ch.content)
        .map((p) => `      <p>${escapeXml(p)}</p>`)
        .join('\n');
      return `    <section>\n      <title><p>${escapeXml(ch.title)}</p></title>\n${paragraphs}\n    </section>`;
    }).join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0" xmlns:l="http://www.w3.org/1999/xlink">
  <description>
    <title-info>
      <genre>prose</genre>
      <author>
        <first-name>${escapeXml(novel.author)}</first-name>
        <last-name></last-name>
      </author>
      <book-title>${escapeXml(novel.title)}</book-title>
      ${novel.intro ? `<annotation><p>${escapeXml(novel.intro)}</p></annotation>` : ''}
      <lang>zh</lang>
    </title-info>
    <document-info>
      <program-used>MiniNovelTools</program-used>
      <date>${new Date().toISOString().slice(0, 10)}</date>
    </document-info>
  </description>
  <body>
${sections}
  </body>
</FictionBook>`;
    await writeFileSyncAsync(filePath, xml, 'utf-8');
  },
};

// ==================== RTF 富文本 ====================
export const rtfWriter: FormatWriter = {
  ext: 'rtf',
  description: 'RTF 富文本格式，WPS/记事本均可打开，保留加粗斜体',
  write: async (filePath, novel, chapters) => {
    // RTF 中文字符需用 Unicode 转义：\uN? (N 为字符代码)
    const rtfEscape = (text: string): string => {
      let result = '';
      for (const char of text) {
        const code = char.charCodeAt(0);
        if (code > 127) {
          // 非 ASCII 字符用 Unicode 转义
          result += `\\u${code}?`;
        } else if (char === '\\') {
          result += '\\\\';
        } else if (char === '{') {
          result += '\\{';
        } else if (char === '}') {
          result += '\\}';
        } else if (char === '\n') {
          result += '\\par\n';
        } else {
          result += char;
        }
      }
      return result;
    };

    let rtf = '{\\rtf1\\ansi\\ansicpg936\\deff0\n';
    rtf += '{\\fonttbl{\\f0\\fnil\\fcharset134 SimSun;}{\\f1\\fnil\\fcharset0 Arial;}}\n';
    rtf += `{\\info{\\title ${rtfEscape(novel.title)}}{\\author ${rtfEscape(novel.author)}}}\n`;
    rtf += '\\f0\\fs28\n';

    // 标题页
    rtf += `{\\b\\qc\\fs40 ${rtfEscape(novel.title)}\\par}\n`;
    rtf += `{\\qc\\fs24 ${rtfEscape('作者: ' + novel.author)}\\par}\n`;
    rtf += '\\par\n';

    if (novel.intro) {
      rtf += `{\\i ${rtfEscape(novel.intro)}\\par}\n`;
      rtf += '\\par\n';
    }

    // 章节
    for (const ch of chapters) {
      rtf += `{\\b\\qc\\fs32 ${rtfEscape(ch.title)}\\par}\n`;
      rtf += '\\par\n';
      const paragraphs = splitParagraphs(ch.content);
      for (const p of paragraphs) {
        rtf += `{\\ql\\fs24 ${rtfEscape(p)}\\par}\n`;
      }
      rtf += '\\par\n';
    }

    rtf += '}';

    await writeFileSyncAsync(filePath, rtf, 'utf-8');
  },
};
