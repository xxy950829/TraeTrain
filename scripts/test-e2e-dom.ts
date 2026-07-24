/* 端到端：验证 CDP 注入是否真实生效 */
import { listPageTargets, pickWorkbenchTarget } from '../src/utils/cdpClient';

async function main() {
  const CDP: any = require('chrome-remote-interface');
  const targets = await listPageTargets(9223);
  console.log('页面目标数:', targets.length);
  for (const t of targets.slice(0, 6)) {
    console.log(' -', t.type, '|', (t.title || '').slice(0, 30), '|', (t.url || '').slice(0, 60));
  }
  const tgt = pickWorkbenchTarget(targets);
  console.log('选中目标:', tgt ? tgt.url.slice(0, 80) : 'NONE');

  const client = await CDP({ target: tgt.webSocketDebuggerUrl, host: '127.0.0.1', port: 9223 });
  await client.Runtime.enable();

  const checks: Array<[string, string]> = [
    ['注入 style 标签长度', "(() => { const el = document.getElementById('trae-skin-shell-css'); return el ? el.textContent.length : -1; })()"],
    ['#solo-lite-root 是否存在', "(() => { const el = document.getElementById('solo-lite-root'); return el ? 'exists' : 'missing'; })()"],
    ['body.solo-lite class', "(() => document.body.className.includes('solo-lite') ? 'has-class' : 'no-class')()"],
    ['#solo-lite-root 背景 computed', "(() => { const el = document.getElementById('solo-lite-root'); if(!el) return 'no-el'; return getComputedStyle(el).backgroundImage.slice(0,40); })()"],
    ['中间层 div 透明度', "(() => { const el = document.querySelector('#solo-lite-root > div'); if(!el) return 'no-el'; return getComputedStyle(el).backdropFilter; })()"],
  ];

  for (const [name, expr] of checks) {
    const r = await client.Runtime.evaluate({ expression: expr, returnByValue: true });
    console.log(`  ${name}: ${JSON.stringify(r.result.value)}`);
  }

  await client.close();
  process.exit(0);
}
main().catch((e) => { console.error('ERR', e.message); process.exit(1); });
