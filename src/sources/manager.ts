import { NovelSource, AudiobookSource, RankDefinition, RankItem } from '../types';
import { ZhuishushenqiSource } from './zhuishushenqi';
import { QimaoSource } from './qimao';
import { XimalayaSource } from './ximalaya';
import { FanqieCTSource } from './fanqie_ct';
import { FanqieSource } from './fanqie';
import { BiqugeSource } from './biquge';
import { QidianSource } from './qidian';

export class SourceManager {
  private sources: Map<string, NovelSource> = new Map();

  constructor() {
    this.register(new ZhuishushenqiSource());
    this.register(new BiqugeSource());
    this.register(new FanqieSource());
    this.register(new QidianSource());
  }

  /**
   * 注册七猫小说源（需要 API key）
   */
  registerQimao(apiKey: string): QimaoSource {
    const source = new QimaoSource(apiKey);
    this.register(source);
    return source;
  }

  /**
   * 注册喜马拉雅听书源（需要 API key）
   */
  registerXimalaya(apiKey: string): XimalayaSource {
    const source = new XimalayaSource(apiKey);
    this.register(source);
    return source;
  }

  /**
   * 注册番茄畅听源（需要 API key）
   */
  registerFanqieCT(apiKey: string): FanqieCTSource {
    const source = new FanqieCTSource(apiKey);
    this.register(source);
    return source;
  }

  register(source: NovelSource): void {
    this.sources.set(source.id, source);
  }

  get(id: string): NovelSource | undefined {
    return this.sources.get(id);
  }

  list(): NovelSource[] {
    return Array.from(this.sources.values());
  }

  async search(keyword: string, sourceId?: string): Promise<Map<string, any[]>> {
    const results = new Map<string, any[]>();
    const sources = sourceId
      ? [this.sources.get(sourceId)].filter(Boolean) as NovelSource[]
      : this.list();

    for (const source of sources) {
      try {
        const items = await source.search(keyword);
        if (items.length > 0) {
          results.set(source.id, items);
        }
      } catch (err) {
        console.warn(`[${source.name}] search failed:`, err);
      }
    }

    return results;
  }

  /** 获取所有可用榜单列表 */
  getRankList(): RankDefinition[] {
    const all: RankDefinition[] = [];
    for (const source of this.sources.values()) {
      if (source.getRankList) {
        all.push(...source.getRankList());
      }
    }
    return all;
  }

  /** 获取指定榜单数据 */
  async getRank(rankId: string, sourceId: string): Promise<RankItem[]> {
    const source = this.sources.get(sourceId);
    if (!source || !source.getRank) {
      return [];
    }
    return source.getRank(rankId);
  }
}

export const sourceManager = new SourceManager();
