const { spawn } = require('child_process');
const exe = 'D:\\LeStoreDownload\\TRAEWork\\TRAE SOLO CN.exe';
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(exe, ['--remote-debugging-port=9223'], {
  windowsHide: false,
  detached: true,
  stdio: 'ignore',
  env,
});
child.unref();
console.log('spawned pid=', child.pid);
setTimeout(async () => {
  try {
    const r = await fetch('http://127.0.0.1:9223/json/version');
    console.log('CDP ready:', (await r.text()).slice(0, 100));
  } catch (e) {
    console.log('CDP not ready yet');
  }
  process.exit(0);
}, 12000);
