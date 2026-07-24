const CDP = require('chrome-remote-interface');

(async () => {
  const list = await (await fetch('http://127.0.0.1:9225/json')).json();
  const t = list.filter((x) => x.type === 'page')[0];
  const c = await CDP({ target: t.webSocketDebuggerUrl, port: 9225 });

  // 查询完整 DOM 树结构（简化）
  const expr = `(() => {
    function dumpTree(el, depth=0, maxDepth=5) {
      if (depth >= maxDepth) return '...';
      const tag = el.tagName;
      const cls = el.className ? ('.' + el.className.trim().replace(/\\s+/g, '.')) : '';
      const id = el.id ? ('#' + el.id) : '';
      const prefix = '  '.repeat(depth);
      let result = prefix + tag + id + cls;
      if (el.children.length) {
        result += '\\n' + Array.from(el.children).map(c => dumpTree(c, depth+1, maxDepth)).join('');
      }
      return result;
    }
    return dumpTree(document.body, 0, 6);
  })()`;
  const { result } = await c.Runtime.evaluate({ expression: expr, returnByValue: true });
  console.log(result.value);
  await c.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
