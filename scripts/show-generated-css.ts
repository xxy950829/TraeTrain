import { readSkinConfig } from '../src/utils/fileUtils';
import { generateShellCss } from '../src/core/skinGenerator';
import * as path from 'path';

(async () => {
  const dir = path.join(__dirname, '..', 'builtin-skins', 'rooftop-outdoor');
  const cfg = await readSkinConfig(dir);
  const css = await generateShellCss(cfg, dir);
  const lines = css.split('\n');
  const start = lines.findIndex((l) => l.includes('chat-panel'));
  console.log('--- chat/main-area 片段 ---');
  console.log(lines.slice(Math.max(0, start - 2), start + 24).join('\n'));
  process.exit(0);
})();
