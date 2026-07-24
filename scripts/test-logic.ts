/**
 * Trae Skin 纯逻辑测试（不依赖运行中的 Trae Work / CDP）
 * 运行: npx ts-node scripts/test-logic.ts
 */
import assert from 'assert';
import * as path from 'path';
import * as fs from 'fs-extra';
import { loadSkinsFromDir, readSkinConfig, ensureDirs, loadConfig, saveConfig } from '../src/utils/fileUtils';
import { mimeFromExt, imageToDataUri, resolveImageSrc, compressImageToDataUri, MAX_IMAGE_BYTES } from '../src/utils/base64Utils';
import { generateShellCss } from '../src/core/skinGenerator';
import { DEFAULT_CONFIG } from '../src/models/skin';
import {
  BUILTIN_SKINS_DIR, IMPORTED_SKINS_DIR, BUILTIN_SKINS_DIR as PROJECT_BUILTIN,
} from '../src/models/constants';

const ROOT = path.join(__dirname, '..');
const BUILTIN_SRC = path.join(ROOT, 'builtin-skins');
let pass = 0;
let fail = 0;

function ok(name: string, fn: () => void): void {
  try {
    fn();
    console.log(`  \u2713 ${name}`);
    pass++;
  } catch (e) {
    console.log(`  \u2717 ${name}: ${(e as Error).message}`);
    fail++;
  }
}

async function okAsync(name: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
    console.log(`  \u2713 ${name}`);
    pass++;
  } catch (e) {
    console.log(`  \u2717 ${name}: ${(e as Error).message}`);
    fail++;
  }
}

