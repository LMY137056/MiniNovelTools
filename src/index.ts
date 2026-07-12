#!/usr/bin/env node

import { Command } from 'commander';
import * as path from 'path';
import * as fs from 'fs';
import chalk from 'chalk';
import ora from 'ora';
import { sourceManager } from './sources/manager';
import { NovelDownloader } from './downloader';
import { Aria2Client } from './aria2/client';

const program = new Command();

program
  .name('novel-dl')
  .description('Novel one-click downloader with ARIA2 support / 小说一键下载器')
  .version('1.0.0');

program
  .command('search <keyword>')
  .description('Search novels / 搜索小说')
  .option('-s, --source <source>', 'Source ID / 小说源ID')
  .action(async (keyword: string, options: { source?: string }) => {
    console.log(chalk.cyan(`\n搜索: ${keyword}\n`));

    const spinner = ora('正在搜索...').start();

    try {
      const results = await sourceManager.search(keyword, options.source);
      spinner.stop();

      if (results.size === 0) {
        console.log(chalk.yellow('未找到相关小说'));
        return;
      }

      for (const [sourceId, books] of results) {
        const source = sourceManager.get(sourceId);
        console.log(chalk.green.bold(`\n[${source?.name || sourceId}]`));
        console.log(chalk.gray('-'.repeat(60)));

        books.forEach((book: any, idx: number) => {
          console.log(chalk.white(`  ${idx + 1}. ${book.name}`));
          console.log(chalk.gray(`     作者: ${book.author || '未知'}`));
          console.log(chalk.gray(`     ID: ${book.id}`));
          if (book.intro) {
            const intro = book.intro.length > 80 ? book.intro.slice(0, 80) + '...' : book.intro;
            console.log(chalk.gray(`     简介: ${intro}`));
          }
        });
      }

      console.log(chalk.cyan(`\n提示: 使用 novel-dl download <小说ID> --source ${options.source || 'zhuishushenqi'} 下载`));
    } catch (err: any) {
      spinner.fail('搜索失败');
      console.error(chalk.red(err.message));
      process.exit(1);
    }
  });

program
  .command('download <novelId>')
  .description('Download a novel / 下载小说')
  .option('-s, --source <source>', 'Source ID / 小说源ID', 'zhuishushenqi')
  .option('-o, --output <dir>', 'Output directory / 输出目录', './downloads')
  .option('-c, --concurrency <number>', 'Concurrency / 并发数', '5')
  .option('--aria2', 'Use ARIA2 / 使用ARIA2加速下载', false)
  .option('--aria2-rpc <url>', 'ARIA2 RPC URL / ARIA2 RPC地址', 'http://localhost:6800/jsonrpc')
  .option('--aria2-secret <secret>', 'ARIA2 secret / ARIA2密钥', '')
  .option('--format <format>', 'Output format / 输出格式 (txt)', 'txt')
  .action(async (novelId: string, options: any) => {
    const source = sourceManager.get(options.source);
    if (!source) {
      console.error(chalk.red(`未找到小说源: ${options.source}`));
      console.log(chalk.yellow('可用源:'));
      sourceManager.list().forEach(s => {
        console.log(`  ${s.id} - ${s.name}`);
      });
      process.exit(1);
    }

    const outputDir = path.resolve(options.output);
    fs.mkdirSync(outputDir, { recursive: true });

    console.log(chalk.cyan('\n========== 小说一键下载器 =========='));
    console.log(`小说ID: ${novelId}`);
    console.log(`来源: ${source.name}`);
    console.log(`输出目录: ${outputDir}`);
    console.log(`并发数: ${options.concurrency}`);
    console.log(`使用ARIA2: ${options.aria2 ? '是' : '否'}`);
    console.log(chalk.cyan('==================================\n'));

    const spinner = ora('获取小说信息...').start();

    try {
      const downloader = new NovelDownloader(source, {
        outputDir,
        format: options.format || 'txt',
        concurrency: parseInt(options.concurrency) || 5,
        useAria2: options.aria2 || false,
        aria2RpcUrl: options.aria2Rpc,
        aria2Secret: options.aria2Secret,
      });

      spinner.text = '获取小说信息...';
      const novelInfo = await source.getNovelInfo(novelId);
      const chapters = await source.getChapterList(novelId);

      spinner.succeed(`找到小说: ${novelInfo.name} (共 ${chapters.length} 章)`);

      const downloadSpinner = ora('开始下载...').start();
      let current = 0;
      const total = chapters.length;

      const outputFile = await downloader.downloadNovel(
        novelId,
        (curr, tot, title) => {
          const percent = Math.floor((curr / tot) * 100);
          const bar = progressBar(percent, 30);
          downloadSpinner.text = `下载中 ${bar} ${percent}% (${curr}/${tot}) - ${title}`;
        }
      );

      downloadSpinner.succeed('下载完成!');
      console.log(chalk.green.bold(`\n输出文件: ${outputFile}`));
      console.log(chalk.green('下载完成，祝阅读愉快!'));
    } catch (err: any) {
      spinner.fail('下载失败');
      console.error(chalk.red(err.message));
      process.exit(1);
    }
  });

