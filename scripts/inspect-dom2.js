const CDP = require('chrome-remote-interface');

(async () => {
  const list = await (await fetch('http://127.0.0.1:9225/json')).json();
  const t = list.filter((x) => x.type === 'page')[0];
  const c = await CDP({ target: t.webSocketDebuggerUrl, port: 9225 });

  // 深度查询主要容器
  const expr = `(() => {
    const result = {};
    
    // body 内第一个大 div
    const rootDiv = document.body.querySelector('div');
    if (rootDiv) {
      result.rootDivClass = rootDiv.className;
      result.rootChildClasses = Array.from(rootDiv.children).slice(0, 8).map(x => x.className || x.tagName).filter(Boolean);
    }
    
    // 所有类名包含关键词的元素
    const keywords = ['workbench', 'sidebar', 'activity', 'titlebar', 'panel', 'statusbar', 'editor', 'auxiliary'];
    for (const kw of keywords) {
      const found = Array.from(document.querySelectorAll('[class*=' + kw + ']')).map(x => x.className).filter(Boolean).slice(0, 3);
      if (found.length) result[kw] = found;
    }
    
    // 背景容器
    const ids = ['workbench.parts.container', 'workbench', 'workbench.main.container'];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) result['id_' + id] = el.className;
    }
    
    return result;
  })()`;
  const { result } = await c.Runtime.evaluate({ expression: expr, returnByValue: true });
  console.log(JSON.stringify(result.value, null, 2));
  await c.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
