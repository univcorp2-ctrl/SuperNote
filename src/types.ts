export interface Note {
  id: string;
  title: string;
  canvasData: string; // base64 image data
  createdAt: number;
  updatedAt: number;
}

export type Tool = 'pen' | 'eraser';

export interface DrawSettings {
  tool: Tool;
  color: string;
  size: number;
}
