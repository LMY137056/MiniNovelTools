import * as fs from 'fs';
import * as path from 'path';
import { Aria2Client } from '../aria2/client';
import {
  NovelInfo,
  ChapterInfo,
  ChapterContent,
  DownloadOptions,
  NovelSource,
} from '../types';

export class NovelDownloader {
  private source: NovelSource;
  private options: DownloadOptions;
  private aria2?: Aria2Client;
  private novelDir: string = '';

  constructor(source: NovelSource, options: DownloadOptions) {
    this.source = source;
    this.options = options;

    if (options.useAria2) {
      this.aria2 = new Aria2Client(options.aria2RpcUrl, options.aria2Secret);
    }
  }

  async downloadNovel(
    novelId: string,
    onProgress?: (current: number, total: number, chapter: string) => void
  ): Promise<string> {
    const novelInfo = await this.source.getNovelInfo(novelId);
    const chapters = await this.source.getChapterList(novelId);

    console.log(`\n书名: ${novelInfo.name}`);
    console.log(`作者: ${novelInfo.author}`);
    console.log(`章节数: ${chapters.length}`);
    console.log(`来源: ${this.source.name}\n`);

    this.novelDir = path.join(
      this.options.outputDir,
      this.sanitizeFileName(novelInfo.name)
    );
    fs.mkdirSync(this.novelDir, { recursive: true });

    const concurrency = this.options.concurrency || 5;
    const contents: (ChapterContent | null)[] = new Array(chapters.length).fill(null);

    if (this.aria2 && await this.aria2.isRunning()) {
      await this.downloadWithAria2(novelInfo, chapters, contents, onProgress);
    } else {
      await this.downloadWithHttp(chapters, contents, concurrency, onProgress);
    }

    const outputFile = await this.mergeChapters(novelInfo, chapters, contents);
    return outputFile;
  }

  private async downloadWithHttp(
    chapters: ChapterInfo[],
    contents: (ChapterContent | null)[],
    concurrency: number,
    onProgress?: (current: number, total: number, chapter: string) => void
  ): Promise<void> {
    let completed = 0;
    const total = chapters.length;

    const worker = async () => {
      while (completed < total) {
        const index = completed++;
        if (index >= total) break;

        const chapter = chapters[index];
        try {
          const content = await this.source.getChapterContent(chapter.id, chapter.url);
          content.index = index;
          contents[index] = content;

          if (onProgress) {
            onProgress(index + 1, total, chapter.title);
          }
        } catch (err: any) {
          console.warn(`下载失败 [${chapter.title}]: ${err.message}`);
          contents[index] = {
            id: chapter.id,
            title: chapter.title,
            content: `[本章下载失败: ${err.message}]`,
            index,
          };
        }
      }
    };

    const workers = Array.from(
      { length: Math.min(concurrency, total) },
      () => worker()
    );
    await Promise.all(workers);
  }

