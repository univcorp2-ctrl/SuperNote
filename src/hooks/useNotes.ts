import { useState, useCallback } from 'react';
import type { Note } from '../types';

const STORAGE_KEY = 'supernote_notes';

function loadNotes(): Note[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveNotes(notes: Note[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>(loadNotes);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(
    () => loadNotes()[0]?.id ?? null
  );

  const createNote = useCallback(() => {
    const note: Note = {
      id: crypto.randomUUID(),
      title: `ノート ${new Date().toLocaleDateString('ja-JP')}`,
      canvasData: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setNotes((prev) => {
      const next = [note, ...prev];
      saveNotes(next);
      return next;
    });
    setActiveNoteId(note.id);
    return note.id;
  }, []);

  const deleteNote = useCallback((id: string) => {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      saveNotes(next);
      return next;
    });
    setActiveNoteId((prev) => {
      if (prev !== id) return prev;
      const remaining = loadNotes().filter((n) => n.id !== id);
      return remaining[0]?.id ?? null;
    });
  }, []);

  const updateNoteCanvas = useCallback((id: string, canvasData: string) => {
    setNotes((prev) => {
      const next = prev.map((n) =>
        n.id === id ? { ...n, canvasData, updatedAt: Date.now() } : n
      );
      saveNotes(next);
      return next;
    });
  }, []);

  const renameNote = useCallback((id: string, title: string) => {
    setNotes((prev) => {
      const next = prev.map((n) =>
        n.id === id ? { ...n, title, updatedAt: Date.now() } : n
      );
      saveNotes(next);
      return next;
    });
  }, []);

  const activeNote = notes.find((n) => n.id === activeNoteId) ?? null;

  return {
    notes,
    activeNote,
    activeNoteId,
    setActiveNoteId,
    createNote,
    deleteNote,
    updateNoteCanvas,
    renameNote,
  };
}
