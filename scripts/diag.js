const CDP = require('chrome-remote-interface');
(async () => {
  const list = await (await fetch('http://127.0.0.1:9225/json')).json();
  const t = list.filter((x) => x.type === 'page')[0];
  const c = await CDP({ target: t.webSocketDebuggerUrl, port: 9225 });

  const expr = `(() => {
    const root = document.querySelector('#solo-lite-root');
    const body = document.body;
    const rootCs = root ? getComputedStyle(root) : null;
    const bodyCs = getComputedStyle(body);
    const panel = document.querySelector('.panel-container');
    const panelCs = panel ? getComputedStyle(panel) : null;
    const menubar = document.querySelector('.soloLiteMenubar');
    const menubarCs = menubar ? getComputedStyle(menubar) : null;
    return {
      rootBg: rootCs ? (rootCs.backgroundImage || '').slice(0, 70) : 'NO_ROOT',
      rootBgColor: rootCs ? rootCs.backgroundColor : 'NO_ROOT',
      rootBgSize: rootCs ? rootCs.backgroundSize : 'NO_ROOT',
      bodyBg: (bodyCs.backgroundImage || '').slice(0, 70),
      bodyBgColor: bodyCs.backgroundColor,
      panelBg: panelCs ? panelCs.backgroundColor : 'NO_PANEL',
      menubarBg: menubarCs ? menubarCs.backgroundColor : 'NO_MENU',
    };
  })()`;
  const { result } = await c.Runtime.evaluate({ expression: expr, returnByValue: true });
  console.log(JSON.stringify(result.value, null, 2));

  await new Promise(r => setTimeout(r, 800));
  const { data } = await c.Page.captureScreenshot({ format: 'png', fromSurface: true });
  require('fs').writeFileSync(require('path').join(__dirname, '..', 'pink-theme-preview.png'), Buffer.from(data, 'base64'));
  console.log('SCREENSHOT SAVED');
  await c.close();
})().catch(e => { console.error(e.message); process.exit(1); });
