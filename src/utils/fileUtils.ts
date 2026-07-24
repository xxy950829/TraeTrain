import * as fs from 'fs-extra';
import * as path from 'path';
import { AppConfig, DEFAULT_CONFIG, SkinConfig, SkinInfo } from '../models/skin';
import {
  DATA_DIR, CONFIG_FILE, SKINS_DIR, BUILTIN_SKINS_DIR, IMPORTED_SKINS_DIR, LOGS_DIR,
} from '../models/constants';

export async function ensureDirs(): Promise<void> {
  await fs.ensureDir(DATA_DIR);
  await fs.ensureDir(SKINS_DIR);
  await fs.ensureDir(BUILTIN_SKINS_DIR);
  await fs.ensureDir(IMPORTED_SKINS_DIR);
  await fs.ensureDir(LOGS_DIR);
}

const PROJECT_BUILTIN_SKINS = path.join(__dirname, '..', '..', 'builtin-skins');

export async function ensureBuiltinSkinsCopied(): Promise<void> {
  try {
    if (!(await fs.pathExists(PROJECT_BUILTIN_SKINS))) return;
    await fs.ensureDir(BUILTIN_SKINS_DIR);
    
    const srcSkins = await fs.readdir(PROJECT_BUILTIN_SKINS);
    const dstSkins = await fs.readdir(BUILTIN_SKINS_DIR);
    
    for (const skin of srcSkins) {
      if (!dstSkins.includes(skin)) {
        await fs.copy(path.join(PROJECT_BUILTIN_SKINS, skin), path.join(BUILTIN_SKINS_DIR, skin));
        console.log(`已复制皮肤: ${skin}`);
      }
    }
  } catch (err) {
    console.warn('复制内置皮肤失败:', (err as Error).message);
  }
}

export async function loadConfig(): Promise<AppConfig> {
  try {
    const cfg = await fs.readJson(CONFIG_FILE);
    return { ...DEFAULT_CONFIG, ...cfg };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export async function saveConfig(cfg: AppConfig): Promise<void> {
  await fs.ensureDir(path.dirname(CONFIG_FILE));
  await fs.writeJson(CONFIG_FILE, cfg, { spaces: 2 });
}

export async function readSkinConfig(dir: string): Promise<SkinConfig> {
  const file = path.join(dir, 'skin.json');
  const cfg = (await fs.readJson(file)) as SkinConfig;
  if (!cfg.id || !cfg.name) {
    throw new Error(`skin.json 缺少 id 或 name 字段: ${file}`);
  }
  return cfg;
}

export async function loadSkinsFromDir(root: string): Promise<SkinInfo[]> {
  if (!(await fs.pathExists(root))) return [];
  const entries = await fs.readdir(root, { withFileTypes: true });
  const skins: SkinInfo[] = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const dir = path.join(root, e.name);
    try {
      const config = await readSkinConfig(dir);
      const preview = path.join(dir, 'preview.png');
      skins.push({
        id: config.id,
        name: config.name,
        description: config.description,
        type: config.type,
        dir,
        config,
        preview: (await fs.pathExists(preview)) ? preview : undefined,
      });
    } catch (err) {
      console.warn(`跳过无效皮肤目录 ${dir}: ${(err as Error).message}`);
    }
  }
  return skins;
}
