import { useEffect, useRef } from 'react';
import type { DrawSettings } from '../types';
import { useCanvas } from '../hooks/useCanvas';

interface Props {
  noteId: string;
  initialData: string;
  settings: DrawSettings;
  onSave: (data: string) => void;
}

export function Canvas({ noteId, initialData, settings, onSave }: Props) {
  const { canvasRef, loadImage, clearCanvas } = useCanvas(settings, onSave);
  const prevNoteId = useRef<string | null>(null);

  // Load saved drawing when note changes
  useEffect(() => {
    if (prevNoteId.current !== noteId) {
      prevNoteId.current = noteId;
      loadImage(initialData);
    }
  }, [noteId, initialData, loadImage]);

  // Expose clearCanvas via window event
  useEffect(() => {
    const handler = () => clearCanvas();
    window.addEventListener(`clear-canvas-${noteId}`, handler);
    return () => window.removeEventListener(`clear-canvas-${noteId}`, handler);
  }, [noteId, clearCanvas]);

  return (
    <div className="canvas-wrapper">
      <canvas
        ref={canvasRef}
        width={2400}
        height={1600}
        className="drawing-canvas"
        style={{
          cursor: settings.tool === 'eraser' ? 'cell' : 'crosshair',
        }}
      />
    </div>
  );
}
