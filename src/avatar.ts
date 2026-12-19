export const avatarSize = 512;
export interface Crop { x: number; y: number; zoom: number }

export async function openAvatar(file: File): Promise<ImageBitmap> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error('请选择 5 MB 以内的 PNG、JPEG 或 WebP 图片。');
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('图片无法解码，请换一张图片。');
  });
  if (bitmap.width * bitmap.height > 25_000_000) {
    bitmap.close();
    throw new Error('图片过大，请使用 2500 万像素以内的图片。');
  }
  return bitmap;
}

export function centeredCrop({ width, height }: Pick<ImageBitmap, 'width' | 'height'>): Crop {
  return { x: width / 2, y: height / 2, zoom: 1 };
}

// Keep the center in source pixels so zooming preserves the subject.
export function cropBounds({ width, height }: Pick<ImageBitmap, 'width' | 'height'>, crop: Crop) {
  const zoom = Math.max(1, Math.min(4, crop.zoom));
  const side = Math.min(width, height) / zoom;
  const x = Math.max(side / 2, Math.min(width - side / 2, crop.x));
  const y = Math.max(side / 2, Math.min(height - side / 2, crop.y));
  return { x, y, zoom, side };
}

export function exportCrop(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('图片处理失败，请重新选择图片。')), 'image/png'
  ));
}