async function main(): Promise<void> {
  console.log('\n[1/7] 皮肤目录扫描 - loadSkinsFromDir');
  await okAsync('加载内置皮肤源目录应返回 9 套（4 SVG + 5 照片）', async () => {
    const skins = await loadSkinsFromDir(BUILTIN_SRC);
    assert.strictEqual(skins.length, 9, `期望 9 套，实际 ${skins.length}`);
  });
  await okAsync('每套皮肤 id 与目录名一致', async () => {
    const skins = await loadSkinsFromDir(BUILTIN_SRC);
    for (const s of skins) {
      assert.strictEqual(s.id, path.basename(s.dir), `${s.id} 与目录名不符`);
    }
  });
  await okAsync('不存在的目录返回空数组', async () => {
    const skins = await loadSkinsFromDir(path.join(BUILTIN_SRC, '__nope__'));
    assert.strictEqual(skins.length, 0);
  });

  console.log('\n[2/7] 皮肤配置读取 - readSkinConfig');
  await okAsync('hashimoto-arina 含完整字段', async () => {
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'hashimoto-arina'));
    assert.strictEqual(cfg.id, 'hashimoto-arina');
    assert.strictEqual(cfg.type, 'light');
    assert.strictEqual(cfg.effects.background.global?.enabled, true);
    assert.ok(cfg.effects.animations?.enabled, '动画应启用');
    assert.ok(cfg.shell?.extraCss, '应有 extraCss');
  });
  await okAsync('deep-ocean 为 dark 且无 global 背景(用 editor)', async () => {
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'deep-ocean'));
    assert.strictEqual(cfg.type, 'dark');
    assert.strictEqual(cfg.effects.background.global, undefined);
    assert.ok(cfg.effects.background.editor?.enabled);
  });
  await okAsync('缺少 id/name 的 skin.json 应抛错', async () => {
    const tmp = path.join(IMPORTED_SKINS_DIR, '__test_bad__');
    await fs.ensureDir(tmp);
    await fs.writeJson(path.join(tmp, 'skin.json'), { name: 'no-id' });
    await assert.rejects(() => readSkinConfig(tmp));
    await fs.remove(tmp);
  });
  await okAsync('无效皮肤目录应被 loadSkinsFromDir 跳过而非崩溃', async () => {
    const tmp = path.join(IMPORTED_SKINS_DIR, '__test_skip__');
    await fs.ensureDir(tmp);
    await fs.writeJson(path.join(tmp, 'skin.json'), { foo: 'bar' }); // 无 id/name
    const skins = await loadSkinsFromDir(IMPORTED_SKINS_DIR);
    assert.ok(!skins.find((s) => s.id === '__test_skip__'), '无效皮肤应被跳过');
    await fs.remove(tmp);
  });

  console.log('\n[3/7] CSS 生成 - generateShellCss');
  await okAsync('根背景 image 优先于 colors（根块用 data URI）', async () => {
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'hashimoto-arina'));
    assert.ok(cfg.effects.background.global?.image?.src, '前置: 该皮肤应有 image');
    assert.ok(cfg.effects.background.global?.colors?.length, '前置: 该皮肤应有 colors');
    const css = await generateShellCss(cfg, path.join(BUILTIN_SRC, 'hashimoto-arina'));
    // 根背景块（在「各区域背景」之前）应为 data URI 而非 linear-gradient
    const rootBlock = css.split('/* 各区域背景 */')[0];
    assert.ok(rootBlock.includes('data:image/svg+xml'), '根背景应用 image (data URI)');
    assert.ok(!rootBlock.includes('linear-gradient'), '根背景不应再用 colors 渐变');
  });
  await okAsync('带 image 的皮肤应把图片内联为 data: URI', async () => {
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'deep-ocean'));
    const css = await generateShellCss(cfg, path.join(BUILTIN_SRC, 'deep-ocean'));
    assert.ok(css.includes('data:image/svg+xml'), 'SVG 应内联为 data URI');
  });
  await okAsync('hashimoto-arina 应注入飘落花瓣 keyframes', async () => {
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'hashimoto-arina'));
    const css = await generateShellCss(cfg, path.join(BUILTIN_SRC, 'hashimoto-arina'));
    assert.ok(css.includes('trae-skin-petals-fall'), '应有花瓣动画 keyframes');
  });
  await okAsync('animations.enabled=false 时不应生成 gradient-shift keyframes', async () => {
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'sakura-dream'));
    assert.strictEqual(cfg.effects.animations?.enabled, false, '前置: sakura 动画应禁用');
    const css = await generateShellCss(cfg, path.join(BUILTIN_SRC, 'sakura-dream'));
    assert.ok(!css.includes('@keyframes trae-skin-gradient-shift'), '动画禁用时不应生成 keyframes');
  });
  await okAsync('animations.enabled=true 时应生成 gradient-shift keyframes', async () => {
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'deep-ocean'));
    assert.strictEqual(cfg.effects.animations?.enabled, true, '前置: deep-ocean 动画应启用');
    const css = await generateShellCss(cfg, path.join(BUILTIN_SRC, 'deep-ocean'));
    assert.ok(css.includes('@keyframes trae-skin-gradient-shift'), '动画启用时应生成 keyframes');
  });

  console.log('\n[4/7] Base64 / 图片处理 - base64Utils');
  ok('mimeFromExt 支持 jpg/png/svg/webp/gif', () => {
    assert.strictEqual(mimeFromExt('a.jpg'), 'image/jpeg');
    assert.strictEqual(mimeFromExt('a.JPEG'), 'image/jpeg');
    assert.strictEqual(mimeFromExt('a.png'), 'image/png');
    assert.strictEqual(mimeFromExt('a.svg'), 'image/svg+xml');
    assert.strictEqual(mimeFromExt('a.webp'), 'image/webp');
    assert.strictEqual(mimeFromExt('a.gif'), 'image/gif');
    assert.strictEqual(mimeFromExt('a.xyz'), 'application/octet-stream');
  });
  ok('MAX_IMAGE_BYTES 限值 = 500KB', () => {
    assert.strictEqual(MAX_IMAGE_BYTES, 500 * 1024);
  });
  await okAsync('SVG 文件应编码为 utf8 data URI', async () => {
    const svg = path.join(BUILTIN_SRC, 'deep-ocean', 'assets', 'bg-editor.svg');
    const uri = await imageToDataUri(svg);
    assert.ok(uri.startsWith('data:image/svg+xml;utf8,'), 'SVG 应为 utf8 编码');
  });
  await okAsync('小 jpg（<500KB）原样 base64 内联', async () => {
    const jpg = path.join(ROOT, '640.jpg');
    if (await fs.pathExists(jpg)) {
      const uri = await imageToDataUri(jpg);
      assert.ok(uri.startsWith('data:image/jpeg;base64,'), '小 jpg 应原样 base64');
    }
  });
  await okAsync('compressImageToDataUri 输出 jpeg data URI 且体积可控', async () => {
    const src = path.join(ROOT, '夏日-好看-扎发.png');
    if (!(await fs.pathExists(src))) return;
    const origSize = (await fs.stat(src)).size;
    const uri = await compressImageToDataUri(src, 1920, 80);
    assert.ok(uri.startsWith('data:image/jpeg;base64,'), '压缩后应为 jpeg data URI');
    const b64 = uri.slice('data:image/jpeg;base64,'.length);
    const compressedSize = Math.ceil((b64.length * 3) / 4);
    assert.ok(compressedSize < origSize, `压缩后应更小: ${compressedSize} < ${origSize}`);
  });
  await okAsync('resolveImageSrc 对 data:/http: 原样返回', async () => {
    assert.strictEqual(await resolveImageSrc('any', 'data:image/png;base64,xxxx'), 'data:image/png;base64,xxxx');
    assert.strictEqual(await resolveImageSrc('any', 'http://x.com/a.png'), 'http://x.com/a.png');
  });
  await okAsync('resolveImageSrc 对不存在文件返回 null', async () => {
    const r = await resolveImageSrc(BUILTIN_SRC, 'no-such-file.png');
    assert.strictEqual(r, null);
  });

  console.log('\n[5/7] 配置读写 - loadConfig/saveConfig');
  await okAsync('ensureDirs 创建数据目录不报错', async () => {
    await assert.doesNotReject(() => ensureDirs());
  });
  await okAsync('saveConfig -> loadConfig 往返一致', async () => {
    const cfg = { ...DEFAULT_CONFIG, currentSkinId: 'deep-ocean', webPanelPort: 9999 };
    await saveConfig(cfg);
    const loaded = await loadConfig();
    assert.strictEqual(loaded.currentSkinId, 'deep-ocean');
    assert.strictEqual(loaded.webPanelPort, 9999);
  });

  console.log('\n[6/7] 聚合 - 完整皮肤应用链路（生成阶段）');
  await okAsync('9 套内置皮肤全部能生成非空 CSS', async () => {
    const skins = await loadSkinsFromDir(BUILTIN_SRC);
    for (const s of skins) {
      const css = await generateShellCss(s.config, s.dir);
      assert.ok(css.length > 100, `${s.id} 生成的 CSS 过短`);
      assert.ok(css.includes('Trae Skin'), `${s.id} 缺少头部注释`);
    }
  });

  console.log('\n[7/7] per-region 渲染 + 照片皮肤（重构核心）');
  await okAsync('per-region 配置应被渲染（menubar/sidebar/panel 等）', async () => {
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'summer-hair'));
    assert.ok(cfg.effects.background.menubar?.enabled, '前置: 应配置 menubar');
    const css = await generateShellCss(cfg, path.join(BUILTIN_SRC, 'summer-hair'));
    assert.ok(css.includes('.soloLiteMenubar'), '应渲染 menubar 选择器');
    assert.ok(css.includes('.task-list-base'), '应渲染 sidebar 选择器');
    assert.ok(css.includes('.panel-container'), '应渲染 panel 选择器');
  });
  await okAsync('light 型皮肤遮罩不应再用纯白色硬编码 0.45', async () => {
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'summer-hair'));
    const css = await generateShellCss(cfg, path.join(BUILTIN_SRC, 'summer-hair'));
    assert.ok(!css.includes('rgba(255, 255, 255, 0.45)'), '不应再有旧的硬编码白色遮罩');
  });
  await okAsync('照片皮肤应内联 jpeg data URI（非 svg）', async () => {
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'summer-hair'));
    const css = await generateShellCss(cfg, path.join(BUILTIN_SRC, 'summer-hair'));
    assert.ok(css.includes('data:image/jpeg;base64,'), '照片皮肤应内联 jpeg base64');
    assert.ok(!css.includes('data:image/svg+xml'), '照片皮肤不应是 svg');
  });
  await okAsync('5 套照片皮肤的 jpeg 各不相同（不同照片）', async () => {
    const ids = ['summer-hair', 'rooftop-outdoor', 'bedroom-scene', 'light-shadow', 'portrait-640'];
    const fingerprints: string[] = [];
    for (const id of ids) {
      const cfg = await readSkinConfig(path.join(BUILTIN_SRC, id));
      const css = await generateShellCss(cfg, path.join(BUILTIN_SRC, id));
      const m = css.match(/data:image\/jpeg;base64,([A-Za-z0-9+/]+)/);
      assert.ok(m, `${id} 应含 jpeg data URI`);
      // 跳过 jpeg 标准头(EXIF/量化表前段相同)，取差异区做指纹
      fingerprints.push(m![1].slice(220, 260));
    }
    const unique = new Set(fingerprints);
    assert.strictEqual(unique.size, ids.length, '5 张照片 data URI 中段应互不相同');
  });
  await okAsync('opacity<1 时应生成 ::before 遮罩层', async () => {
    // deep-ocean 的 editor.image.opacity=0.35 < 1，应触发遮罩层
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'deep-ocean'));
    const css = await generateShellCss(cfg, path.join(BUILTIN_SRC, 'deep-ocean'));
    assert.ok(css.includes('::before'), 'opacity<1 应生成 ::before 遮罩层');
    assert.ok(css.includes('rgba(0, 0, 0,'), 'dark 型遮罩应为黑色');
  });
  await okAsync('对话区容器应渲染为半透明（chat-panel/main-area 默认兜底）', async () => {
    // summer-hair 未配置 chat-panel/main-area，应走默认 0.5 遮罩
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'summer-hair'));
    const css = await generateShellCss(cfg, path.join(BUILTIN_SRC, 'summer-hair'));
    assert.ok(css.includes('.solo-lite-chat-panel-container'), '应包含对话面板容器选择器');
    assert.ok(css.includes('.solo-lite-main-area'), '应包含主区域选择器');
    assert.ok(css.includes('rgba(255, 255, 255, 0.5)'), 'light 皮肤对话区默认应为 0.5 白色遮罩');
  });
  await okAsync('dark 皮肤对话区默认遮罩应为黑色 0.5', async () => {
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'deep-ocean'));
    const css = await generateShellCss(cfg, path.join(BUILTIN_SRC, 'deep-ocean'));
    assert.ok(css.includes('.solo-lite-chat-panel-container'), '应包含对话面板容器选择器');
    assert.ok(css.includes('rgba(0, 0, 0, 0.5)'), 'dark 皮肤对话区默认应为 0.5 黑色遮罩');
  });
  await okAsync('配置的 chat-panel/main-area 区域应优先生效', async () => {
    const cfg = await readSkinConfig(path.join(BUILTIN_SRC, 'rooftop-outdoor'));
    cfg.effects.background['chat-panel'] = { enabled: true, colors: ['rgba(255,0,0,0.5)'], opacity: 0.5, blur: 20 };
    const css = await generateShellCss(cfg, path.join(BUILTIN_SRC, 'rooftop-outdoor'));
    const block = css.split('.solo-lite-chat-panel-container')[1] || '';
    assert.ok(block.includes('rgba(255,0,0,0.5)'), 'chat-panel 自定义 colors 应生效');
    assert.ok(block.includes('blur(20px)'), 'chat-panel 自定义 blur 应生效');
  });

  console.log(`\n==============================`);
  console.log(`  通过: ${pass}  失败: ${fail}`);
  console.log(`==============================`);
  process.exit(fail > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error('测试运行异常:', e);
  process.exit(1);
});
