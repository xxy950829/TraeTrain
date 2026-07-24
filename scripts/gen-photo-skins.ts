/* 一次性脚本：把项目根 5 张照片压缩并生成为 5 套内置照片皮肤 */
import * as path from 'path';
import * as fs from 'fs-extra';

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'builtin-skins');
const sharp: any = require('sharp');

interface Spec { src: string; id: string; name: string; desc: string; }

const SPECS: Spec[] = [
  { src: '夏日-好看-扎发.png', id: 'summer-hair', name: '夏日·扎发', desc: '夏日写真照片背景，扎发造型' },
  { src: '壁纸-天台-户外.png', id: 'rooftop-outdoor', name: '天台·户外', desc: '天台户外场景照片背景' },
  { src: '卧室写真-卧室场景.png', id: 'bedroom-scene', name: '卧室·写真', desc: '卧室场景写真照片背景' },
  { src: '光影-壁纸-头花.png', id: 'light-shadow', name: '光影·头花', desc: '光影头花写真照片背景' },
  { src: '640.jpg', id: 'portrait-640', name: '旧时光·写真', desc: '复古写真照片背景' },
];

function skinJson(id: string, name: string, desc: string): any {
  // 照片做底 + 编辑区半透明遮罩（light 型）
  return {
    id,
    name,
    version: '1.0.0',
    author: 'Trae Skin',
    description: desc,
    type: 'light',
    effects: {
      background: {
        global: {
          enabled: true,
          colors: ['#fff5f0', '#ffe8e0', '#ffd9cc'],
          opacity: 1.0,
          image: { src: 'assets/bg.jpg', opacity: 1.0, size: 'cover', position: 'center' },
        },
        'main-panel': {
          enabled: true,
          colors: ['rgba(255,250,248,0.55)', 'rgba(255,242,236,0.5)'],
          opacity: 0.5,
          blur: 14,
        },
        menubar: {
          enabled: true,
          colors: ['rgba(255,250,248,0.7)', 'rgba(255,240,232,0.65)'],
          opacity: 0.68,
          blur: 12,
        },
        sidebar: {
          enabled: true,
          colors: ['rgba(255,248,245,0.6)', 'rgba(255,238,230,0.55)'],
          opacity: 0.58,
          blur: 16,
        },
        panel: {
          enabled: true,
          colors: ['rgba(255,252,250,0.65)', 'rgba(255,244,238,0.6)'],
          opacity: 0.62,
          blur: 18,
        },
        titlebar: {
          enabled: true,
          colors: ['rgba(255,250,248,0.75)', 'rgba(255,240,232,0.7)'],
          opacity: 0.72,
          blur: 10,
        },
        'task-panel': {
          enabled: true,
          colors: ['rgba(255,248,245,0.6)', 'rgba(255,238,230,0.55)'],
          opacity: 0.58,
          blur: 14,
        },
      },
      animations: { enabled: false, type: 'none' },
    },
    theme: { label: `Trae Skin: ${name}`, baseTheme: 'Default Light+' },
  };
}

async function main(): Promise<void> {
  for (const s of SPECS) {
    const srcPath = path.join(ROOT, s.src);
    if (!(await fs.pathExists(srcPath))) {
      console.warn(`跳过（原图不存在）: ${s.src}`);
      continue;
    }
    const dir = path.join(OUT, s.id);
    const assets = path.join(dir, 'assets');
    await fs.ensureDir(assets);

    // 压缩为 jpeg（最长边 1920，质量 82）
    const out = path.join(assets, 'bg.jpg');
    await sharp(srcPath)
      .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(out);
    const stat = await fs.stat(out);
    console.log(`✓ ${s.id}: ${s.src} -> assets/bg.jpg (${(stat.size / 1024).toFixed(0)}KB)`);

    // 写 skin.json
    await fs.writeJson(path.join(dir, 'skin.json'), skinJson(s.id, s.name, s.desc), { spaces: 2 });
    console.log(`  skin.json 已生成`);
  }
  console.log('\n完成。共生成', SPECS.length, '套照片皮肤。');
}

main().catch((e) => { console.error(e); process.exit(1); });
