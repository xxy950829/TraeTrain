/* 提取 solo-lite 布局骨架类的完整 CSS 规则 */
const fs = require('fs');
const path = require('path');

const dir = 'D:\\LeStoreDownload\\TRAEWork\\resources\\app\\node_modules\\@byted-icube\\solo-lite\\dist';
const classes = [
  'solo-lite-root',
  'solo-lite-layout',
  'solo-lite-left-panel',
  'solo-lite-chat-panel',
  'solo-lite-chat-panel-container',
  'solo-lite-main-area',
  'solo-lite-main-area-drawer',
  'solo-lite-panel-container',
  'solo-lite-panel-border',
  'solo-lite-panel-box-shadow',
  'solo-lite-browser-panel',
];

const seen = new Set();
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.css'))) {
  const css = fs.readFileSync(path.join(dir, file), 'utf8');
  for (const cls of classes) {
    const re = new RegExp(`\\.${cls.replace(/-/g, '\\-')}(?![\\w-])[^{}]*\\{[^{}]*\\}`, 'g');
    const matches = css.match(re);
    if (matches) {
      for (const m of matches) {
        const key = file + m;
        if (seen.has(key)) continue;
        seen.add(key);
        console.log(`${file} :: ${m.slice(0, 450)}`);
      }
    }
  }
}
console.log('DONE');
