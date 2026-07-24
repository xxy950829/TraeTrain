/* 端到端闭环：切换 -> 验证 DOM 变化 -> 还原 -> 验证移除 */
import { listPageTargets, pickWorkbenchTarget } from '../src/utils/cdpClient';

async function applySkin(id: string): Promise<any> {
  const res = await fetch('http://localhost:9999/api/apply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  });
  return res.json();
}

async function restore(): Promise<any> {
  const res = await fetch('http://localhost:9999/api/restore', { method: 'POST' });
  return res.json();
}

async function evalInDom(expr: string): Promise<any> {
  const CDP: any = require('chrome-remote-interface');
  const targets = await listPageTargets(9223);
  const tgt = pickWorkbenchTarget(targets)!;
  const client = await CDP({ target: tgt.webSocketDebuggerUrl, host: '127.0.0.1', port: 9223 });
  await client.Runtime.enable();
  const r = await client.Runtime.evaluate({ expression: expr, returnByValue: true });
  await client.close();
  return r.result.value;
}

let pass = 0, fail = 0;
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) { console.log(`  \u2713 ${name}`); pass++; }
  else { console.log(`  \u2717 ${name} ${detail}`); fail++; }
}

async function main() {
  console.log('\n[切换到 hashimoto-arina]');
  const r1 = await applySkin('hashimoto-arina');
  check('API 返回 ok', r1.ok === true, JSON.stringify(r1));
  await new Promise((r) => setTimeout(r, 500));

  const cssLen = await evalInDom("(() => { const el = document.getElementById('trae-skin-shell-css'); return el ? el.textContent.length : -1; })()");
  check('注入 style 仍存在且非空', cssLen > 0, `len=${cssLen}`);

  const hasPetals = await evalInDom("(() => { const el = document.getElementById('trae-skin-shell-css'); return el ? el.textContent.includes('trae-skin-petals-fall') : false; })()");
  check('DOM 中出现飘落花瓣 keyframes', hasPetals === true);

  const bgColor = await evalInDom("(() => { const el = document.getElementById('solo-lite-root'); if(!el) return ''; const s = getComputedStyle(el).backgroundImage; return s.slice(0,30); })()");
  check('根容器背景已切换（含 data URI）', bgColor.includes('data:image'), `bg=${bgColor}`);

  console.log('\n[还原原始外观]');
  const r2 = await restore();
  check('API 返回 ok', r2.ok === true, JSON.stringify(r2));
  await new Promise((r) => setTimeout(r, 500));

  const cssLen2 = await evalInDom("(() => { const el = document.getElementById('trae-skin-shell-css'); return el ? el.textContent.length : -1; })()");
  check('还原后注入 style 被移除', cssLen2 === -1, `len=${cssLen2}`);

  const current = await (await fetch('http://localhost:9999/api/skins')).json();
  check('配置 current 为空', current.current === null || current.current === undefined, `current=${current.current}`);

  console.log('\n[重新应用 deep-ocean 恢复原状态]');
  const r3 = await applySkin('deep-ocean');
  check('重新应用 deep-ocean', r3.ok === true);

  console.log(`\n==============================`);
  console.log(`  通过: ${pass}  失败: ${fail}`);
  console.log(`==============================`);
  process.exit(fail > 0 ? 1 : 0);
}
main().catch((e) => { console.error('ERR', e.message); process.exit(1); });
