import type { DrawSettings, Tool } from '../types';

const COLORS = [
  '#1a1a1a',
  '#e74c3c',
  '#3498db',
  '#2ecc71',
  '#f39c12',
  '#9b59b6',
  '#1abc9c',
  '#e67e22',
];

const SIZES = [2, 4, 8, 14];

interface Props {
  settings: DrawSettings;
  onChange: (s: Partial<DrawSettings>) => void;
  onClear: () => void;
  onExport: () => void;
}

export function Toolbar({ settings, onChange, onClear, onExport }: Props) {
  const setTool = (tool: Tool) => onChange({ tool });

  return (
    <div className="toolbar">
      {/* Tools */}
      <div className="tool-group">
        <button
          className={`tool-btn ${settings.tool === 'pen' ? 'active' : ''}`}
          onClick={() => setTool('pen')}
          title="ペン"
        >
          🖊️
        </button>
        <button
          className={`tool-btn ${settings.tool === 'eraser' ? 'active' : ''}`}
          onClick={() => setTool('eraser')}
          title="消しゴム"
        >
          🧹
        </button>
      </div>

      <div className="divider" />

      {/* Color picker */}
      <div className="tool-group colors">
        {COLORS.map((c) => (
          <button
            key={c}
            className={`color-btn ${settings.color === c && settings.tool === 'pen' ? 'selected' : ''}`}
            style={{ background: c }}
            onClick={() => onChange({ color: c, tool: 'pen' })}
            title={c}
          />
        ))}
        <input
          type="color"
          className="color-custom"
          value={settings.color}
          onChange={(e) => onChange({ color: e.target.value, tool: 'pen' })}
          title="カスタムカラー"
        />
      </div>

      <div className="divider" />

      {/* Brush size */}
      <div className="tool-group sizes">
        {SIZES.map((s) => (
          <button
            key={s}
            className={`size-btn ${settings.size === s ? 'active' : ''}`}
            onClick={() => onChange({ size: s })}
            title={`サイズ ${s}`}
          >
            <span
              className="size-dot"
              style={{
                width: Math.min(s * 2.5, 24),
                height: Math.min(s * 2.5, 24),
                background: settings.tool === 'eraser' ? '#aaa' : settings.color,
              }}
            />
          </button>
        ))}
      </div>

      <div className="divider" />

      {/* Actions */}
      <div className="tool-group">
        <button className="tool-btn" onClick={onClear} title="クリア">
          🗑️
        </button>
        <button className="tool-btn" onClick={onExport} title="画像として保存">
          💾
        </button>
      </div>
    </div>
  );
}
