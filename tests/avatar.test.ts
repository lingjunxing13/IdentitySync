import { expect, it } from 'vitest';
import { centeredCrop, cropBounds, openAvatar } from '../src/avatar';

it.each([
  { width: 900, height: 300 },
  { width: 300, height: 900 },
  { width: 300, height: 300 },
])('居中裁剪与边缘限制 $width × $height', size => {
  const center = centeredCrop(size);
  expect(cropBounds(size, center)).toEqual({ x: size.width / 2, y: size.height / 2, side: 300, zoom: 1 });
  expect(cropBounds(size, { x: -100, y: 1000, zoom: 3 }))
    .toEqual({ x: 50, y: size.height - 50, side: 100, zoom: 3 });
  expect(cropBounds(size, { ...center, zoom: 9 }).side).toBe(75);
  expect(cropBounds(size, { ...center, zoom: 0 }).side).toBe(300);
});

it('解码前拒绝超大文件和非图片', async () => {
  await expect(openAvatar(new File(['data'], 'a.txt', { type: 'text/plain' }))).rejects.toThrow('PNG');
  await expect(openAvatar(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'a.png', { type: 'image/png' }))).rejects.toThrow('5 MB');
});
