import { loadSkinsFromDir, loadConfig, saveConfig, ensureDirs, ensureBuiltinSkinsCopied } from '../utils/fileUtils';
import { BUILTIN_SKINS_DIR, IMPORTED_SKINS_DIR } from '../models/constants';
import { AppConfig, SkinInfo } from '../models/skin';
import { CdpEngine } from './cdpEngine';
import { ThemeEngine } from './themeEngine';
import { generateShellCss } from './skinGenerator';

export class SkinManager {
  private skins: SkinInfo[] = [];
  private config: AppConfig;
  private cdp: CdpEngine;
  private theme: ThemeEngine;
  onSkinChanged?: (id: string | null) => void;

  constructor(cdp: CdpEngine, theme: ThemeEngine, config: AppConfig) {
    this.cdp = cdp;
    this.theme = theme;
    this.config = config;
  }

  get currentSkinId(): string | null {
    return this.config.currentSkinId;
  }

  get configData(): AppConfig {
    return this.config;
  }

  static async bootstrap(): Promise<AppConfig> {
    await ensureDirs();
    await ensureBuiltinSkinsCopied();
    return loadConfig();
  }

  async refresh(): Promise<SkinInfo[]> {
    const [builtin, imported] = await Promise.all([
      loadSkinsFromDir(BUILTIN_SKINS_DIR),
      loadSkinsFromDir(IMPORTED_SKINS_DIR),
    ]);
    this.skins = [...builtin, ...imported];
    return this.skins;
  }

  listSkins(): SkinInfo[] {
    return this.skins;
  }

  getSkin(id: string): SkinInfo | undefined {
    return this.skins.find((s) => s.id === id);
  }

  async applySkin(id: string): Promise<void> {
    const skin = this.getSkin(id);
    if (!skin) throw new Error(`未找到皮肤: ${id}`);
    const css = await generateShellCss(skin.config, skin.dir);
    await this.cdp.updateCss(css);
    await this.theme.applyTheme(skin.config);
    this.config.currentSkinId = id;
    await saveConfig(this.config);
    this.onSkinChanged?.(id);
    console.log(`已切换皮肤: ${skin.name}`);
  }

  async restore(): Promise<void> {
    await this.cdp.removeCss();
    this.config.currentSkinId = null;
    await saveConfig(this.config);
    this.onSkinChanged?.(null);
    console.log('已还原原始外观');
  }
}
