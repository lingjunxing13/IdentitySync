import React, { useLayoutEffect, useRef, useState } from 'react';
import { avatarSize, centeredCrop, cropBounds, exportCrop } from '../../src/avatar';

interface Props {
  image: ImageBitmap;
  onApply: (png: Promise<Blob>) => void;
  onCancel: () => void;
}

export function AvatarCrop({ image, onApply, onCancel }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; left: number; top: number; x: number; y: number } | null>(null);
  const [crop, setCrop] = useState(() => centeredCrop(image));
  const { x, y, side, zoom } = cropBounds(image, crop);
  useLayoutEffect(() => {
    const ctx = canvas.current!.getContext('2d')!;
    ctx.clearRect(0, 0, avatarSize, avatarSize);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, x - side / 2, y - side / 2, side, side, 0, 0, avatarSize, avatarSize);
  }, [image, x, y, side]);

  return <div className="crop">
    <div className="section-heading">
      <h3>调整头像</h3>
      <button type="button" className="text" onClick={() => setCrop(centeredCrop(image))}>重置</button>
    </div>
    <div className="frame">
      <canvas ref={canvas} width={avatarSize} height={avatarSize} tabIndex={0}
        aria-label="裁剪预览，用方向键移动图片"
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, left: e.clientX, top: e.clientY, x, y };
        }}
        onLostPointerCapture={() => { drag.current = null; }}
        onPointerMove={e => {
          const start = drag.current;
          if (start?.id !== e.pointerId) return;
          const scale = side / e.currentTarget.getBoundingClientRect().width;
          setCrop(cropBounds(image, {
            x: start.x - (e.clientX - start.left) * scale,
            y: start.y - (e.clientY - start.top) * scale,
            zoom,
          }));
        }}
        onKeyDown={e => {
          const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
          const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp');
          if (!dx && !dy) return;
          e.preventDefault();
          const step = side / (e.shiftKey ? 10 : 100);
          setCrop(cropBounds(image, { x: x - dx * step, y: y - dy * step, zoom }));
        }}
      />
    </div>
    <p className="muted">拖动或用方向键微调。圆形预览，方形导出。</p>
    <label>缩放 <span className="scale">{Math.round(zoom * 100)}%</span>
      <input type="range" min="1" max="4" step="0.05" value={zoom} aria-label="缩放" aria-valuetext={`${Math.round(zoom * 100)}%`}
        onChange={e => setCrop(cropBounds(image, { x, y, zoom: e.target.valueAsNumber }))} />
    </label>
    <div className="actions">
      <button type="button" className="primary" onClick={() => onApply(exportCrop(canvas.current!))}>应用裁剪</button>
      <button type="button" onClick={onCancel}>取消裁剪</button>
    </div>
  </div>;
}
