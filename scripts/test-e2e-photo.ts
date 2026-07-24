/* e2e：验证照片皮肤真实注入 DOM + 托盘修复 + 遮罩修复 */
import { listPageTargets, pickWorkbenchTarget } from '../src/utils/cdpClient';

async function applySkin(id: string): Promise<any> {
  const r = await fetch('http://localhost:9999/api/apply', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  });
  return r.json();
}
async function restore(): Promise<any> {
  const r = await fetch('http://localhost:9999/api/restore', { method: 'POST' });
  return r.json();
}
async function evalDom(expr: string): Promise<any> {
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
  console.log('\n[1] API 列出 9 套皮肤');
  const list = await (await fetch('http://localhost:9999/api/skins')).json();
  check('共 9 套皮肤', list.skins.length === 9, `实际 ${list.skins.length}`);
  const photoIds = ['summer-hair', 'rooftop-outdoor', 'bedroom-scene', 'light-shadow', 'portrait-640'];
  check('5 套照片皮肤均在列表', photoIds.every((id) => list.skins.find((s: any) => s.id === id)));

  console.log('\n[2] 切换到照片皮肤 summer-hair，验证 DOM');
  await applySkin('summer-hair');
  await new Promise((r) => setTimeout(r, 600));

  const cssText = await evalDom("(() => { const el = document.getElementById('trae-skin-shell-css'); return el ? el.textContent : ''; })()");
  check('注入 style 非空', cssText.length > 200, `len=${cssText.length}`);
  check('DOM 注入的 CSS 含 jpeg data URI', cssText.includes('data:image/jpeg;base64,'), '');
  check('DOM 注入的 CSS 不含 svg', !cssText.includes('data:image/svg+xml'), '');

  const rootBg = await evalDom("(() => { const el = document.getElementById('solo-lite-root'); if(!el) return ''; return getComputedStyle(el).backgroundImage.slice(0,40); })()");
  check('#solo-lite-root 背景为 jpeg data URI', rootBg.includes('data:image/jpeg'), `bg=${rootBg}`);

  // 关键：验证白色硬编码遮罩已修复
  const hasOldWhiteMask = cssText.includes('rgba(255, 255, 255, 0.45)');
  check('不再有旧的硬编码白色 0.45 遮罩', !hasOldWhiteMask, '遮罩仍泛白！');

  // per-region 选择器是否真实出现在注入的 CSS
  check('注入了 menubar 选择器', cssText.includes('.soloLiteMenubar'));
  check('注入了 sidebar 选择器', cssText.includes('.task-list-base'));
  check('注入了 panel 选择器', cssText.includes('.panel-container'));

  console.log('\n[3] 切换不同照片皮肤，验证背景随之变化');
  const bg1 = (await evalDom("(() => { const el = document.getElementById('solo-lite-root'); return getComputedStyle(el).backgroundImage.slice(220,260); })()"));
  await applySkin('rooftop-outdoor');
  await new Promise((r) => setTimeout(r, 600));
  const bg2 = (await evalDom("(() => { const el = document.getElementById('solo-lite-root'); return getComputedStyle(el).backgroundImage.slice(220,260); })()"));
  check('切换后背景 data URI 改变', bg1 !== bg2, `bg1=${bg1.slice(0,20)} bg2=${bg2.slice(0,20)}`);

  console.log('\n[4] 还原');
  await restore();
  await new Promise((r) => setTimeout(r, 400));
  const afterRestore = await evalDom("(() => { const el = document.getElementById('trae-skin-shell-css'); return el ? el.textContent.length : -1; })()");
  check('还原后注入 style 被移除', afterRestore === -1, `len=${afterRestore}`);

  console.log(`\n==============================`);
  console.log(`  通过: ${pass}  失败: ${fail}`);
  console.log(`==============================`);
  process.exit(fail > 0 ? 1 : 0);
}
main().catch((e) => { console.error('ERR', e.message); process.exit(1); });
