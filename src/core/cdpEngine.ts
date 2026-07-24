import { connectCdp, isCdpReady } from '../utils/cdpClient';
import {
  INJECTED_STYLE_ID,
  CDP_CONNECT_RETRY,
  CDP_CONNECT_INTERVAL_MS,
} from '../models/constants';

export class CdpEngine {
  private client: any = null;
  private port = 0;
  private injected = false;

  get connected(): boolean {
    return !!this.client;
  }

  get currentPort(): number {
    return this.port;
  }

  async connect(port: number, retries = CDP_CONNECT_RETRY): Promise<void> {
    this.port = port;
    let lastErr: unknown;
    for (let i = 0; i < retries; i++) {
      try {
        const client = await connectCdp(port);
        await client.Runtime.enable();
        this.client = client;
        console.log(`CDP 已连接 (port=${port})`);
        return;
      } catch (err) {
        lastErr = err;
        console.warn(`CDP 连接失败 (${i + 1}/${retries}): ${(err as Error).message}`);
        if (i < retries - 1) await sleep(CDP_CONNECT_INTERVAL_MS);
      }
    }
    throw new Error(`CDP 连接失败（已重试 ${retries} 次）: ${(lastErr as Error)?.message}`);
  }

  async injectCss(css: string): Promise<void> {
    this.ensureConnected();
    const expr = `(() => {
  const id = ${JSON.stringify(INJECTED_STYLE_ID)};
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('style');
    el.id = id;
    document.head.appendChild(el);
  }
  el.textContent = ${JSON.stringify(css)};
  return 'ok';
})()`;
    await this.evaluate(expr);
    this.injected = true;
  }

  async removeCss(): Promise<void> {
    if (!this.client || !this.injected) return;
    const expr = `(() => {
  const el = document.getElementById(${JSON.stringify(INJECTED_STYLE_ID)});
  if (el) el.remove();
  return 'ok';
})()`;
    try {
      await this.evaluate(expr);
    } finally {
      this.injected = false;
    }
  }

  async updateCss(css: string): Promise<void> {
    await this.injectCss(css);
  }

  async evaluate(expression: string, returnByValue = true): Promise<any> {
    this.ensureConnected();
    const { result } = await this.client.Runtime.evaluate({ expression, returnByValue });
    return returnByValue ? result.value : result;
  }

  async executeCommand(expression: string): Promise<any> {
    return this.evaluate(expression);
  }

  async disconnect(): Promise<void> {
    try {
      if (this.injected) await this.removeCss();
    } catch {
      /* ignore */
    }
    if (this.client) {
      try {
        await this.client.close();
      } catch {
        /* ignore */
      }
      this.client = null;
    }
    this.injected = false;
    console.log('CDP 已断开，注入的皮肤已移除');
  }

  private ensureConnected(): void {
    if (!this.client) throw new Error('CDP 尚未连接，请先调用 connect()');
  }
}

export async function waitCdpReady(port: number, timeoutMs: number): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isCdpReady(port)) return true;
    await sleep(500);
  }
  return false;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
