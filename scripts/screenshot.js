const CDP = require('chrome-remote-interface');
const fs = require('fs');
const path = require('path');

(async () => {
  const list = await (await fetch('http://127.0.0.1:9225/json')).json();
  const t = list.filter((x) => x.type === 'page')[0];
  const c = await CDP({ target: t.webSocketDebuggerUrl, port: 9225 });
  
  // 先验证注入
  const expr = "(() => { const el = document.getElementById('trae-skin-shell-css'); if (!el) return 'NO_STYLE'; return 'CSS_LEN=' + el.textContent.length + ' | HAS_PETALS=' + el.textContent.includes('petals-fall') + ' | HAS_SOLO=' + el.textContent.includes('solo-lite'); })()";
  const { result } = await c.Runtime.evaluate({ expression: expr, returnByValue: true });
  console.log(result.value);
  
  // 截图
  await c.Page.bringToFront();
  await new Promise(r => setTimeout(r, 1000));
  const { data } = await c.Page.captureScreenshot({ format: 'png', fromSurface: true });
  const outPath = path.join(__dirname, '..', 'pink-theme-preview.png');
  fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  console.log('SAVED:', outPath);
  await c.close();
})().catch(e => { console.error(e.message); process.exit(1); });
