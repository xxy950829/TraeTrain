/* 全链路监控：spawn -> 轮询 page url -> 早期 evaluate -> 记录渲染进程生死时刻 */
const fs = require('fs');
const { spawn } = require('child_process');
const OUT = __dirname + '/watchdog.log';
const log = (...a) => fs.appendFileSync(OUT, new Date().toISOString().slice(11, 19) + ' ' + a.map(x => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ') + '\n');
fs.writeFileSync(OUT, '=== watchdog test ===\n');
process.on('uncaughtException', (e) => log('UNCAUGHT', e.message));
process.on('unhandledRejection', (e) => log('UNHANDLED', e && e.message));

(async () => {
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn('D:\\LeStoreDownload\\TRAEWork\\TRAE SOLO CN.exe', ['--remote-debugging-port=9223'], {
    detached: true, stdio: 'ignore', env, windowsHide: false,
  });
  child.unref();
  log('spawned pid', child.pid);
  child.on('exit', (c) => log('TRAE EXIT code', c));

  const CDP = require('chrome-remote-interface');
  let client = null;
  let evaluated = false;
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    const t = i * 3 + 3;
    try {
      const list = await (await fetch('http://127.0.0.1:9223/json')).json();
      const page = list.find((x) => x.type === 'page');
      log(`t+${t}s page url:`, page ? (page.url || '(empty)').slice(0, 70) : 'NO PAGE');
      if (page && page.url && !evaluated) {
        evaluated = true;
        try {
          client = await CDP({ target: page.webSocketDebuggerUrl, host: '127.0.0.1', port: 9223 });
          log(`t+${t}s ws connected, evaluating...`);
          const r = await Promise.race([
            client.Runtime.evaluate({ expression: 'document.body ? document.body.className : "no-body"', returnByValue: true }),
            new Promise((_, rej) => setTimeout(() => rej(new Error('eval-timeout')), 10000)),
          ]);
          log(`t+${t}s EVAL OK:`, r.result && r.result.value);
        } catch (e) {
          log(`t+${t}s EVAL FAIL:`, e.message);
        }
      }
      if (evaluated && client) {
        // 后续每轮做一次轻量 evaluate 探测活性
        try {
          const r = await Promise.race([
            client.Runtime.evaluate({ expression: '1', returnByValue: true }),
            new Promise((_, rej) => setTimeout(() => rej(new Error('probe-timeout')), 5000)),
          ]);
          log(`t+${t}s probe ok`);
        } catch (e) {
          log(`t+${t}s probe FAIL:`, e.message);
        }
      }
    } catch (e) {
      log(`t+${t}s fetch fail:`, e.cause ? e.cause.code : e.message);
    }
  }
  log('watch end');
  setTimeout(() => process.exit(0), 300);
})().catch((e) => { log('CATCH', e.message); setTimeout(() => process.exit(1), 500); });
