"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCdpVersion = getCdpVersion;
exports.isCdpReady = isCdpReady;
exports.listPageTargets = listPageTargets;
exports.pickWorkbenchTarget = pickWorkbenchTarget;
exports.connectCdp = connectCdp;
const constants_1 = require("../models/constants");
const CDP = require('chrome-remote-interface');
async function getCdpVersion(port, host = constants_1.CDP_HOST) {
    const res = await fetch(`http://${host}:${port}/json/version`);
    if (!res.ok)
        throw new Error(`CDP version 请求失败: HTTP ${res.status}`);
    return res.json();
}
async function isCdpReady(port, host = constants_1.CDP_HOST) {
    try {
        await getCdpVersion(port, host);
        return true;
    }
    catch {
        return false;
    }
}
async function listPageTargets(port, host = constants_1.CDP_HOST) {
    const res = await fetch(`http://${host}:${port}/json`);
    if (!res.ok)
        throw new Error(`CDP /json 请求失败: HTTP ${res.status}`);
    const list = (await res.json());
    return list.filter((t) => t.type === 'page' && t.webSocketDebuggerUrl);
}
function pickWorkbenchTarget(targets) {
    for (const t of targets) {
        const url = (t.url || '').toLowerCase();
        if (constants_1.WORKBENCH_URL_KEYWORDS.some((k) => url.includes(k)))
            return t;
    }
    return targets[0];
}
async function connectCdp(port, host = constants_1.CDP_HOST) {
    const targets = await listPageTargets(port, host);
    const target = pickWorkbenchTarget(targets);
    if (!target)
        throw new Error('未找到可用的 CDP 页面目标');
    const client = await CDP({ target: target.webSocketDebuggerUrl, host, port });
    return client;
}
//# sourceMappingURL=cdpClient.js.map