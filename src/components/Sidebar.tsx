import { useState } from 'react';
import type { Note } from '../types';

interface Props {
  notes: Note[];
  activeNoteId: string | null;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
}

export function Sidebar({
  notes,
  activeNoteId,
  onSelect,
  onCreate,
  onDelete,
  onRename,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const startEdit = (note: Note, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(note.id);
    setEditTitle(note.title);
  };

  const commitEdit = (id: string) => {
    if (editTitle.trim()) onRename(id, editTitle.trim());
    setEditingId(null);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span className="app-title">SuperNote</span>
        <button className="btn-new" onClick={onCreate} title="新しいノート">
          ＋
        </button>
      </div>

      <ul className="note-list">
        {notes.length === 0 && (
          <li className="empty-hint">「＋」でノートを作成</li>
        )}
        {notes.map((note) => (
          <li
            key={note.id}
            className={`note-item ${note.id === activeNoteId ? 'active' : ''}`}
            onClick={() => onSelect(note.id)}
          >
            {editingId === note.id ? (
              <input
                className="title-input"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onBlur={() => commitEdit(note.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitEdit(note.id);
                  if (e.key === 'Escape') setEditingId(null);
                }}
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <>
                <div className="note-info">
                  <span className="note-title">{note.title}</span>
                  <span className="note-date">
                    {new Date(note.updatedAt).toLocaleDateString('ja-JP')}
                  </span>
                </div>
                <div className="note-actions">
                  <button
                    className="btn-icon"
                    onClick={(e) => startEdit(note, e)}
                    title="名前を変更"
                  >
                    ✏️
                  </button>
                  <button
                    className="btn-icon btn-delete"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`「${note.title}」を削除しますか？`))
                        onDelete(note.id);
                    }}
                    title="削除"
                  >
                    🗑️
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </aside>
  );
}