program
  .command('sources')
  .description('List available sources / 列出可用的小说源')
  .action(() => {
    console.log(chalk.cyan('\n可用小说源:\n'));
    sourceManager.list().forEach(source => {
      console.log(chalk.white(`  ${source.id}`));
      console.log(chalk.gray(`    名称: ${source.name}`));
    });
    console.log();
  });

program
  .command('aria2-status')
  .description('Check ARIA2 status / 检查ARIA2状态')
  .option('--rpc <url>', 'ARIA2 RPC URL', 'http://localhost:6800/jsonrpc')
  .option('--secret <secret>', 'ARIA2 secret', '')
  .action(async (options: { rpc: string; secret: string }) => {
    const spinner = ora('检查ARIA2连接...').start();

    try {
      const aria2 = new Aria2Client(options.rpc, options.secret);
      const version = await aria2.getVersion();
      const stat = await aria2.getGlobalStat();
      const active = await aria2.tellActive();
      const waiting = await aria2.tellWaiting(0, 10);
      const stopped = await aria2.tellStopped(0, 10);

      spinner.succeed('ARIA2 连接成功');
      console.log();
      console.log(chalk.cyan('版本信息:'));
      console.log(`  版本: ${version.version}`);
      console.log(`  支持特性: ${version.enabledFeatures?.join(', ') || 'N/A'}`);
      console.log();
      console.log(chalk.cyan('全局状态:'));
      console.log(`  下载速度: ${formatSize(stat.downloadSpeed || 0)}/s`);
      console.log(`  上传速度: ${formatSize(stat.uploadSpeed || 0)}/s`);
      console.log(`  活动任务: ${stat.numActive}`);
      console.log(`  等待任务: ${stat.numWaiting}`);
      console.log(`  已停止任务: ${stat.numStoppedTotal}`);
      console.log();
      console.log(chalk.cyan(`活动任务 (${active.length}):`));
      active.forEach(task => {
        console.log(`  - ${task.files?.[0]?.path?.split('/').pop() || task.gid}`);
        console.log(`    状态: ${task.status} | 速度: ${formatSize(task.downloadSpeed || 0)}/s`);
      });
    } catch (err: any) {
      spinner.fail('ARIA2 连接失败');
      console.error(chalk.red(err.message));
      console.log(chalk.yellow('\n请确保ARIA2已启动并开启JSON-RPC服务。'));
      console.log(chalk.yellow('启动命令: aria2c --enable-rpc --rpc-listen-all=true --rpc-allow-origin-all'));
      process.exit(1);
    }
  });

program.addHelpText('after', `

示例:
  $ novel-dl search "斗破苍穹"
  $ novel-dl download <小说ID> --source zhuishushenqi --output ./downloads
  $ novel-dl download <小说ID> --aria2 --aria2-rpc http://localhost:6800/jsonrpc
  $ novel-dl sources
  $ novel-dl aria2-status
`);

function progressBar(percent: number, width: number): string {
  const filled = Math.floor((percent / 100) * width);
  const empty = width - filled;
  return '[' + '='.repeat(filled) + ' '.repeat(empty) + ']';
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

program.parseAsync(process.argv).catch(err => {
  console.error(chalk.red('错误:'), err);
  process.exit(1);
});
