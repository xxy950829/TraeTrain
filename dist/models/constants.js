"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SKIN_STYLE_TAG_BASE = exports.WORKBENCH_URL_KEYWORDS = exports.CDP_CONNECT_INTERVAL_MS = exports.CDP_CONNECT_RETRY = exports.CDP_READY_TIMEOUT_MS = exports.INJECTED_STYLE_ID = exports.DEFAULT_TRAE_WORK_EXE = exports.WEB_PANEL_PORT = exports.DEFAULT_CDP_PORT = exports.CDP_PORT_CANDIDATES = exports.CDP_HOST = exports.LOGS_DIR = exports.IMPORTED_SKINS_DIR = exports.BUILTIN_SKINS_DIR = exports.SKINS_DIR = exports.CONFIG_FILE = exports.DATA_DIR = exports.HOME_DIR = void 0;
const os = __importStar(require("os"));
const path = __importStar(require("path"));
exports.HOME_DIR = os.homedir();
exports.DATA_DIR = path.join(exports.HOME_DIR, '.trae-skin');
exports.CONFIG_FILE = path.join(exports.DATA_DIR, 'config.json');
exports.SKINS_DIR = path.join(exports.DATA_DIR, 'skins');
exports.BUILTIN_SKINS_DIR = path.join(exports.SKINS_DIR, 'builtin');
exports.IMPORTED_SKINS_DIR = path.join(exports.SKINS_DIR, 'imported');
exports.LOGS_DIR = path.join(exports.DATA_DIR, 'logs');
exports.CDP_HOST = '127.0.0.1';
exports.CDP_PORT_CANDIDATES = [9223, 9225, 9226, 9227, 9228, 9229];
exports.DEFAULT_CDP_PORT = 9223;
exports.WEB_PANEL_PORT = 9224;
exports.DEFAULT_TRAE_WORK_EXE = 'D:\\LeStoreDownload\\TRAEWork\\TRAE SOLO CN.exe';
exports.INJECTED_STYLE_ID = 'trae-skin-shell-css';
exports.CDP_READY_TIMEOUT_MS = 30000;
exports.CDP_CONNECT_RETRY = 3;
exports.CDP_CONNECT_INTERVAL_MS = 2000;
exports.WORKBENCH_URL_KEYWORDS = ['workbench', 'solo-lite', 'index.html', 'renderer'];
exports.SKIN_STYLE_TAG_BASE = 'trae-skin';
//# sourceMappingURL=constants.js.map