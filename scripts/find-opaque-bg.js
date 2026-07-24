/* 找出所有使用 --bg-bg-base-default 不透明底色的规则 */
const fs = require('fs');
const path = require('path');
const dir = 'D:\\LeStoreDownload\\TRAEWork\\resources\\app\\node_modules\\@byted-icube\\solo-lite\\dist';
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.css'))) {
  const css = fs.readFileSync(path.join(dir, file), 'utf8');
  const re = /[^{}]+\{[^{}]*background(?:-color)?:var\(--bg-bg-base-default[^{}]*\}/g;
  const ms = css.match(re);
  if (ms) for (const m of ms) console.log(`${file} :: ${m.slice(0, 300)}`);
}
console.log('DONE');
