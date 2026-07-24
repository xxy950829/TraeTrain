import { spawn, execSync, exec } from 'child_process';
import * as net from 'net';
import { CdpEngine, waitCdpReady } from './core/cdpEngine';
import { ThemeEngine } from './core/themeEngine';
import { SkinManager } from './core/skinManager';
import { startWebPanel } from './ui/webServer';
import { createTray } from './ui/tray';
import { loadConfig, ensureDirs } from './utils/fileUtils';
import {
  CDP_PORT_CANDIDATES,
  CDP_READY_TIMEOUT_MS,
  WEB_PANEL_PORT,
  CDP_HOST,
} from './models/constants';

function isPortFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.listen(port, CDP_HOST, () => srv.close(() => resolve(true)));
  });
}

async function findFreePort(candidates: number[]): Promise<number> {
  for (const p of candidates) {
    if (await isPortFree(p)) return p;
  }
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.listen(0, CDP_HOST, () => {
      const addr = srv.address() as net.AddressInfo;
      srv.close(() => resolve(addr.port));
    });
  });
}

/** Trae Work 是 Electron 单实例应用。已有实例若未带 CDP 启动，新实例会被转发后退出。
 *  为了让一键启动能稳定注入皮肤，spawn 前先杀掉所有已有 TRAE SOLO CN.exe。
 *  这是换肤工具的预期行为（用户主动点启动即同意重启 Trae Work 以启用 CDP）。 */
function killExistingTraeWork(): void {
  if (process.platform !== 'win32') return;
  try {
    const out = execSync('tasklist /FI "IMAGENAME eq TRAE SOLO CN.exe" /NH', {
      encoding: 'utf8',
      windowsHide: true,
    });
    if (out.toLowerCase().includes('trae solo cn.exe')) {
      console.log('检测到已运行的 Trae Work（无 CDP 参数），正在关闭以启用换肤注入…');
      try {
        execSync('taskkill /F /IM "TRAE SOLO CN.exe" /T', {
          encoding: 'utf8',
          windowsHide: true,
        });
      } catch {
        /* taskkill 返回非零也算正常（部分子进程已退） */
      }
      // 等进程彻底退出、单实例锁释放
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      void wait(800);
    }
  } catch {
    /* tasklist 失败时忽略，照常启动 */
  }
}

async function main(): Promise<void> {
  await ensureDirs();
  const config = await loadConfig();

  const cdpPort = await findFreePort(CDP_PORT_CANDIDATES);
  console.log(`启动 Trae Work，CDP 端口: ${cdpPort}`);

  // 关键：清除 ELECTRON_RUN_AS_NODE。若从 Electron 系终端（VS Code/WorkBuddy 等）启动，
  // 该变量会让 Trae Work 退化为纯 Node 进程，拒绝 --remote-debugging-port 并以 code=9 退出
  const childEnv = { ...process.env };
  delete childEnv.ELECTRON_RUN_AS_NODE;

  // 先杀掉已有 Trae Work（见函数注释），避免单实例转发导致新进程立即退出
  killExistingTraeWork();
  await new Promise((r) => setTimeout(r, 800));

  const child = spawn(config.traeWorkExe, [`--remote-debugging-port=${cdpPort}`], {
    windowsHide: false,
    env: childEnv,
  });
  child.on('exit', (code) => {
    console.log(`Trae Work 已退出 (code=${code})，Trae Skin 随之退出`);
    process.exit(0);
  });
  child.on('error', (e) => {
    console.error('启动 Trae Work 失败:', e.message);
    process.exit(1);
  });

  const ready = await waitCdpReady(cdpPort, CDP_READY_TIMEOUT_MS);
  if (!ready) {
    console.error('等待 CDP 就绪超时，请确认 Trae Work 安装路径正确且已正常运行');
    process.exit(1);
  }

  const cdp = new CdpEngine();
  await cdp.connect(cdpPort);
  const theme = new ThemeEngine(cdp);
  const manager = new SkinManager(cdp, theme, config);
  await manager.refresh();

  if (manager.currentSkinId) {
    try {
      await manager.applySkin(manager.currentSkinId);
    } catch (e) {
      console.warn('恢复上次皮肤失败:', (e as Error).message);
    }
  }

  const webPort = config.webPanelPort || WEB_PANEL_PORT;
  startWebPanel(manager, webPort);
  await createTray(manager, webPort);

  // 一键启动的核心体验：自动在默认浏览器打开 Web 皮肤面板，
  // 让用户看到 9 套皮肤的真实预览图并能一键切换（托盘在 Windows 经常被忽略）
  setTimeout(() => {
    const url = `http://localhost:${webPort}`;
    console.log(`打开皮肤面板: ${url}`);
    if (process.platform === 'win32') {
      exec(`start "" "${url}"`);
    } else if (process.platform === 'darwin') {
      exec(`open "${url}"`);
    } else {
      exec(`xdg-open "${url}"`);
    }
  }, 600);

  console.log('Trae Skin 已就绪：托盘 + Web 面板已启动');

  process.on('SIGINT', async () => {
    await cdp.disconnect();
    try { child.kill(); } catch { /* ignore */ }
    process.exit(0);
  });
  process.on('SIGTERM', async () => {
    await cdp.disconnect();
    try { child.kill(); } catch { /* ignore */ }
    process.exit(0);
  });
}

main().catch((e) => {
  console.error('启动失败:', e);
  process.exit(1);
});
