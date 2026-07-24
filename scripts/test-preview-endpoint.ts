/* 验证面板预览接口：用真实皮肤数据 + mock 管理器启动 Web 面板（无需 CDP） */
import * as path from 'path';
import { startWebPanel } from '../src/ui/webServer';
import { loadSkinsFromDir } from '../src/utils/fileUtils';

const BUILTIN_SRC = path.join(__dirname, '..', 'builtin-skins');

async function main(): Promise<void> {
  const skins = await loadSkinsFromDir(BUILTIN_SRC);
  console.log(`加载 ${skins.length} 套皮肤`);

  // mock SkinManager：仅实现面板用到的方法
  const manager: any = {
    currentSkinId: null,
    refresh: async () => skins,
    listSkins: () => skins,
    getSkin: (id: string) => skins.find((s) => s.id === id),
    applySkin: async () => {},
    restore: async () => {},
  };

  const server = startWebPanel(manager, 19224);
  await new Promise((r) => setTimeout(r, 800));

  // 1) /api/skins 应返回 hasPreview 与 colors
  const listRes = await fetch('http://127.0.0.1:19224/api/skins');
  const data = (await listRes.json()) as any;
  let pass = 0, fail = 0;
  const check = (name: string, cond: boolean, extra = '') => {
    console.log(`  ${cond ? '✓' : '✗'} ${name}${extra ? ' — ' + extra : ''}`);
    cond ? pass++ : fail++;
  };
  check('返回皮肤数组', Array.isArray(data.skins) && data.skins.length === skins.length, `${data.skins?.length} 套`);
  for (const s of data.skins) {
    console.log(`    ${s.id}: hasPreview=${s.hasPreview} colors=${JSON.stringify(s.colors)}`);
  }
  check('照片皮肤 rooftop-outdoor hasPreview=true', data.skins.find((s: any) => s.id === 'rooftop-outdoor')?.hasPreview === true);
  check('每套皮肤都有 colors 兜底', data.skins.every((s: any) => Array.isArray(s.colors) && s.colors.length >= 2));

  // 2) /api/skins/:id/preview 应返回图片
  const imgRes = await fetch('http://127.0.0.1:19224/api/skins/rooftop-outdoor/preview');
  const buf = Buffer.from(await imgRes.arrayBuffer());
  check('rooftop-outdoor 预览图 HTTP 200', imgRes.status === 200, `status=${imgRes.status}`);
  check('预览图 Content-Type 为 jpeg', imgRes.headers.get('content-type') === 'image/jpeg', imgRes.headers.get('content-type') || '');
  check('预览图体积 > 10KB（真实照片）', buf.length > 10 * 1024, `${(buf.length / 1024).toFixed(0)}KB`);
  check('预览图为 JPEG 魔数开头', buf[0] === 0xff && buf[1] === 0xd8);

  // 3) SVG 皮肤应返回 svg
  const svgRes = await fetch('http://127.0.0.1:19224/api/skins/deep-ocean/preview');
  check('deep-ocean 预览图 Content-Type 为 svg', svgRes.headers.get('content-type') === 'image/svg+xml', svgRes.headers.get('content-type') || '');

  // 4) 不存在的皮肤返回 404
  const nf = await fetch('http://127.0.0.1:19224/api/skins/__nope__/preview');
  check('不存在皮肤返回 404', nf.status === 404, `status=${nf.status}`);

  server.close();
  console.log(`\n通过: ${pass}  失败: ${fail}`);
  process.exit(fail > 0 ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
