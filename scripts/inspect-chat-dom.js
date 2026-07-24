/* 检查对话区 DOM：找出遮挡背景的不透明容器 */
const CDP = require('chrome-remote-interface');

const EXPR = `(() => {
  const W = window.innerWidth, H = window.innerHeight;
  // 采样点：对话区（右侧大块区域）
  const pts = [];
  for (const fx of [0.45, 0.55, 0.65, 0.75]) {
    for (const fy of [0.15, 0.3, 0.5, 0.7]) pts.push([Math.round(W*fx), Math.round(H*fy)]);
  }
  const seen = new Set();
  const out = [];
  for (const [x, y] of pts) {
    let el = document.elementFromPoint(x, y);
    let depth = 0;
    while (el && el !== document.body && depth < 12) {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const key = el.tagName + '|' + el.className;
      const bgc = cs.backgroundColor;
      const m = bgc.match(/rgba?\\(([^)]+)\\)/);
      const parts = m ? m[1].split(',').map(s => parseFloat(s.trim())) : [];
      const opaque = parts.length >= 3 && (parts[3] === undefined || parts[3] >= 0.95);
      const big = r.width > W * 0.25 && r.height > H * 0.15;
      if (opaque && big && !seen.has(key)) {
        seen.add(key);
        out.push({
          hit: x + ',' + y,
          tag: el.tagName,
          cls: (el.className || '').toString().slice(0, 120),
          id: el.id || '',
          bg: bgc,
          bgImg: cs.backgroundImage.slice(0, 40),
          w: Math.round(r.width), h: Math.round(r.height),
          x: Math.round(r.x), y: Math.round(r.y),
        });
      }
      el = el.parentElement;
      depth++;
    }
  }
  return { size: [W, H], containers: out };
})()`;

(async () => {
  const list = await (await fetch('http://127.0.0.1:9223/json')).json();
  const pages = list.filter((x) => x.type === 'page');
  console.log('pages:', pages.length);
  for (const p of pages) console.log(' -', (p.title || '').slice(0, 40), '|', (p.url || '').slice(0, 80));
  const t = pages.find((p) => /workbench|solo-lite|index\.html|renderer|vscode-file/i.test(p.url)) || pages[0];
  console.log('connecting:', t.webSocketDebuggerUrl);
  const c = await CDP({ target: t.webSocketDebuggerUrl, host: '127.0.0.1', port: 9223 });
  console.log('connected');
  const withTimeout = (p, ms, label) => Promise.race([
    p,
    new Promise((_, rej) => setTimeout(() => rej(new Error(label + ' timeout')), ms)),
  ]);
  await withTimeout(c.Runtime.enable(), 10000, 'Runtime.enable');
  console.log('runtime enabled, evaluating...');
  const { result, exceptionDetails } = await withTimeout(
    c.Runtime.evaluate({ expression: EXPR, returnByValue: true }),
    15000, 'evaluate');
  if (exceptionDetails) console.log('page exception:', JSON.stringify(exceptionDetails).slice(0, 500));
  console.log(JSON.stringify(result.value, null, 2));
  await c.close();
  setTimeout(() => process.exit(0), 300);
})().catch((e) => {
  console.error('ERR', e && e.message);
  if (e && e.stack) console.error(e.stack.slice(0, 500));
  setTimeout(() => process.exit(1), 800);
});
