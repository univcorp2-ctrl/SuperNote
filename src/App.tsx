import { useState } from 'react';
import { useNotes } from './hooks/useNotes';
import { Sidebar } from './components/Sidebar';
import { Toolbar } from './components/Toolbar';
import { Canvas } from './components/Canvas';
import type { DrawSettings } from './types';
import './App.css';

export default function App() {
  const {
    notes,
    activeNote,
    activeNoteId,
    setActiveNoteId,
    createNote,
    deleteNote,
    updateNoteCanvas,
    renameNote,
  } = useNotes();

  const [settings, setSettings] = useState<DrawSettings>({
    tool: 'pen',
    color: '#1a1a1a',
    size: 4,
  });

  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleClear = () => {
    if (!activeNoteId) return;
    if (confirm('このノートの内容をクリアしますか？')) {
      window.dispatchEvent(new Event(`clear-canvas-${activeNoteId}`));
    }
  };

  const handleExport = () => {
    if (!activeNote?.canvasData) return;
    const a = document.createElement('a');
    a.href = activeNote.canvasData;
    a.download = `${activeNote.title}.png`;
    a.click();
  };

  return (
    <div className="app">
      <button
        className="sidebar-toggle"
        onClick={() => setSidebarOpen((v) => !v)}
        title="サイドバー"
      >
        ☰
      </button>

      {sidebarOpen && (
        <Sidebar
          notes={notes}
          activeNoteId={activeNoteId}
          onSelect={(id) => {
            setActiveNoteId(id);
            if (window.innerWidth <= 768) setSidebarOpen(false);
          }}
          onCreate={createNote}
          onDelete={deleteNote}
          onRename={renameNote}
        />
      )}

      <main className="main">
        {activeNote ? (
          <>
            <Toolbar
              settings={settings}
              onChange={(patch) => setSettings((s) => ({ ...s, ...patch }))}
              onClear={handleClear}
              onExport={handleExport}
            />
            <Canvas
              key={activeNote.id}
              noteId={activeNote.id}
              initialData={activeNote.canvasData}
              settings={settings}
              onSave={(data) => updateNoteCanvas(activeNote.id, data)}
            />
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📝</div>
            <p>「＋」をクリックして新しいノートを作成してください</p>
            <button className="btn-create" onClick={createNote}>
              ノートを作成
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
