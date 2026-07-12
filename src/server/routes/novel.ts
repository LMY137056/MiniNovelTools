import { Router, Request, Response } from 'express';
import { execFile } from 'child_process';
import { sourceManager } from '../../sources/manager';
import type { NovelSource } from '../../types';
import fs from 'fs';
import path from 'path';
import { downloadManager } from '../../download/manager';
import {
  formatRegistry,
  getFormatWriter,
  getFormatExt,
  formatCategories,
  unsupportedFormats,
  isCalibreAvailable,
  type DownloadFormat,
  type NovelMeta,
  type ChapterContent,
} from '../formats';

const router = Router();

// ==================== 格式信息接口 ====================
router.get('/formats', (req: Request, res: Response) => {
  try {
    res.json({
      success: true,
      data: {
        categories: formatCategories,
        unsupported: unsupportedFormats,
        calibreAvailable: isCalibreAvailable(),
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== 榜单接口 ====================
// 获取所有可用榜单列表
router.get('/rank', (req: Request, res: Response) => {
  try {
    const ranks = sourceManager.getRankList();
    res.json({ success: true, data: ranks });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 获取指定榜单数据
router.get('/rank/:sourceId/:rankId', async (req: Request, res: Response) => {
  try {
    const { sourceId, rankId } = req.params;
    const items = await sourceManager.getRank(rankId, sourceId);
    res.json({ success: true, data: items, total: items.length });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== 原生文件夹选择对话框 ====================
// 调用 Windows Shell 资源管理器文件夹选择对话框（FolderBrowserDialog）
// 仅支持 Windows，其他平台返回 unsupported
router.get('/select-folder', async (req: Request, res: Response) => {
  try {
    if (process.platform !== 'win32') {
      return res.json({ success: false, error: '当前平台不支持原生文件夹选择对话框' });
    }
    const description = (req.query.description as string) || '选择小说下载保存路径';
    // 使用 PowerShell 调用 System.Windows.Forms.FolderBrowserDialog
    // 输出路径用 \r\n 分隔，取第一行非空内容
    const psScript = `Add-Type -AssemblyName System.Windows.Forms
$dialog = New-Object System.Windows.Forms.FolderBrowserDialog
$dialog.Description = '${description.replace(/'/g, "''")}'
$dialog.ShowNewFolderButton = $true
$dialog.UseDescriptionForTitle = $true
$result = $dialog.ShowDialog()
if ($result -eq [System.Windows.Forms.DialogResult]::OK) {
    Write-Output $dialog.SelectedPath
}`;
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript], { maxBuffer: 1024 * 1024, timeout: 120000 }, (err, stdout) => {
      if (err) {
        return res.json({ success: false, error: '对话框调用失败：' + err.message });
      }
      const selected = stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)[0] || '';
      if (!selected) {
        return res.json({ success: false, error: '用户取消了选择' });
      }
      res.json({ success: true, data: { path: selected } });
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/sources', async (req: Request, res: Response) => {
  try {
    const sources = sourceManager.list().map((s: NovelSource) => ({
      id: s.id,
      name: s.name,
    }));
    res.json({ success: true, data: sources });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/search', async (req: Request, res: Response) => {
  try {
    const { keyword, source } = req.query;

    if (!keyword) {
      return res.status(400).json({ success: false, error: 'keyword is required' });
    }

    const results = await sourceManager.search(keyword as string, source as string);

    const allResults: any[] = [];
    for (const [sourceId, items] of results) {
      const sourceInfo = sourceManager.get(sourceId);
      items.forEach((item: any) => {
        allResults.push({
          ...item,
          sourceName: sourceInfo?.name || sourceId,
        });
      });
    }

    res.json({ success: true, data: allResults, total: allResults.length });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/detail', async (req: Request, res: Response) => {
  try {
    const { id, source } = req.query;

    if (!id) {
      return res.status(400).json({ success: false, error: 'id is required' });
    }

    if (!source) {
      return res.status(400).json({ success: false, error: 'source is required' });
    }

    const novelSource = sourceManager.get(source as string);
    if (!novelSource) {
      return res.status(404).json({ success: false, error: 'Source not found' });
    }

    const detail = await novelSource.getNovelInfo(id as string);
    res.json({ success: true, data: detail });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/chapters', async (req: Request, res: Response) => {
  try {
    const { id, source } = req.query;

    if (!id) {
      return res.status(400).json({ success: false, error: 'id is required' });
    }

    if (!source) {
      return res.status(400).json({ success: false, error: 'source is required' });
    }

    const novelSource = sourceManager.get(source as string);
    if (!novelSource) {
      return res.status(404).json({ success: false, error: 'Source not found' });
    }

    const chapters = await novelSource.getChapterList(id as string);
    res.json({ success: true, data: chapters, total: chapters.length });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/content', async (req: Request, res: Response) => {
  try {
    const { chapterId, novelId, source } = req.query;

    if (!chapterId) {
      return res.status(400).json({ success: false, error: 'chapterId is required' });
    }

    if (!source) {
      return res.status(400).json({ success: false, error: 'source is required' });
    }

    const novelSource = sourceManager.get(source as string);
    if (!novelSource) {
      return res.status(404).json({ success: false, error: 'Source not found' });
    }

    const content = await novelSource.getChapterContent(chapterId as string, novelId as string);
    res.json({ success: true, data: content });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

function sanitizeFilename(name: string): string {
  return (name || 'unknown').replace(/[\\/:*?"<>|]/g, '_').trim();
}

function ensureNovelDir(novelName: string, author: string, downloadPath: string): string {
  const basePath = downloadPath || path.join(process.cwd(), 'downloads');
  const novelDir = path.join(basePath, `${sanitizeFilename(novelName)} - ${sanitizeFilename(author)}`);
  if (!fs.existsSync(novelDir)) {
    fs.mkdirSync(novelDir, { recursive: true });
  }
  return novelDir;
}

/** 判断格式是否为流式 TXT（仅 txt 不分割时流式写入，其他格式收集后统一处理） */
function isStreamingTxt(format: DownloadFormat, splitByVolume: boolean): boolean {
  return format === 'txt' && !splitByVolume;
}

/** 使用格式注册表写入文件 */
async function writeFileWithFormat(
  format: DownloadFormat,
  filePath: string,
  novel: NovelMeta,
  chapters: ChapterContent[]
): Promise<void> {
  const writer = getFormatWriter(format);
  if (!writer) {
    throw new Error(`不支持的下载格式: ${format}`);
  }
  await writer.write(filePath, novel, chapters);
}

router.post('/download', async (req: Request, res: Response) => {
  try {
    const { novelId, source: sourceId, downloadPath = '', concurrency = 64, maxRetries = 3, splitByVolume = false, format = 'txt' } = req.body;

    if (!novelId || !sourceId) {
      return res.status(400).json({ success: false, error: 'novelId and source are required' });
    }

    // 验证并归一化下载格式
    const validFormats = Object.keys(formatRegistry);
    const downloadFormat: DownloadFormat = validFormats.includes(format)
      ? (format as DownloadFormat)
      : 'txt';

    const novelSource = sourceManager.get(sourceId as string);
    if (!novelSource) {
      return res.status(404).json({ success: false, error: 'Source not found' });
    }

    const detail = await novelSource.getNovelInfo(novelId);
    const chapters = await novelSource.getChapterList(novelId);
    const novelDir = ensureNovelDir(detail.name, detail.author, downloadPath);

    const taskId = `dl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    // TXT 不分割时：打开合并文件写入流（流式写入优化）
    // 其他格式：先收集章节内容，完成后统一写入
    const streaming = isStreamingTxt(downloadFormat, splitByVolume);
    const ext = getFormatExt(downloadFormat);
    const fullFilePath = path.join(novelDir, `${sanitizeFilename(detail.name)}.${ext}`);
    let fullTxtStream: fs.WriteStream | null = null;
    if (streaming) {
      fullTxtStream = fs.createWriteStream(fullFilePath, 'utf-8');
      fullTxtStream.write(`${detail.name}\n作者: ${detail.author}\n\n`);
      if (detail.intro) fullTxtStream.write(`简介: ${detail.intro}\n\n`);
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');
    res.setHeader('Cache-Control', 'no-cache');

    res.write(JSON.stringify({
      status: 'start',
      taskId,
      total: chapters.length,
      name: detail.name,
      author: detail.author,
      format: downloadFormat,
      ext,
    }) + '\n');

    let lastUpdate = 0;
    const updateInterval = 200;
    let streamClosed = false;

    // 非流式格式收集章节内容
    const chapterContents: ChapterContent[] = [];
    // 流式 TXT 写入缓冲区，保证章节顺序
    const writeQueue: Map<number, { title: string; content: string }> = new Map();
    let nextWriteIndex = 0;

    const flushWriteQueue = () => {
      while (writeQueue.has(nextWriteIndex) && fullTxtStream && !streamClosed) {
        const ch = writeQueue.get(nextWriteIndex)!;
        writeQueue.delete(nextWriteIndex);
        try {
          fullTxtStream.write(`${ch.title}\n\n${ch.content}\n\n`);
        } catch (e) {
          console.error('写入失败:', e);
        }
        nextWriteIndex++;
      }
    };

    const handleUpdate = (task: any) => {
      const now = Date.now();
      if (now - lastUpdate < updateInterval) return;
      lastUpdate = now;

      const progress = task.totalChapters > 0
        ? Math.round((task.completedChapters / task.totalChapters) * 100)
        : 0;
      try {
        res.write(JSON.stringify({
          status: task.status,
          taskId,
          progress,
          completed: task.completedChapters,
          total: task.totalChapters,
          speed: task.speed > 0 ? `${(task.speed / 1024).toFixed(1)} KB/s` : '计算中...',
          failed: task.failedChapters?.length || 0,
        }) + '\n');
      } catch {}
    };

    const handleChapter = ({ taskId: tId, index, title, content }: any) => {
      if (tId !== taskId) return;
      try {
        if (streaming) {
          // 流式 TXT：加入写入队列，按 index 顺序写入
          writeQueue.set(index, { title, content });
          flushWriteQueue();
        } else {
          // 其他格式：收集到数组，完成后统一处理
          chapterContents.push({ index, title, content });
        }
      } catch (e) {
        console.error('章节处理错误:', e);
      }
    };

    const novelMeta: NovelMeta = {
      title: detail.name,
      author: detail.author,
      intro: detail.intro,
      cover: detail.cover,
      category: detail.category,
    };

    const handleComplete = async (task: any) => {
      if (task.id !== taskId) return;
      try {
        // 刷新剩余写入队列
        flushWriteQueue();

        if (fullTxtStream && !streamClosed) {
          fullTxtStream.end();
          streamClosed = true;
        }

        // 非流式格式：统一处理收集到的章节内容
        if (chapterContents.length > 0) {
          // 流式 TXT 已写入完成，删除可能误创建的空文件
          if (!streaming && fs.existsSync(fullFilePath) && !splitByVolume) {
            try { fs.unlinkSync(fullFilePath); } catch {}
          }

          // 按 index 排序
          chapterContents.sort((a, b) => a.index - b.index);

          if (splitByVolume) {
            // 按卷分割
            const volumePattern = /^第[一二三四五六七八九十百千\d]+卷/;
            const volumes: { num: number; chapters: ChapterContent[] }[] = [];
            let currentVolume = 0;

            for (const ch of chapterContents) {
              const match = ch.title.match(volumePattern);
              if (match) {
                currentVolume++;
                volumes.push({ num: currentVolume, chapters: [ch] });
              } else {
                if (volumes.length === 0) {
                  currentVolume++;
                  volumes.push({ num: currentVolume, chapters: [ch] });
                } else {
                  volumes[volumes.length - 1].chapters.push(ch);
                }
              }
            }

            // 没有卷标记时，按固定 200 章分割
            if (volumes.length === 1 && volumes[0].chapters.length === chapterContents.length) {
              volumes.length = 0;
              const chaptersPerVolume = 200;
              for (let i = 0; i < chapterContents.length; i += chaptersPerVolume) {
                volumes.push({
                  num: Math.floor(i / chaptersPerVolume) + 1,
                  chapters: chapterContents.slice(i, i + chaptersPerVolume)
                });
              }
            }

            // 写入各卷文件
            for (const vol of volumes) {
              const volFileName = `第${vol.num}卷.${ext}`;
              const volPath = path.join(novelDir, volFileName);
              const volMeta: NovelMeta = {
                ...novelMeta,
                title: `${detail.name} - 第${vol.num}卷`,
              };
              await writeFileWithFormat(downloadFormat, volPath, volMeta, vol.chapters);
            }
          } else {
            // 不分割：写入单个文件
            await writeFileWithFormat(downloadFormat, fullFilePath, novelMeta, chapterContents);
          }
        }

        // 写入 metadata
        const metadata = {
          id: task.novelId,
          name: task.novelName,
          author: task.author,
          category: task.category,
          intro: task.intro,
          cover: task.cover,
          totalChapters: task.totalChapters,
          downloadedChapters: task.completedChapters,
          failedChapters: task.failedChapters,
          downloadTime: new Date().toISOString(),
          downloadPath: novelDir,
          splitByVolume,
          format: downloadFormat,
          ext,
        };
        fs.writeFileSync(path.join(novelDir, 'metadata.json'), JSON.stringify(metadata, null, 2), 'utf-8');

        res.write(JSON.stringify({
          success: true,
          status: 'complete',
          taskId,
          progress: 100,
          completed: task.completedChapters,
          total: task.totalChapters,
          failed: task.failedChapters?.length || 0,
          downloadPath: novelDir,
          format: downloadFormat,
          ext,
        }) + '\n');
      } catch (e) {
        console.error('完成处理错误:', e);
        try {
          res.write(JSON.stringify({
            success: false,
            status: 'error',
            error: String(e),
          }) + '\n');
        } catch {}
      } finally {
        try { res.end(); } catch {}
        downloadManager.off('update', handleUpdate);
        downloadManager.off('chapter', handleChapter);
        downloadManager.off('complete', handleComplete);
      }
    };

    downloadManager.on('update', handleUpdate);
    downloadManager.on('chapter', handleChapter);
    downloadManager.on('complete', handleComplete);

    req.on('close', () => {
      if (fullTxtStream && !streamClosed) {
        try { fullTxtStream.end(); } catch {}
        streamClosed = true;
      }
      downloadManager.off('update', handleUpdate);
      downloadManager.off('chapter', handleChapter);
      downloadManager.off('complete', handleComplete);
    });

    downloadManager.startDownload(
      taskId,
      novelSource,
      novelId,
      chapters.map((ch: any, idx: number) => ({ id: ch.id, title: ch.title, index: idx })),
      { name: detail.name, author: detail.author, cover: detail.cover, intro: detail.intro, category: detail.category },
      novelDir,
      Math.min(Math.max(1, parseInt(concurrency as string) || 64), 128),
      Math.max(0, parseInt(maxRetries as string) || 3)
    );
  } catch (error: any) {
    console.error('Download error:', error);
    try {
      if (!res.headersSent) {
        res.status(500).json({ success: false, error: error.message });
      } else {
        res.end(JSON.stringify({ success: false, status: 'error', error: error.message }));
      }
    } catch {}
  }
});

router.get('/downloads', (req: Request, res: Response) => {
  const tasks = downloadManager.getAllTasks();
  res.json({ success: true, data: tasks });
});

router.get('/download/:id', (req: Request, res: Response) => {
  const task = downloadManager.getTask(req.params.id);
  if (!task) {
    return res.status(404).json({ success: false, error: 'Task not found' });
  }
  res.json({ success: true, data: task });
});

router.post('/download/:id/pause', (req: Request, res: Response) => {
  const ok = downloadManager.pauseTask(req.params.id);
  if (!ok) {
    return res.status(400).json({ success: false, error: 'Cannot pause task' });
  }
  res.json({ success: true });
});

router.post('/download/:id/resume', (req: Request, res: Response) => {
  const ok = downloadManager.resumeTask(req.params.id);
  if (!ok) {
    return res.status(400).json({ success: false, error: 'Cannot resume task' });
  }
  res.json({ success: true });
});

router.post('/download/:id/cancel', (req: Request, res: Response) => {
  const ok = downloadManager.cancelTask(req.params.id);
  if (!ok) {
    return res.status(400).json({ success: false, error: 'Cannot cancel task' });
  }
  res.json({ success: true });
});

router.delete('/download/:id', (req: Request, res: Response) => {
  downloadManager.cleanupTask(req.params.id);
  res.json({ success: true });
});

export const novelRouter = router;
