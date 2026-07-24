/* CDP 探测：所有输出写文件，捕获一切异常 */
const fs = require('fs');
const OUT = __dirname + '/cdp-ping.log';
function log(...a) {
  fs.appendFileSync(OUT, a.map(x => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ') + '\n');
}
fs.writeFileSync(OUT, '=== start ' + new Date().toISOString() + '\n');
process.on('uncaughtException', (e) => { log('UNCAUGHT', e.message, e.stack); });
process.on('unhandledRejection', (e) => { log('UNHANDLED', e && e.message, e && e.stack); });
process.on('exit', (code) => { log('EXIT code=' + code); });

const CDP = require('chrome-remote-interface');
(async () => {
  log('fetching targets...');
  const list = await (await fetch('http://127.0.0.1:9223/json')).json();
  log('targets:', list.map(t => ({ type: t.type, url: (t.url || '').slice(0, 80) })));
  const t = list.find((x) => x.type === 'page');
  log('connect ws:', t.webSocketDebuggerUrl);
  const c = await CDP({ target: t.webSocketDebuggerUrl, host: '127.0.0.1', port: 9223 });
  log('ws connected');
  c.on('disconnect', () => log('ws DISCONNECT'));
  c.on('error', (e) => log('ws ERROR', e && e.message));
  log('sending Runtime.evaluate 1+1 ...');
  const r = await c.Runtime.evaluate({ expression: '1+1', returnByValue: true });
  log('eval result:', r);
  log('sending location.href ...');
  const r2 = await c.Runtime.evaluate({ expression: 'location.href', returnByValue: true });
  log('href:', r2.result);
  await c.close();
  log('done');
  setTimeout(() => process.exit(0), 300);
})().catch((e) => {
  log('CATCH', e && e.message, e && e.stack);
  setTimeout(() => process.exit(1), 800);
});
