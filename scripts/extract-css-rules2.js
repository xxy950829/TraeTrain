/* 提取布局相关类的完整 CSS 规则 */
const fs = require('fs');
const path = require('path');

const dir = 'D:\\LeStoreDownload\\TRAEWork\\resources\\app\\node_modules\\@byted-icube\\solo-lite\\dist';
const classes = [
  'solo-lite-chat-container',
  'solo-lite-chat-panel-content',
  'solo-lite-chat-panel-main',
  'solo-lite-floating-chat',
  'session-panel',
  'session-panel-content',
  'session-panel-input',
  'session-panel-cache-layout',
  'panel-container',
  'task-list-wrapper',
  'initial-chat-panel',
  'message-list-cache-container',
  'assistant-welcome-container',
];

const seen = new Set();
for (const file of ['959.css', 'index.css', '648.css', '159.css', '480.css', '495.css', '523.css', '806.css', '198.css', '987.css', '532.css']) {
  const fp = path.join(dir, file);
  if (!fs.existsSync(fp)) continue;
  const css = fs.readFileSync(fp, 'utf8');
  for (const cls of classes) {
    const re = new RegExp(`\\.${cls.replace(/-/g, '\\-')}(?![\\w-])[^{}]*\\{[^{}]*\\}`, 'g');
    const matches = css.match(re);
    if (matches) {
      for (const m of matches) {
        const key = file + m;
        if (seen.has(key)) continue;
        seen.add(key);
        console.log(`${file} :: ${m.slice(0, 420)}`);
      }
    }
  }
}
console.log('DONE');
