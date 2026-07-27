import { exec } from 'child_process';

/**
 * 以桌面应用窗口形式打开皮肤面板。
 * Windows 优先 Edge --app 模式（无地址栏/标签页、独立窗口与任务栏图标），
 * Edge 不可用时回退 Chrome --app，再回退系统默认浏览器，保证面板始终可打开。
 */
export function openPanelWindow(url: string): void {
  if (process.platform === 'win32') {
    const appArgs = `--app=${url} --window-size=1100,760`;
    exec(`start "" msedge ${appArgs}`, (err) => {
      if (!err) return;
      exec(`start "" chrome ${appArgs}`, (err2) => {
        if (!err2) return;
        exec(`start "" "${url}"`);
      });
    });
  } else if (process.platform === 'darwin') {
    exec(`open "${url}"`);
  } else {
    exec(`xdg-open "${url}"`);
  }
}
