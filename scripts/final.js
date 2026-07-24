const CDP = require('chrome-remote-interface');
(async () => {
  const list = await (await fetch('http://127.0.0.1:9225/json')).json();
  const t = list.filter((x) => x.type === 'page')[0];
  const c = await CDP({ target: t.webSocketDebuggerUrl, port: 9225 });

  // 重置刚才蓝色调试的覆盖
  const resetExpr = `document.body.style = ''; const root = document.querySelector('#solo-lite-root'); if (root) root.style = '';`;
  await c.Runtime.evaluate({ expression: resetExpr, returnByValue: true });

  // 检查中间层的背景样式
  const expr = `(() => {
    const root = document.querySelector('#solo-lite-root');
    const divs = root ? Array.from(root.querySelectorAll(':scope > div')) : [];
    return divs.map((d, i) => ({
      index: i,
      class: d.className,
      bg: getComputedStyle(d).backgroundColor,
      hasFilter: getComputedStyle(d).backdropFilter,
    }));
  })()`;
  const { result } = await c.Runtime.evaluate({ expression: expr, returnByValue: true });
  console.log('=== #solo-lite-root 下的 2 个关键中间层 ===');
  console.log(JSON.stringify(result.value, null, 2));

  // 截图
  await new Promise(r => setTimeout(r, 800));
  const { data } = await c.Page.captureScreenshot({ format: 'png', fromSurface: true });
  require('fs').writeFileSync(require('path').join(__dirname, '..', 'pink-theme-final.png'), Buffer.from(data, 'base64'));
  console.log('FINAL SCREENSHOT SAVED');
  await c.close();
})().catch(e => { console.error(e.message); process.exit(1); });
