import * as fs from 'fs-extra';
import * as path from 'path';

export const MAX_IMAGE_BYTES = 500 * 1024;

/** 压缩目标：最长边 ≤ 此值 */
const COMPRESS_MAX_DIM = 1920;
/** 压缩目标：jpeg 质量 */
const COMPRESS_QUALITY = 80;

export function mimeFromExt(filePath: string): string {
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
export async function compressImageToDataUri(
  absPath: string,
  maxDim = COMPRESS_MAX_DIM,
  quality = COMPRESS_QUALITY,
): Promise<string> {
  const sharp: any = require('sharp');
  const buf: Buffer = await sharp(absPath)
    .resize({ width: maxDim, height: maxDim, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality, mozjpeg: true })
    .toBuffer();
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

export async function imageToDataUri(absPath: string): Promise<string> {
  const buf = await fs.readFile(absPath);
  const mime = mimeFromExt(absPath);

  // SVG 保持 utf8 内联
  if (mime === 'image/svg+xml') {
    return `data:${mime};utf8,${encodeURIComponent(buf.toString('utf8'))}`;
  }

  // 位图：超阈值则压缩为 jpeg，否则原样内联
  if (buf.length > MAX_IMAGE_BYTES) {
    console.log(`图片较大 (${(buf.length / 1024).toFixed(0)}KB > 500KB)，自动压缩: ${absPath}`);
    try {
      return await compressImageToDataUri(absPath);
    } catch (err) {
      console.warn(`压缩失败，回退原样内联 ${absPath}: ${(err as Error).message}`);
    }
  }
  return `data:${mime};base64,${buf.toString('base64')}`;
}

export async function resolveImageSrc(
  skinDir: string,
  src: string,
): Promise<string | null> {
  if (!src) return null;
  if (src.startsWith('data:') || src.startsWith('http')) return src;
  const abs = path.isAbsolute(src) ? src : path.join(skinDir, src);
  if (!(await fs.pathExists(abs))) {
    console.warn(`背景图片不存在: ${abs}`);
    return null;
  }
  try {
    return await imageToDataUri(abs);
  } catch (err) {
    console.warn(`读取背景图片失败 ${abs}: ${(err as Error).message}`);
    return null;
  }
}
