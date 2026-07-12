import axios, { AxiosInstance } from 'axios';

export class Aria2Client {
  private client: AxiosInstance;
  private rpcUrl: string;
  private secret: string;
  private idCounter: number;

  constructor(rpcUrl: string = 'http://localhost:6800/jsonrpc', secret: string = '') {
    this.rpcUrl = rpcUrl;
    this.secret = secret;
    this.idCounter = 0;
    this.client = axios.create({
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  private async call(method: string, params: any[] = []): Promise<any> {
    const id = ++this.idCounter;
    const authParams = this.secret ? [`token:${this.secret}`, ...params] : params;

    const response = await this.client.post(this.rpcUrl, {
      jsonrpc: '2.0',
      method: `aria2.${method}`,
      params: authParams,
      id,
    });

    if (response.data.error) {
      throw new Error(`ARIA2 RPC Error: ${response.data.error.message} (code: ${response.data.error.code})`);
    }

    return response.data.result;
  }

  async addUri(
    uris: string[],
    options: {
      dir?: string;
      out?: string;
      referer?: string;
      userAgent?: string;
      header?: string[];
      [key: string]: any;
    } = {}
  ): Promise<string> {
    const filteredOptions: Record<string, any> = {};
    for (const [key, value] of Object.entries(options)) {
      if (value !== undefined && value !== null && value !== '') {
        filteredOptions[key] = value;
      }
    }
    return this.call('addUri', [uris, filteredOptions]);
  }

  async tellStatus(gid: string): Promise<any> {
    return this.call('tellStatus', [gid]);
  }

  async tellWaiting(offset: number = 0, num: number = 100): Promise<any[]> {
    return this.call('tellWaiting', [offset, num]);
  }

  async tellActive(): Promise<any[]> {
    return this.call('tellActive', []);
  }

  async tellStopped(offset: number = 0, num: number = 100): Promise<any[]> {
    return this.call('tellStopped', [offset, num]);
  }

  async pause(gid: string): Promise<string> {
    return this.call('pause', [gid]);
  }

  async unpause(gid: string): Promise<string> {
    return this.call('unpause', [gid]);
  }

  async remove(gid: string): Promise<string> {
    return this.call('remove', [gid]);
  }

  async forceRemove(gid: string): Promise<string> {
    return this.call('forceRemove', [gid]);
  }

  async getGlobalStat(): Promise<any> {
    return this.call('getGlobalStat', []);
  }

  async getVersion(): Promise<any> {
    return this.call('getVersion', []);
  }

  async shutdown(): Promise<string> {
    return this.call('shutdown', []);
  }

  async isRunning(): Promise<boolean> {
    try {
      await this.getVersion();
      return true;
    } catch {
      return false;
    }
  }

  async waitForComplete(gid: string, pollInterval: number = 1000): Promise<any> {
    while (true) {
      const status = await this.tellStatus(gid);
      if (status.status === 'complete') {
        return status;
      }
      if (status.status === 'error') {
        throw new Error(`Download failed: ${status.errorMessage || 'Unknown error'}`);
      }
      if (status.status === 'removed') {
        throw new Error('Download was removed');
      }
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }
  }
}
