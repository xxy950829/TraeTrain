"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CdpEngine = void 0;
exports.waitCdpReady = waitCdpReady;
const cdpClient_1 = require("../utils/cdpClient");
const constants_1 = require("../models/constants");
class CdpEngine {
    constructor() {
        this.client = null;
        this.port = 0;
        this.injected = false;
    }
    get connected() {
        return !!this.client;
    }
    get currentPort() {
        return this.port;
    }
    async connect(port, retries = constants_1.CDP_CONNECT_RETRY) {
        this.port = port;
        let lastErr;
        for (let i = 0; i < retries; i++) {
            try {
                const client = await (0, cdpClient_1.connectCdp)(port);
                await client.Runtime.enable();
                this.client = client;
                console.log(`CDP 已连接 (port=${port})`);
                return;
            }
            catch (err) {
                lastErr = err;
                console.warn(`CDP 连接失败 (${i + 1}/${retries}): ${err.message}`);
                if (i < retries - 1)
                    await sleep(constants_1.CDP_CONNECT_INTERVAL_MS);
            }
        }
        throw new Error(`CDP 连接失败（已重试 ${retries} 次）: ${lastErr?.message}`);
    }
    async injectCss(css) {
        this.ensureConnected();
        const expr = `(() => {
  const id = ${JSON.stringify(constants_1.INJECTED_STYLE_ID)};
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('style');
    el.id = id;
    document.head.appendChild(el);
  }
  el.textContent = ${JSON.stringify(css)};
  return 'ok';
})()`;
        await this.evaluate(expr);
        this.injected = true;
    }
    async removeCss() {
        if (!this.client || !this.injected)
            return;
        const expr = `(() => {
  const el = document.getElementById(${JSON.stringify(constants_1.INJECTED_STYLE_ID)});
  if (el) el.remove();
  return 'ok';
})()`;
        try {
            await this.evaluate(expr);
        }
        finally {
            this.injected = false;
        }
    }
    async updateCss(css) {
        await this.injectCss(css);
    }
    async evaluate(expression, returnByValue = true) {
        this.ensureConnected();
        const { result } = await this.client.Runtime.evaluate({ expression, returnByValue });
        return returnByValue ? result.value : result;
    }
    async executeCommand(expression) {
        return this.evaluate(expression);
    }
    async disconnect() {
        try {
            if (this.injected)
                await this.removeCss();
        }
        catch {
            /* ignore */
        }
        if (this.client) {
            try {
                await this.client.close();
            }
            catch {
                /* ignore */
            }
            this.client = null;
        }
        this.injected = false;
        console.log('CDP 已断开，注入的皮肤已移除');
    }
    ensureConnected() {
        if (!this.client)
            throw new Error('CDP 尚未连接，请先调用 connect()');
    }
}
exports.CdpEngine = CdpEngine;
async function waitCdpReady(port, timeoutMs) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        if (await (0, cdpClient_1.isCdpReady)(port))
            return true;
        await sleep(500);
    }
    return false;
}
function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
}
//# sourceMappingURL=cdpEngine.js.map