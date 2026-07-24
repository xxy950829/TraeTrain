/* 从 CSS 文件中提取指定类的完整规则（含背景相关声明） */
const fs = require('fs');
const path = require('path');

const dir = 'D:\\LeStoreDownload\\TRAEWork\\resources\\app\\node_modules\\@byted-icube\\solo-lite\\dist';
const classes = [
  'solo-lite-chat-container',
  'solo-lite-chat-panel-content',
  'solo-lite-chat-panel-main',
  'session-panel-content',
  'session-panel-input',
  'message-list-cache-container',
  'message-list-cache-item',
  'initial-chat-panel',
  'initial-chat-panel-content',
  'initial-chat-panel-input-wrapper',
  'solo-lite-floating-chat',
  'assistant-chat-tool-panel',
];

for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.css'))) {
  const css = fs.readFileSync(path.join(dir, file), 'utf8');
  for (const cls of classes) {
    // 匹配 .cls 开头的整条规则（选择器到闭合括号）
    const re = new RegExp(`\\.${cls.replace(/-/g, '\\-')}(?![\\w-])[^{}]*\\{[^{}]*\\}`, 'g');
    const matches = css.match(re);
    if (matches) {
      for (const m of matches) {
        // 只打印包含 background / backdrop 的规则，或短规则
        if (/background|backdrop|opacity/.test(m)) {
          console.log(`--- ${file} : ${m.slice(0, 500)}`);
        }
      }
    }
  }
}
console.log('DONE');
