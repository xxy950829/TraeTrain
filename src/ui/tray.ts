import { SkinManager } from '../core/skinManager';
import { openPanelWindow } from '../utils/openWindow';

export interface TrayHandle {
  update(currentName: string): void;
  kill(): void;
}

export async function createTray(manager: SkinManager, webPort: number): Promise<TrayHandle | null> {
  let SysTray: any = null;
  try {
    // systray2 不同版本导出形态不同：有 { default } 或直接挂 SysTray
    const mod = require('systray2');
    SysTray = mod.SysTray || mod.default || mod;
  } catch {
    console.warn('systray2 不可用，跳过系统托盘（Web 面板仍可使用）');
    return null;
  }

  const nameOf = (id: string | null): string => {
    if (!id) return '原始外观';
    return manager.getSkin(id)?.name ?? id;
  };

  const buildItems = () => {
    const skins = manager.listSkins();
    const cur = manager.currentSkinId;
    return [
      { id: 0, title: '打开皮肤面板' },
      { id: 1, title: '还原原始外观' },
      { title: '──────────', enabled: false } as any,
      ...skins.map((s, i) => ({
        id: i + 100,
        title: (s.id === cur ? '✓ ' : '   ') + s.name,
      })),
    ];
  };

  let tray: any;
  try {
    tray = new SysTray({
      menu: {
        icon: '',
        title: 'Trae Skin',
        tooltip: `Trae Skin · ${nameOf(manager.currentSkinId)}`,
        items: buildItems(),
      },
      debug: false,
      copyDir: true,
    });
  } catch (e) {
    console.warn('系统托盘创建失败:', (e as Error).message);
    return null;
  }

  const refresh = () => {
    try {
      tray.update({
        menu: {
          icon: '',
          title: 'Trae Skin',
          tooltip: `Trae Skin · ${nameOf(manager.currentSkinId)}`,
          items: buildItems(),
        },
      });
    } catch {
      /* ignore */
    }
  };

  try {
    tray.onClick((action: any) => {
      const id = action?.item?.id;
      if (id === 0) {
        openPanelWindow(`http://localhost:${webPort}`);
      } else if (id === 1) {
        manager.restore().then(refresh).catch(console.error);
      } else if (id >= 100) {
        const skin = manager.listSkins()[id - 100];
        if (skin) manager.applySkin(skin.id).then(refresh).catch(console.error);
      }
    });
  } catch (e) {
    console.warn('托盘事件绑定失败:', (e as Error).message);
  }

  manager.onSkinChanged = () => refresh();

  return {
    update: (name: string) => {
      try {
        tray.update({
          menu: { icon: '', title: 'Trae Skin', tooltip: `Trae Skin · ${name}`, items: buildItems() },
        });
      } catch {
        /* ignore */
      }
    },
    kill: () => {
      try {
        tray.kill();
      } catch {
        /* ignore */
      }
    },
  };
}
