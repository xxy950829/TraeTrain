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
exports.MAX_IMAGE_BYTES = void 0;
exports.mimeFromExt = mimeFromExt;
exports.compressImageToDataUri = compressImageToDataUri;
exports.imageToDataUri = imageToDataUri;
exports.resolveImageSrc = resolveImageSrc;
const fs = __importStar(require("fs-extra"));
const path = __importStar(require("path"));
exports.MAX_IMAGE_BYTES = 500 * 1024;
/** 压缩目标：最长边 ≤ 此值 */
const COMPRESS_MAX_DIM = 1920;
/** 压缩目标：jpeg 质量 */
const COMPRESS_QUALITY = 80;
function mimeFromExt(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    switch (ext) {
        case '.jpg':
        case '.jpeg':
            return 'image/jpeg';
        case '.png':
            return 'image/png';
        case '.webp':
            return 'image/webp';
        case '.gif':
            return 'image/gif';
        case '.svg':
            return 'image/svg+xml';
        default:
            return 'application/octet-stream';
    }
}
/**
 * 用 sharp 将图片缩放并转为 jpeg，再 base64 编码为 data URI。
 * 用于把过大的位图照片压缩到可内联的体积。
 */
async function compressImageToDataUri(absPath, maxDim = COMPRESS_MAX_DIM, quality = COMPRESS_QUALITY) {
    const sharp = require('sharp');
    const buf = await sharp(absPath)
        .resize({ width: maxDim, height: maxDim, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality, mozjpeg: true })
        .toBuffer();
    return `data:image/jpeg;base64,${buf.toString('base64')}`;
}
async function imageToDataUri(absPath) {
    const buf = await fs.readFile(absPath);
    const mime = mimeFromExt(absPath);
    // SVG 保持 utf8 内联
    if (mime === 'image/svg+xml') {
        return `data:${mime};utf8,${encodeURIComponent(buf.toString('utf8'))}`;
    }
    // 位图：超阈值则压缩为 jpeg，否则原样内联
    if (buf.length > exports.MAX_IMAGE_BYTES) {
        console.log(`图片较大 (${(buf.length / 1024).toFixed(0)}KB > 500KB)，自动压缩: ${absPath}`);
        try {
            return await compressImageToDataUri(absPath);
        }
        catch (err) {
            console.warn(`压缩失败，回退原样内联 ${absPath}: ${err.message}`);
        }
    }
    return `data:${mime};base64,${buf.toString('base64')}`;
}
async function resolveImageSrc(skinDir, src) {
    if (!src)
        return null;
    if (src.startsWith('data:') || src.startsWith('http'))
        return src;
    const abs = path.isAbsolute(src) ? src : path.join(skinDir, src);
    if (!(await fs.pathExists(abs))) {
        console.warn(`背景图片不存在: ${abs}`);
        return null;
    }
    try {
        return await imageToDataUri(abs);
    }
    catch (err) {
        console.warn(`读取背景图片失败 ${abs}: ${err.message}`);
        return null;
    }
}
//# sourceMappingURL=base64Utils.js.map