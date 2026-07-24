import { CDP_HOST, WORKBENCH_URL_KEYWORDS } from '../models/constants';

const CDP: any = require('chrome-remote-interface');

export interface CdpTarget {
  id: string;
  type: string;
  url: string;
  title: string;
  webSocketDebuggerUrl: string;
}

export async function getCdpVersion(port: number, host = CDP_HOST): Promise<any> {
  const res = await fetch(`http://${host}:${port}/json/version`);
  if (!res.ok) throw new Error(`CDP version 请求失败: HTTP ${res.status}`);
  return res.json();
}

export async function isCdpReady(port: number, host = CDP_HOST): Promise<boolean> {
  try {
    await getCdpVersion(port, host);
    return true;
  } catch {
    return false;
  }
}

export async function listPageTargets(port: number, host = CDP_HOST): Promise<CdpTarget[]> {
  const res = await fetch(`http://${host}:${port}/json`);
  if (!res.ok) throw new Error(`CDP /json 请求失败: HTTP ${res.status}`);
  const list = (await res.json()) as CdpTarget[];
  return list.filter((t) => t.type === 'page' && t.webSocketDebuggerUrl);
}

export function pickWorkbenchTarget(targets: CdpTarget[]): CdpTarget | undefined {
  for (const t of targets) {
    const url = (t.url || '').toLowerCase();
    if (WORKBENCH_URL_KEYWORDS.some((k) => url.includes(k))) return t;
  }
  return targets[0];
}

export async function connectCdp(port: number, host = CDP_HOST): Promise<any> {
  const targets = await listPageTargets(port, host);
  const target = pickWorkbenchTarget(targets);
  if (!target) throw new Error('未找到可用的 CDP 页面目标');
  const client = await CDP({ target: target.webSocketDebuggerUrl, host, port });
  return client;
}
