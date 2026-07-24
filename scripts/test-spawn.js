const { spawn } = require('child_process');
const exe = 'D:\\LeStoreDownload\\TRAEWork\\TRAE SOLO CN.exe';
const args = process.argv.slice(2);
console.log('spawn args:', JSON.stringify(args));
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(exe, args, { windowsHide: false, env });
child.on('exit', (code, sig) => { console.log('exit code=', code, 'sig=', sig); process.exit(0); });
child.on('error', (e) => { console.log('error:', e.message); process.exit(1); });
let done = false;
const timer = setInterval(async () => {
  if (done) return;
  try {
    const r = await fetch('http://127.0.0.1:9223/json/version');
    console.log('CDP ready:', (await r.text()).slice(0, 150));
    done = true;
    clearInterval(timer);
    // 保持进程，便于后续检查
  } catch (e) { /* not ready */ }
}, 1000);
setTimeout(() => { console.log('TIMEOUT waiting CDP'); process.exit(2); }, 25000);
