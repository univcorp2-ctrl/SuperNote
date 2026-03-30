import { useRef, useEffect, useCallback } from 'react';
import type { DrawSettings } from '../types';

interface Point {
  x: number;
  y: number;
  pressure: number;
}

export function useCanvas(
  settings: DrawSettings,
  onSave: (data: string) => void
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const lastPoint = useRef<Point | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const getCtx = useCallback(() => {
    const canvas = canvasRef.current;
    return canvas ? canvas.getContext('2d') : null;
  }, []);

  const scheduleSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const canvas = canvasRef.current;
      if (canvas) onSave(canvas.toDataURL());
    }, 500);
  }, [onSave]);

  const getPoint = (e: PointerEvent, canvas: HTMLCanvasElement): Point => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      pressure: e.pressure > 0 ? e.pressure : 0.5,
    };
  };

  const drawStroke = useCallback(
    (from: Point, to: Point) => {
      const ctx = getCtx();
      if (!ctx) return;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (settings.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.lineWidth = settings.size * 3;
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = settings.color;
        // pressure-sensitive width
        ctx.lineWidth = settings.size * (0.5 + to.pressure * 1.5);
      }

      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.restore();
    },
    [settings, getCtx]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onPointerDown = (e: PointerEvent) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      isDrawing.current = true;
      lastPoint.current = getPoint(e, canvas);

      // dot on tap
      const ctx = getCtx();
      if (ctx && lastPoint.current) {
        const p = lastPoint.current;
        ctx.save();
        ctx.beginPath();
        if (settings.tool === 'eraser') {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.arc(p.x, p.y, settings.size * 1.5, 0, Math.PI * 2);
        } else {
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = settings.color;
          ctx.arc(p.x, p.y, settings.size * 0.5, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDrawing.current || !lastPoint.current) return;
      e.preventDefault();
      const current = getPoint(e, canvas);
      drawStroke(lastPoint.current, current);
      lastPoint.current = current;
    };

    const onPointerUp = () => {
      isDrawing.current = false;
      lastPoint.current = null;
      scheduleSave();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerUp);

    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerUp);
    };
  }, [drawStroke, getCtx, scheduleSave, settings]);

  const loadImage = useCallback((dataUrl: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!dataUrl) return;
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0);
    img.src = dataUrl;
  }, []);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      onSave('');
    }
  }, [onSave]);

  return { canvasRef, loadImage, clearCanvas };
}
