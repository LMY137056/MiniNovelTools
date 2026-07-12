import { EventEmitter } from 'events';
import type { NovelSource, ChapterContent } from '../types';

export interface DownloadTaskInfo {
  id: string;
  novelId: string;
  novelName: string;
  author: string;
  sourceId: string;
  downloadPath: string;
  totalChapters: number;
  completedChapters: number;
  failedChapters: string[];
  status: 'downloading' | 'paused' | 'complete' | 'error';
  speed: number; // bytes per second
  startTime: number;
  endTime?: number;
  cover?: string;
  intro?: string;
  category?: string;
}

interface ChapterDownloadJob {
  id: string;
  chapterId: string;
  title: string;
  index: number;
  retries: number;
}

interface ActiveTask {
  jobs: ChapterDownloadJob[];
  completedCount: number;
  inFlight: number;
  paused: boolean;
  cancelRequested: boolean;
  source: NovelSource;
  novelId: string;
  concurrency: number;
  maxRetries: number;
  bytesInWindow: number;
  windowStartTime: number;
  finished: boolean;
}

export class DownloadManager extends EventEmitter {
  private tasks: Map<string, DownloadTaskInfo> = new Map();
  private activeTasks: Map<string, ActiveTask> = new Map();

  getTask(taskId: string): DownloadTaskInfo | undefined {
    return this.tasks.get(taskId);
  }

  getAllTasks(): DownloadTaskInfo[] {
    return Array.from(this.tasks.values()).sort((a, b) => b.startTime - a.startTime);
  }

  async startDownload(
    taskId: string,
    source: NovelSource,
    novelId: string,
    chapters: { id: string; title: string; index: number }[],
    novelInfo: { name: string; author: string; cover?: string; intro?: string; category?: string },
    downloadPath: string,
    concurrency: number = 64,
    maxRetries: number = 3
  ): Promise<void> {
    const task: DownloadTaskInfo = {
      id: taskId,
      novelId,
      novelName: novelInfo.name,
      author: novelInfo.author,
      sourceId: source.id,
      downloadPath,
      totalChapters: chapters.length,
      completedChapters: 0,
      failedChapters: [],
      status: 'downloading',
      speed: 0,
      startTime: Date.now(),
      cover: novelInfo.cover,
      intro: novelInfo.intro,
      category: novelInfo.category,
    };
    this.tasks.set(taskId, task);

    const jobs: ChapterDownloadJob[] = chapters.map(ch => ({
      id: `${taskId}_${ch.index}`,
      chapterId: ch.id,
      title: ch.title,
      index: ch.index,
      retries: 0,
    }));

    this.activeTasks.set(taskId, {
      jobs,
      completedCount: 0,
      inFlight: 0,
      paused: false,
      cancelRequested: false,
      source,
      novelId,
      concurrency,
      maxRetries,
      bytesInWindow: 0,
      windowStartTime: Date.now(),
      finished: false,
    });

    this.emit('update', task);
    this.runWorkers(taskId);
  }

  pauseTask(taskId: string): boolean {
    const active = this.activeTasks.get(taskId);
    if (!active || active.cancelRequested) return false;
    active.paused = true;
    const task = this.tasks.get(taskId);
    if (task && task.status === 'downloading') {
      task.status = 'paused';
      task.speed = 0;
      this.emit('update', task);
    }
    return true;
  }

  resumeTask(taskId: string): boolean {
    const active = this.activeTasks.get(taskId);
    if (!active || !active.paused || active.cancelRequested || active.finished) return false;
    active.paused = false;
    active.windowStartTime = Date.now();
    active.bytesInWindow = 0;
    const task = this.tasks.get(taskId);
    if (task) {
      task.status = 'downloading';
      this.emit('update', task);
    }
    this.runWorkers(taskId);
    return true;
  }

  cancelTask(taskId: string): boolean {
    const active = this.activeTasks.get(taskId);
    if (!active) return false;
    active.cancelRequested = true;
    active.paused = false;
    const task = this.tasks.get(taskId);
    if (task) {
      task.status = 'error';
      task.speed = 0;
      this.emit('update', task);
    }
    return true;
  }

  private async runWorkers(taskId: string): Promise<void> {
    const active = this.activeTasks.get(taskId);
    if (!active || active.paused || active.cancelRequested || active.finished) return;

    // 使用游标从 jobs 数组取任务，重试任务通过 push 会被自然取到
    const processNext = () => {
      if (active.cancelRequested || active.paused || active.finished) return;

      // 所有任务已完成且无在途，则结束
      if (active.jobs.length === 0 && active.inFlight === 0) {
        this.finishTask(taskId);
        return;
      }

      while (
        active.inFlight < active.concurrency &&
        active.jobs.length > 0 &&
        !active.cancelRequested &&
        !active.paused
      ) {
        const job = active.jobs.shift()!;
        active.inFlight++;
        this.downloadChapter(taskId, job).finally(() => {
          active.inFlight--;
          // 继续派发
          processNext();
        });
      }
    };

    processNext();
  }

  private async downloadChapter(taskId: string, job: ChapterDownloadJob): Promise<void> {
    const active = this.activeTasks.get(taskId);
    const task = this.tasks.get(taskId);
    if (!active || !task || active.cancelRequested) return;

    try {
      const content = await active.source.getChapterContent(job.chapterId, active.novelId);
      if (active.cancelRequested) return;

      task.completedChapters++;
      active.completedCount++;
      const contentLen = content.content?.length || 0;
      active.bytesInWindow += contentLen;

      // 每次完成都发射 chapter 事件，保证写入顺序不丢失
      this.emit('chapter', {
        taskId,
        index: job.index,
        title: content.title || job.title,
        content: content.content,
      });

      // 速度计算：每 500ms 更新一次
      const now = Date.now();
      const elapsed = (now - active.windowStartTime) / 1000;
      if (elapsed >= 0.5) {
        task.speed = active.bytesInWindow / elapsed;
        active.bytesInWindow = 0;
        active.windowStartTime = now;
        this.emit('update', task);
      }
    } catch (error) {
      if (active.cancelRequested) return;
      // 重试：重新放入队列尾部
      if (job.retries < active.maxRetries) {
        job.retries++;
        active.jobs.push(job);
      } else {
        task.failedChapters.push(job.chapterId);
        // 失败也算完成一个，避免进度卡住
        const now = Date.now();
        const elapsed = (now - active.windowStartTime) / 1000;
        if (elapsed >= 0.5) {
          task.speed = active.bytesInWindow / Math.max(elapsed, 0.001);
          active.bytesInWindow = 0;
          active.windowStartTime = now;
          this.emit('update', task);
        }
      }
    }
  }

  private finishTask(taskId: string): void {
    const active = this.activeTasks.get(taskId);
    const task = this.tasks.get(taskId);
    if (!task || !active || active.finished) return;

    active.finished = true;
    task.endTime = Date.now();
    task.speed = 0;

    // 全部失败才标记 error
    if (task.failedChapters.length === task.totalChapters && task.totalChapters > 0) {
      task.status = 'error';
    } else {
      task.status = 'complete';
    }

    this.emit('update', task);
    this.emit('complete', task);
    this.activeTasks.delete(taskId);
  }

  cleanupTask(taskId: string): void {
    this.tasks.delete(taskId);
    this.activeTasks.delete(taskId);
  }
}

export const downloadManager = new DownloadManager();
