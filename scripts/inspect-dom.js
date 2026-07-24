const CDP = require('chrome-remote-interface');

(async () => {
  const list = await (await fetch('http://127.0.0.1:9225/json')).json();
  const t = list.filter((x) => x.type === 'page')[0];
  const c = await CDP({ target: t.webSocketDebuggerUrl, port: 9225 });

  // 查找主要容器类名
  const expr = `(() => {
    const selectors = [];
    // 侧边栏/活动栏/面板/标题栏
    const targets = ['sidebar', 'activitybar', 'panel', 'titlebar', 'workbench', 'editor'];
    for (const t of targets) {
      const el = document.querySelector('.' + t) || document.querySelector('[id*=' + t + ']') || document.querySelector('[class*=' + t + ']');
      if (el) selectors.push(t + ' -> ' + (el.className || el.id || '?'));
    }
    // body 第一层子元素
    const top = Array.from(document.body.children).map(x => x.className || x.tagName).filter(Boolean).slice(0,10);
    return { topLevelChildren: top, knownContainers: selectors };
  })()`;
  const { result } = await c.Runtime.evaluate({ expression: expr, returnByValue: true });
  console.log(JSON.stringify(result.value, null, 2));
  await c.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
