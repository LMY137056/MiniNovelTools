import fs from 'fs';
import path from 'path';
import archiver from 'archiver';
import type { NovelMeta, ChapterContent, FormatWriter } from './types';
import { escapeHtml, escapeXml, splitParagraphs } from './types';

/** 创建 archiver 输出 Promise */
function archiveToStream(output: fs.WriteStream, archive: archiver.Archiver): Promise<void> {
  return new Promise((resolve, reject) => {
    output.on('close', () => resolve());
    output.on('error', reject);
    archive.on('error', reject);
    archive.pipe(output);
    archive.finalize();
  });
}

// ==================== HTMLZ 压缩网页电子书 ====================
export const htmlzWriter: FormatWriter = {
  ext: 'htmlz',
  description: 'HTMLZ 压缩网页电子书，单文件 HTML 打包，浏览器可打开',
  write: async (filePath, novel, chapters) => {
    const output = fs.createWriteStream(filePath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    // 生成 index.html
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
body { font-family: "Microsoft YaHei", "SimSun", sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; line-height: 1.8; }
h1 { text-align: center; color: #333; }
h2 { color: #666; border-bottom: 1px solid #eee; padding-bottom: 5px; }
p { text-indent: 2em; margin: 0.5em 0; }
.meta { text-align: center; color: #999; margin-bottom: 30px; }
</style>
</head>
<body>
<h1>${escapeHtml(novel.title)}</h1>
<div class="meta">作者: ${escapeHtml(novel.author)}</div>
${novel.intro ? `<div class="meta"><em>${escapeHtml(novel.intro)}</em></div>` : ''}
${chapterHtml}
</body>
</html>`;

    archive.append(html, { name: 'index.html' });

    // metadata.opf
    const opf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="2.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>${escapeXml(novel.title)}</dc:title>
    <dc:creator>${escapeXml(novel.author)}</dc:creator>
    ${novel.intro ? `<dc:description>${escapeXml(novel.intro)}</dc:description>` : ''}
    <dc:language>zh</dc:language>
  </metadata>
</package>`;
    archive.append(opf, { name: 'metadata.opf' });

    await archiveToStream(output, archive);
  },
};

// ==================== CBZ 漫画/图文小说 ZIP ====================
export const cbzWriter: FormatWriter = {
  ext: 'cbz',
  description: 'CBZ 漫画/图文小说格式，ZIP 打包，各类阅读 APP 通用',
  write: async (filePath, novel, chapters) => {
    const output = fs.createWriteStream(filePath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    // 为每章生成一个 HTML 页面（文字小说无图片，用 HTML 页面替代）
    chapters.forEach((ch, idx) => {
      const pageNum = String(idx + 1).padStart(4, '0');
      const paragraphs = splitParagraphs(ch.content)
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join('\n');
      const html = `<!DOCTYPE html>
<html lang="zh">
<head><meta charset="UTF-8"><title>${escapeHtml(ch.title)}</title></head>
<body>
<h2>${escapeHtml(ch.title)}</h2>
${paragraphs}
</body>
</html>`;
      archive.append(html, { name: `page_${pageNum}.html` });
    });

    // 封面信息
    const info = `书名: ${novel.title}\n作者: ${novel.author}\n章节数: ${chapters.length}\n`;
    archive.append(info, { name: 'info.txt' });

    await archiveToStream(output, archive);
  },
};

// ==================== ODT 开源办公文档 ====================
export const odtWriter: FormatWriter = {
  ext: 'odt',
  description: 'ODT 开源办公文档（LibreOffice），替代 Word，免费无格式错乱',
  write: async (filePath, novel, chapters) => {
    const output = fs.createWriteStream(filePath);
    const archive = archiver('zip', { zlib: { level: 6 } });

    // mimetype 必须是第一个文件且不压缩
    archive.append('application/vnd.oasis.opendocument.text', { name: 'mimetype', store: true });

    // META-INF/manifest.xml
    const manifest = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:media-type="application/vnd.oasis.opendocument.text" manifest:full-path="/"/>
  <manifest:file-entry manifest:media-type="text/xml" manifest:full-path="content.xml"/>
  <manifest:file-entry manifest:media-type="text/xml" manifest:full-path="styles.xml"/>
  <manifest:file-entry manifest:media-type="text/xml" manifest:full-path="meta.xml"/>
</manifest:manifest>`;
    archive.append(manifest, { name: 'META-INF/manifest.xml' });

    // meta.xml
    const metaXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/" office:version="1.2">
  <office:meta>
    <dc:title>${escapeXml(novel.title)}</dc:title>
    <dc:creator>${escapeXml(novel.author)}</dc:creator>
    ${novel.intro ? `<dc:description>${escapeXml(novel.intro)}</dc:description>` : ''}
  </office:meta>
</office:document-meta>`;
    archive.append(metaXml, { name: 'meta.xml' });

    // styles.xml
    const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.2">
  <office:styles>
    <style:style style:name="Standard" style:family="paragraph">
      <style:paragraph-properties style:line-height="0.18cm"/>
    </style:style>
    <style:style style:name="Heading" style:family="paragraph" style:parent-style-name="Standard">
      <style:text-properties fo:font-weight="bold" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"/>
    </style:style>
    <style:style style:name="Title" style:family="paragraph" style:parent-style-name="Heading">
      <style:paragraph-properties fo:text-align="center" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"/>
      <style:text-properties fo:font-size="28pt" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"/>
    </style:style>
  </office:styles>
</office:document-styles>`;
    archive.append(stylesXml, { name: 'styles.xml' });

    // content.xml
    const paraContent: string[] = [];

    // 标题
    paraContent.push(`<text:h text:style-name="Title" text:outline-level="0">${escapeXml(novel.title)}</text:h>`);
    paraContent.push(`<text:p text:style-name="Standard">${escapeXml('作者: ' + novel.author)}</text:p>`);
    if (novel.intro) {
      paraContent.push(`<text:p text:style-name="Standard">${escapeXml(novel.intro)}</text:p>`);
    }

    // 章节
    for (const ch of chapters) {
      paraContent.push(`<text:h text:style-name="Heading" text:outline-level="1">${escapeXml(ch.title)}</text:h>`);
      const paragraphs = splitParagraphs(ch.content);
      for (const p of paragraphs) {
        paraContent.push(`<text:p text:style-name="Standard">${escapeXml(p)}</text:p>`);
      }
    }

    const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2">
  <office:body>
    <office:text>
      ${paraContent.join('\n      ')}
    </office:text>
  </office:body>
</office:document-content>`;
    archive.append(contentXml, { name: 'content.xml' });

    await archiveToStream(output, archive);
  },
};

// ==================== JAR Java 手机电子书 ====================
export const jarWriter: FormatWriter = {
  ext: 'jar',
  description: 'JAR Java 手机电子书，打包图文小说，老式功能机使用',
  write: async (filePath, novel, chapters) => {
    const output = fs.createWriteStream(filePath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    // META-INF/MANIFEST.MF
    const manifest = `Manifest-Version: 1.0
MIDlet-Name: ${novel.title}
MIDlet-Vendor: MiniNovelTools
MIDlet-Version: 1.0
MIDlet-1: ${novel.title}, , NovelReader
MicroEdition-Profile: MIDP-2.0
MicroEdition-Configuration: CLDC-1.0
`;
    archive.append(manifest, { name: 'META-INF/MANIFEST.MF' });

    // 将每章内容作为资源文件打包
    chapters.forEach((ch, idx) => {
      const chapterNum = String(idx + 1).padStart(4, '0');
      archive.append(ch.content, { name: `res/chapter_${chapterNum}.txt` });
    });

    // 目录索引文件
    const toc = chapters.map((ch, idx) => `${idx + 1}. ${ch.title}`).join('\n');
    archive.append(toc, { name: 'res/toc.txt' });

    // 书籍信息
    const info = `TITLE=${novel.title}\nAUTHOR=${novel.author}\nCHAPTERS=${chapters.length}\n`;
    archive.append(info, { name: 'res/info.properties' });

    // 简单的 MIDlet 类文件占位（实际需要预编译的 class）
    // 注意：这是一个简化的 JAR，真实使用需配合 Java ME 阅读器
    const readerStub = `// MiniNovelTools JAR Reader Stub
// 书名: ${novel.title}
// 作者: ${novel.author}
// 此 JAR 包含小说文本资源，需配合支持 MIDP 2.0 的 Java 阅读器使用
`;
    archive.append(readerStub, { name: 'README.txt' });

    await archiveToStream(output, archive);
  },
};
