"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ThemeEngine = void 0;
class ThemeEngine {
    constructor(cdp) {
        this.cdp = cdp;
    }
    /**
     * 通过 CDP 执行 VS Code 主题切换命令。
     * 若运行环境未暴露命令接口，则降级（仅外壳皮肤生效）。
     */
    async applyTheme(skin) {
        const baseTheme = skin.theme?.baseTheme;
        if (!baseTheme)
            return false;
        const expr = `(() => {
  try {
    const target = ${JSON.stringify(baseTheme)};
    const vscode = (window).__vscode_api__ || (window).vscode;
    if (vscode && typeof vscode.postMessage === 'function') {
      vscode.postMessage({ command: 'workbench.action.setColorTheme', data: { id: target } });
      return 'posted';
    }
    if (typeof (window).require === 'function') {
      try {
        const cmds = (window).require('vs/platform/commands/common/commands');
        if (cmds && cmds.CommandsRegistry) {
          return 'commands-registry-found';
        }
      } catch (e) { /* 模块不可直连 */ }
    }
    return 'no-vscode-api';
  } catch (e) {
    return 'error:' + (e && e.message);
  }
})()`;
        try {
            const ret = await this.cdp.evaluate(expr);
            if (ret === 'no-vscode-api') {
                console.warn('未检测到 VS Code 命令接口，编辑器配色保持不变（仅外壳皮肤生效）');
                return false;
            }
            console.log(`编辑器主题切换结果: ${ret}`);
            return true;
        }
        catch (err) {
            console.warn(`主题切换失败，仅外壳皮肤生效: ${err.message}`);
            return false;
        }
    }
}
exports.ThemeEngine = ThemeEngine;
//# sourceMappingURL=themeEngine.js.map