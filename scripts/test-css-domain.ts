/* 验证 CSS 域注入是否可绕过安全软件对 Runtime.evaluate 的拦截 */
import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const LOG = path.join(__dirname, 'css-domain-test.log');
const log = (...a: any[]) => fs.appendFileSync(LOG, new Date().toISOString().slice(11, 19) + ' ' + a.join(' ') + '\n');

async function main(): Promise<void> {
  fs.writeFileSync(LOG, '=== CSS domain test ===\n');
  const env = { ...process.env } as any;
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn('D:\\LeStoreDownload\\TRAEWork\\TRAE SOLO CN.exe', ['--remote-debugging-port=9223'], {
    detached: true, stdio: 'ignore', env, windowsHide: false,
  });
  child.unref();
  log('spawned', String(child.pid));

  // 等 CDP 就绪
  let page: any = null;
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    try {
      const list = (await (await fetch('http://127.0.0.1:9223/json')).json()) as any[];
      const p = list.find((x) => x.type === 'page' && x.url);
      if (p) { page = p; log(`t+${i}s page ready:`, p.url.slice(0, 60)); break; }
    } catch { /* retry */ }
  }
  if (!page) { log('no page, abort'); process.exit(1); }

  await new Promise((r) => setTimeout(r, 5000)); // 等渲染稳定
  const CDP: any = require('chrome-remote-interface');
  const c = await CDP({ target: page.webSocketDebuggerUrl, host: '127.0.0.1', port: 9223 });
  log('ws connected');

  try {
    await c.CSS.enable();
    log('CSS.enable OK');
    const { styleSheetId } = await c.CSS.addStyleSheet({
      source: '#solo-lite-root, body.solo-lite { background: linear-gradient(135deg, #ff9a9e, #fad0c4) !important; }\n.solo-lite-chat-panel-container, .solo-lite-main-area { background: rgba(255,255,255,0.5) !important; backdrop-filter: blur(10px) !important; }',
    });
    log('CSS.addStyleSheet OK id=', styleSheetId);
    await new Promise((r) => setTimeout(r, 1200));
    const shot = await c.Page.captureScreenshot({ format: 'png' });
    fs.writeFileSync(path.join(__dirname, 'css-domain-shot.png'), Buffer.from(shot.data, 'base64'));
    log('screenshot saved');
  } catch (e: any) {
    log('CSS domain FAIL:', e.message);
  }
  try { await c.close(); } catch { /* ignore */ }
  log('done');
  setTimeout(() => process.exit(0), 300);
}

main().catch((e) => { log('CATCH', e.message); setTimeout(() => process.exit(1), 500); });
