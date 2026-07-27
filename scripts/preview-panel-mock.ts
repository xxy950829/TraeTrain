/* 临时：用 mock 管理器长驻启动 Web 面板，供 UI 手动/自动化验证（无需 CDP） */
import * as path from 'path';
import { startWebPanel } from '../src/ui/webServer';
import { loadSkinsFromDir } from '../src/utils/fileUtils';

const BUILTIN_SRC = path.join(__dirname, '..', 'builtin-skins');

async function main(): Promise<void> {
  const skins = await loadSkinsFromDir(BUILTIN_SRC);
  console.log(`加载 ${skins.length} 套皮肤`);

  const manager: any = {
    currentSkinId: 'bedroom-scene',
    refresh: async () => skins,
    listSkins: () => skins,
    getSkin: (id: string) => skins.find((s) => s.id === id),
    applySkin: async (id: string) => { manager.currentSkinId = id; },
    restore: async () => { manager.currentSkinId = null; },
  };

  startWebPanel(manager, 19224);
  console.log('mock 面板已启动: http://localhost:19224 （Ctrl+C 退出）');
}

main().catch((e) => { console.error(e); process.exit(1); });
