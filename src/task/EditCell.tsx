import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';

interface Props {
  value: string | number | null | undefined;
  onCommit: (next: string) => void;
  type?: 'text' | 'select' | 'date' | 'number' | 'textarea';
  opts?: ReadonlyArray<string>;
  placeholder?: string;
  style?: CSSProperties;
}

const safe = (v: unknown): string => (v == null ? '' : String(v));

export function EditCell({
  value,
  onCommit,
  type = 'text',
  opts = [],
  placeholder = '—',
  style,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [local, setLocal] = useState(safe(value));

  useEffect(() => {
    if (!editing) setLocal(safe(value));
  }, [value, editing]);

  const commit = (val?: string): void => {
    const f = val !== undefined ? val : local;
    setEditing(false);
    if (f !== safe(value)) onCommit(f);
  };

  if (!editing) {
    return (
      <div
        onClick={() => {
          setLocal(safe(value));
          setEditing(true);
        }}
        style={{
          minHeight: 24,
          padding: '2px 4px',
          cursor: 'text',
          borderRadius: 4,
          border: '1px solid transparent',
          ...style,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = '#bfdbfe';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'transparent';
        }}
      >
        {safe(value) || (
          <span style={{ color: '#9ca3af', fontSize: 12 }}>{placeholder}</span>
        )}
      </div>
    );
  }

  const baseInput: CSSProperties = {
    width: '100%',
    padding: '2px 4px',
    borderRadius: 4,
    border: '1px solid #6366f1',
    fontSize: 13,
    outline: 'none',
    background: '#fff',
  };

  if (type === 'select') {
    return (
      <select
        autoFocus
        value={local}
        onChange={(e) => commit(e.target.value)}
        onBlur={() => commit()}
        style={baseInput}
      >
        {opts.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  }

  if (type === 'textarea') {
    return (
      <textarea
        autoFocus
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={() => commit()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setEditing(false);
            setLocal(safe(value));
          }
        }}
        rows={3}
        style={{ ...baseInput, resize: 'vertical', minHeight: 60 }}
      />
    );
  }

  return (
    <input
      autoFocus
      type={type === 'number' ? 'number' : type === 'date' ? 'date' : 'text'}
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => commit()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit();
        if (e.key === 'Escape') {
          setEditing(false);
          setLocal(safe(value));
        }
      }}
      placeholder={placeholder}
      style={baseInput}
    />
  );
}
