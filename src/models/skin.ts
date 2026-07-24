import { DEFAULT_TRAE_WORK_EXE, WEB_PANEL_PORT } from './constants';

export type SkinType = 'dark' | 'light';

export interface BackgroundImage {
  src: string;
  opacity?: number;
  size?: 'cover' | 'contain' | 'auto';
  position?: string;
}

export interface RegionBackground {
  enabled: boolean;
  colors: string[];
  opacity?: number;
  blur?: number;
  image?: BackgroundImage;
}

export interface RegionEffects {
  global?: RegionBackground;
  editor?: RegionBackground;
  sidebar?: RegionBackground;
  panel?: RegionBackground;
  titlebar?: RegionBackground;
  menubar?: RegionBackground;
  'task-panel'?: RegionBackground;
  'main-panel'?: RegionBackground;
  /** 对话面板容器 .solo-lite-chat-panel-container */
  'chat-panel'?: RegionBackground;
  /** 主区域 .solo-lite-main-area */
  'main-area'?: RegionBackground;
  [key: string]: RegionBackground | undefined;
}

export interface AnimationsConfig {
  enabled: boolean;
  type?: 'gradient-shift' | 'none';
  duration?: number;
}

export interface ThemeRef {
  label: string;
  baseTheme?: string;
}

export interface ShellConfig {
  extraCss?: string;
}

export interface SkinConfig {
  id: string;
  name: string;
  version?: string;
  author?: string;
  description?: string;
  type: SkinType;
  effects: {
    background: RegionEffects;
    animations?: AnimationsConfig;
  };
  theme?: ThemeRef;
  shell?: ShellConfig;
}

export interface SkinInfo {
  id: string;
  name: string;
  description?: string;
  type: SkinType;
  dir: string;
  config: SkinConfig;
  preview?: string;
}

export interface AppConfig {
  traeWorkExe: string;
  currentSkinId: string | null;
  webPanelPort: number;
  autoOpenPanel: boolean;
}

export const DEFAULT_CONFIG: AppConfig = {
  traeWorkExe: DEFAULT_TRAE_WORK_EXE,
  currentSkinId: null,
  webPanelPort: WEB_PANEL_PORT,
  autoOpenPanel: true,
};
