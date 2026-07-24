import * as os from 'os';
import * as path from 'path';

export const HOME_DIR = os.homedir();
export const DATA_DIR = path.join(HOME_DIR, '.trae-skin');
export const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
export const SKINS_DIR = path.join(DATA_DIR, 'skins');
export const BUILTIN_SKINS_DIR = path.join(SKINS_DIR, 'builtin');
export const IMPORTED_SKINS_DIR = path.join(SKINS_DIR, 'imported');
export const LOGS_DIR = path.join(DATA_DIR, 'logs');

export const CDP_HOST = '127.0.0.1';
export const CDP_PORT_CANDIDATES = [9223, 9225, 9226, 9227, 9228, 9229];
export const DEFAULT_CDP_PORT = 9223;

export const WEB_PANEL_PORT = 9224;

export const DEFAULT_TRAE_WORK_EXE = 'D:\\LeStoreDownload\\TRAEWork\\TRAE SOLO CN.exe';

export const INJECTED_STYLE_ID = 'trae-skin-shell-css';

export const CDP_READY_TIMEOUT_MS = 30_000;
export const CDP_CONNECT_RETRY = 3;
export const CDP_CONNECT_INTERVAL_MS = 2_000;

export const WORKBENCH_URL_KEYWORDS = ['workbench', 'solo-lite', 'index.html', 'renderer'];

export const SKIN_STYLE_TAG_BASE = 'trae-skin';
