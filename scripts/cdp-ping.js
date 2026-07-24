/* 最小化 CDP 连通性测试 */
const CDP = require('chrome-remote-interface');
(async () => {
  const list = await (await fetch('http://127.0.0.1:9223/json')).json();
  console.log('targets:', JSON.stringify(list.map(t => ({ type: t.type, url: (t.url||'').slice(0,100), title: (t.title||'').slice(0,30) })), null, 1));
  const t = list.find((x) => x.type === 'page');
  const c = await CDP({ target: t.webSocketDebuggerUrl, host: '127.0.0.1', port: 9223 });
  console.log('ws connected');
  c.on('disconnect', () => console.log('!! ws disconnect event'));
  c.on('error', (e) => console.log('!! ws error event', e && e.message));
  const r = await c.Runtime.evaluate({ expression: '1+1', returnByValue: true });
  console.log('eval 1+1 =', JSON.stringify(r));
  const r2 = await c.Runtime.evaluate({ expression: 'location.href', returnByValue: true });
  console.log('href =', JSON.stringify(r2.result));
  const r3 = await c.Runtime.evaluate({ expression: 'document.body ? document.body.className : "no-body"', returnByValue: true });
  console.log('body class =', JSON.stringify(r3.result));
  await c.close();
  setTimeout(() => process.exit(0), 300);
})().catch((e) => {
  console.error('ERR', e && e.message);
  setTimeout(() => process.exit(1), 800);
});
