const CDP = require('chrome-remote-interface');
(async () => {
  const list = await (await fetch('http://127.0.0.1:9225/json')).json();
  const t = list.filter((x) => x.type === 'page')[0];
  const c = await CDP({ target: t.webSocketDebuggerUrl, port: 9225 });

  // 直接通过 Runtime 执行极端调试：body 纯蓝色背景，所有 div 透明
  const expr = `(() => {
    // 1. body 设纯蓝色（强烈对比）
    document.body.style.background = '#0066ff !important';
    document.body.style.backgroundColor = '#0066ff !important';
    
    // 2. 根容器纯蓝色
    const root = document.querySelector('#solo-lite-root');
    if (root) {
      root.style.background = '#0066ff !important';
      root.style.backgroundColor = '#0066ff !important';
    }
    
    // 3. 所有子元素设红色半透明边框，便于定位层级
    const all = document.querySelectorAll('div');
    let count = 0;
    for (const el of all) {
      el.style.backgroundColor = 'rgba(255, 0, 0, 0.1) !important';
      el.style.border = '1px solid rgba(255, 0, 0, 0.2)';
      count++;
    }
    
    // 4. 看有多少个直接子元素
    const children = root ? Array.from(root.children).map(x => x.className || x.tagName).slice(0, 15) : [];
    
    return { totalDivs: count, rootChildren: children };
  })()`;
  
  const { result } = await c.Runtime.evaluate({ expression: expr, returnByValue: true });
  console.log('已应用纯蓝背景调试');
  console.log(JSON.stringify(result.value, null, 2));

  await new Promise(r => setTimeout(r, 1200));
  const { data } = await c.Page.captureScreenshot({ format: 'png', fromSurface: true });
  require('fs').writeFileSync(require('path').join(__dirname, '..', 'debug-blue-bg.png'), Buffer.from(data, 'base64'));
  console.log('DEBUG SCREENSHOT SAVED');
  await c.close();
})().catch(e => { console.error(e.message); process.exit(1); });