  private async downloadWithAria2(
    novelInfo: NovelInfo,
    chapters: ChapterInfo[],
    contents: (ChapterContent | null)[],
    onProgress?: (current: number, total: number, chapter: string) => void
  ): Promise<void> {
    console.log('使用 ARIA2 加速下载...');
    const total = chapters.length;
    let completed = 0;

    const concurrency = this.options.concurrency || 10;
    const gids: Map<string, { index: number; chapter: ChapterInfo }> = new Map();

    for (let i = 0; i < Math.min(concurrency, total); i++) {
      const gid = await this.addChapterTask(chapters[i], i);
      gids.set(gid, { index: i, chapter: chapters[i] });
    }

    let nextIndex = concurrency;

    while (gids.size > 0) {
      await new Promise(r => setTimeout(r, 500));

      for (const [gid, info] of Array.from(gids.entries())) {
        try {
          const status = await this.aria2!.tellStatus(gid);

          if (status.status === 'complete') {
            const filePath = path.join(
              this.novelDir,
              `${this.padZero(info.index + 1)}_${this.sanitizeFileName(info.chapter.title)}.txt`
            );

            if (fs.existsSync(filePath)) {
              const rawContent = fs.readFileSync(filePath, 'utf-8');
              try {
                const parsed = JSON.parse(rawContent);
                contents[info.index] = {
                  id: info.chapter.id,
                  title: info.chapter.title,
                  content: parsed.chapterBody?.body || parsed.body || parsed.content || rawContent,
                  index: info.index,
                };
              } catch {
                contents[info.index] = {
                  id: info.chapter.id,
                  title: info.chapter.title,
                  content: rawContent,
                  index: info.index,
                };
              }
            } else {
              contents[info.index] = {
                id: info.chapter.id,
                title: info.chapter.title,
                content: '[章节内容丢失]',
                index: info.index,
              };
            }

            gids.delete(gid);
            completed++;

            if (onProgress) {
              onProgress(completed, total, info.chapter.title);
            }

            if (nextIndex < total) {
              const newGid = await this.addChapterTask(chapters[nextIndex], nextIndex);
              gids.set(newGid, { index: nextIndex, chapter: chapters[nextIndex] });
              nextIndex++;
            }
          } else if (status.status === 'error') {
            console.warn(`ARIA2 下载失败 [${info.chapter.title}], 改用HTTP重试`);
            gids.delete(gid);
            try {
              const content = await this.source.getChapterContent(info.chapter.id, info.chapter.url);
              content.index = info.index;
              contents[info.index] = content;
            } catch (err: any) {
              contents[info.index] = {
                id: info.chapter.id,
                title: info.chapter.title,
                content: `[本章下载失败: ${err.message}]`,
                index: info.index,
              };
            }
            completed++;

            if (onProgress) {
              onProgress(completed, total, info.chapter.title);
            }

            if (nextIndex < total) {
              const newGid = await this.addChapterTask(chapters[nextIndex], nextIndex);
              gids.set(newGid, { index: nextIndex, chapter: chapters[nextIndex] });
              nextIndex++;
            }
          }
        } catch (err: any) {
          console.warn(`状态查询失败: ${err.message}`);
        }
      }
    }
  }

  private async addChapterTask(chapter: ChapterInfo, index: number): Promise<string> {
    const fileName = `${this.padZero(index + 1)}_${this.sanitizeFileName(chapter.title)}.txt`;

    let contentUrl = '';
    try {
      const content = await this.source.getChapterContent(chapter.id, chapter.url);
      const filePath = path.join(this.novelDir, fileName);
      fs.writeFileSync(filePath, JSON.stringify({
        title: content.title,
        body: content.content,
      }, null, 2));
      return `local_${index}`;
    } catch {
    }

    return this.aria2!.addUri([chapter.url], {
      dir: this.novelDir,
      out: fileName,
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    });
  }

  async mergeChapters(
    novelInfo: NovelInfo,
    chapters: ChapterInfo[],
    contents: (ChapterContent | null)[]
  ): Promise<string> {
    let fullText = '';

    fullText += `《${novelInfo.name}》\n`;
    fullText += `作者: ${novelInfo.author}\n`;
    if (novelInfo.intro) {
      fullText += `简介: ${novelInfo.intro}\n`;
    }
    fullText += `\n${'='.repeat(50)}\n\n`;

    for (let i = 0; i < chapters.length; i++) {
      const chapter = chapters[i];
      const content = contents[i];

      fullText += `\n第${i + 1}章 ${chapter.title}\n\n`;

      if (content && content.content) {
        const cleanedContent = this.cleanContent(content.content);
        fullText += cleanedContent + '\n\n';
      } else {
        fullText += '[本章内容缺失]\n\n';
      }
    }

    const outputFileName = `${this.sanitizeFileName(novelInfo.name)}.txt`;
    const outputPath = path.join(this.options.outputDir, outputFileName);
    fs.writeFileSync(outputPath, fullText, 'utf-8');

    console.log(`\n合并完成，输出文件: ${outputPath}`);
    console.log(`总字数: ${fullText.length.toLocaleString()} 字`);

    return outputPath;
  }

  private cleanContent(content: string): string {
    let cleaned = content;

    cleaned = cleaned.replace(/\r\n/g, '\n');
    cleaned = cleaned.replace(/\r/g, '\n');

    cleaned = cleaned.replace(/\n{3,}/g, '\n\n');

    cleaned = cleaned.replace(/[ \t]+$/gm, '');

    cleaned = cleaned.replace(/^\s*第.+?[章节卷].*?\n/gm, '');

    return cleaned.trim();
  }

  private sanitizeFileName(name: string): string {
    return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/\s+/g, ' ').trim();
  }

  private padZero(num: number, length: number = 5): string {
    return num.toString().padStart(length, '0');
  }
}
