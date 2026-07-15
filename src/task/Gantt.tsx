import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { TaskItem, Goal } from './types';
import type { Theme } from './util';
import { addDays, depthBg, depthColor, DAY_W, fmt, LABEL_W, parseD, ROW_H, today } from './util';
import { EditCell } from './EditCell';

interface FlatTask extends TaskItem {
  depth: number;
}

interface Props {
  tasks: TaskItem[];
  goals: Goal[];
  theme: Theme;
  onUpdateTask: (id: string, patch: Partial<TaskItem>) => void;
  onToggleDone: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onAddTask: () => void;
  onReorder: (id: string, toIdx: number, idsInView: string[]) => void;
}

type DragKind = 'bar' | 'resize-l' | 'resize-r';

interface DragState {
  taskId: string;
  kind: DragKind;
  startX: number;
  startY: number;
  origStart: string;
  origDue: string;
  origLeft: number;
  origWidth: number;
  axis: 'h' | 'v' | null;
  fromIdx: number;
  curIdx: number;
  lastDX: number;
}

function buildFlat(tasks: TaskItem[]): FlatTask[] {
  const map = new Map<string, FlatTask & { children: FlatTask[] }>();
  tasks.forEach((t) => map.set(t.id, { ...t, depth: 0, children: [] }));
  const roots: (FlatTask & { children: FlatTask[] })[] = [];
  tasks.forEach((t) => {
    const node = map.get(t.id)!;
    if (t.parentId && map.has(t.parentId)) {
      map.get(t.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });
  const out: FlatTask[] = [];
  const walk = (
    nodes: (FlatTask & { children: FlatTask[] })[],
    depth: number,
  ): void => {
    nodes
      .slice()
      .sort((a, b) => a.order - b.order)
      .forEach((n) => {
        out.push({ ...n, depth });
        if (n.children.length) walk(n.children, depth + 1);
      });
  };
  walk(roots, 0);
  return out;
}

export function Gantt({
  tasks,
  goals,
  theme,
  onUpdateTask,
  onToggleDone,
  onDeleteTask,
  onAddTask,
  onReorder,
}: Props) {
  const flat = useMemo(() => buildFlat(tasks).filter((t) => t.start && t.due), [tasks]);
  const containerRef = useRef<HTMLDivElement>(null);
  const barRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragRef = useRef<DragState | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropIdx, setDropIdx] = useState<number | null>(null);
  const flatRef = useRef<FlatTask[]>(flat);
  flatRef.current = flat;

  const { minD, totalDays } = useMemo(() => {
    if (!flat.length) {
      const m = new Date();
      m.setDate(m.getDate() - 1);
      return { minD: m, totalDays: 28 };
    }
    const ss = flat.map((t) => parseD(t.start).getTime());
    const es = flat.map((t) => parseD(t.due).getTime());
    const mn = new Date(Math.min(...ss));
    mn.setDate(mn.getDate() - 2);
    const mx = new Date(Math.max(...es));
    mx.setDate(mx.getDate() + 4);
    return { minD: mn, totalDays: Math.ceil((mx.getTime() - mn.getTime()) / 86400000) };
  }, [flat]);

  const minDTime = minD.getTime();
  const tdy = today();

  const dayHeaders = useMemo(() => {
    const h: { label: string; isToday: boolean; isSat: boolean; isSun: boolean }[] = [];
    for (let i = 0; i <= totalDays; i++) {
      const d = addDays(minD, i);
      h.push({
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        isToday: fmt(d) === tdy,
        isSat: d.getDay() === 6,
        isSun: d.getDay() === 0,
      });
    }
    return h;
  }, [minD, totalDays, tdy]);

  useEffect(() => {
    let raf: number | null = null;

    const findRowIdx = (y: number): number | null => {
      const c = containerRef.current;
      if (!c) return null;
      const rows = c.querySelectorAll<HTMLElement>('[data-gidx]');
      let best: number | null = null;
      let bd = Infinity;
      rows.forEach((r) => {
        const rect = r.getBoundingClientRect();
        const dist = Math.abs(y - (rect.top + rect.height / 2));
        if (dist < bd) {
          bd = dist;
          best = parseInt(r.dataset.gidx ?? '-1', 10);
        }
      });
      return best;
    };

    const apply = (d: DragState): void => {
      const bar = barRefs.current.get(d.taskId);
      if (!bar) return;
      if (d.kind === 'bar' && d.axis === 'h') {
        bar.style.transform = `translateX(${d.lastDX}px)`;
      } else if (d.kind === 'resize-r') {
        const newW = Math.max(d.origWidth + d.lastDX, 18);
        bar.style.width = `${newW}px`;
      } else if (d.kind === 'resize-l') {
        const cappedDx = Math.min(d.lastDX, d.origWidth - 18);
        bar.style.transform = `translateX(${cappedDx}px)`;
        bar.style.width = `${d.origWidth - cappedDx}px`;
      }
    };

    const onMove = (e: PointerEvent): void => {
      const d = dragRef.current;
      if (!d) return;
      if (e.cancelable) e.preventDefault();
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (!d.axis) {
        if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
          d.axis = Math.abs(dy) > Math.abs(dx) * 0.8 ? 'v' : 'h';
        } else {
          return;
        }
      }
      d.lastDX = dx;
      if ((d.kind === 'bar' && d.axis === 'v')) {
        if (raf != null) return;
        raf = requestAnimationFrame(() => {
          raf = null;
          const d2 = dragRef.current;
          if (!d2) return;
          const ti = findRowIdx(e.clientY);
          if (ti !== null && ti !== d2.curIdx) {
            d2.curIdx = ti;
            setDropIdx(ti);
          }
        });
      } else {
        if (raf != null) return;
        raf = requestAnimationFrame(() => {
          raf = null;
          const d2 = dragRef.current;
          if (!d2) return;
          apply(d2);
        });
      }
    };

    const onUp = (): void => {
      const d = dragRef.current;
      dragRef.current = null;
      if (raf != null) {
        cancelAnimationFrame(raf);
        raf = null;
      }
      if (!d) return;
      const bar = barRefs.current.get(d.taskId);
      if (bar) {
        bar.style.transform = '';
        bar.style.width = '';
      }
      const days = Math.round(d.lastDX / DAY_W);
      if (d.kind === 'bar' && d.axis === 'h' && days !== 0) {
        onUpdateTask(d.taskId, {
          start: fmt(addDays(d.origStart, days)),
          due: fmt(addDays(d.origDue, days)),
        });
      } else if (d.kind === 'resize-r' && days !== 0) {
        const ne = fmt(addDays(d.origDue, days));
        if (ne >= d.origStart) onUpdateTask(d.taskId, { due: ne });
      } else if (d.kind === 'resize-l' && days !== 0) {
        const ns = fmt(addDays(d.origStart, days));
        if (ns <= d.origDue) onUpdateTask(d.taskId, { start: ns });
      } else if (d.kind === 'bar' && d.axis === 'v' && d.curIdx !== d.fromIdx) {
        const ids = flatRef.current.map((t) => t.id);
        onReorder(d.taskId, d.curIdx, ids);
      }
      setDraggingId(null);
      setDropIdx(null);
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      if (raf != null) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [onUpdateTask, onReorder]);

  const startDrag = (
    e: React.PointerEvent<HTMLDivElement>,
    task: FlatTask,
    kind: DragKind,
  ): void => {
    e.preventDefault();
    e.stopPropagation();
    const sTime = parseD(task.start).getTime();
    const eTime = parseD(task.due).getTime();
    const offDays = (sTime - minDTime) / 86400000;
    const spanDays = Math.max((eTime - sTime) / 86400000, 0.5);
    const fromIdx = flatRef.current.findIndex((t) => t.id === task.id);
    dragRef.current = {
      taskId: task.id,
      kind,
      startX: e.clientX,
      startY: e.clientY,
      origStart: task.start,
      origDue: task.due,
      origLeft: LABEL_W + offDays * DAY_W + 1,
      origWidth: Math.max(spanDays * DAY_W - 2, 32),
      axis: null,
      fromIdx,
      curIdx: fromIdx,
      lastDX: 0,
    };
    setDraggingId(task.id);
    setDropIdx(fromIdx);
  };

  const setBarRef = (id: string, el: HTMLDivElement | null): void => {
    if (el) barRefs.current.set(id, el);
    else barRefs.current.delete(id);
  };

  const goalLabel = (id: string | null): string | null => {
    if (!id) return null;
    return goals.find((g) => g.id === id)?.title ?? null;
  };

  const todayOff = (Date.now() - minDTime) / 86400000;

  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 12,
        overflow: 'hidden',
        boxShadow: '0 1px 4px rgba(0,0,0,.06)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderBottom: '1px solid #f1f5f9' }}>
        <span style={{ fontSize: 11, color: '#6b7280' }}>
          バー：左右ドラッグで期間移動 · 上下で並び替え · 両端でリサイズ
        </span>
        <button
          onClick={onAddTask}
          style={{
            background: theme.p,
            color: '#fff',
            border: 'none',
            padding: '5px 12px',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          ＋ タスク追加
        </button>
      </div>
      <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <div ref={containerRef} style={{ minWidth: LABEL_W + DAY_W * (totalDays + 1) }}>
          {/* header */}
          <div style={{ display: 'flex', borderBottom: '2px solid #e5e7eb', background: '#f8fafc', position: 'sticky', top: 0, zIndex: 4 }}>
            <div style={{ width: LABEL_W, flexShrink: 0, padding: '9px 10px', fontWeight: 700, fontSize: 11, color: '#374151' }}>
              タスク
            </div>
            {dayHeaders.map((d, i) => {
              const cellStyle: CSSProperties = {
                width: DAY_W,
                flexShrink: 0,
                textAlign: 'center',
                fontSize: 10,
                fontWeight: d.isToday ? 700 : 400,
                color: d.isToday ? theme.p : d.isSun ? '#ef4444' : d.isSat ? '#3b82f6' : '#6b7280',
                background: d.isToday ? theme.bg : d.isSun ? '#fff5f5' : d.isSat ? '#eff6ff' : 'transparent',
                borderRight: '1px solid #f1f5f9',
                padding: '9px 0',
              };
              return (
                <div key={i} style={cellStyle}>
                  {d.label}
                </div>
              );
            })}
          </div>

          {/* rows */}
          {flat.length === 0 && (
            <div style={{ padding: 24, textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
              タスクを追加すると、ここにガントが表示されます。
            </div>
          )}
          {flat.map((task, ri) => {
            const depth = task.depth;
            const col = depthColor(depth);
            const bg = depthBg(depth);
            const sTime = parseD(task.start).getTime();
            const eTime = parseD(task.due).getTime();
            const offDays = (sTime - minDTime) / 86400000;
            const spanDays = Math.max((eTime - sTime) / 86400000, 0.5);
            const isDragging = draggingId === task.id;
            const isDropTarget = dropIdx === ri && draggingId && draggingId !== task.id;
            const gLabel = goalLabel(task.goalId);

            const rowStyle: CSSProperties = {
              display: 'flex',
              borderBottom: '1px solid #f1f5f9',
              background: isDragging ? '#fef9c3' : isDropTarget ? '#dbeafe' : bg,
              height: ROW_H,
              alignItems: 'center',
              position: 'relative',
              borderLeft: depth > 0 ? `3px solid ${col}` : 'none',
              boxShadow: isDragging ? '0 4px 16px rgba(0,0,0,.12)' : 'none',
              zIndex: isDragging ? 20 : 1,
              transition: isDragging ? 'none' : 'background .12s',
            };

            return (
              <div key={task.id} data-gidx={ri} style={rowStyle}>
                {isDropTarget && (
                  <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 2, background: theme.p, zIndex: 30 }} />
                )}
                <div
                  style={{
                    width: LABEL_W,
                    flexShrink: 0,
                    borderRight: '1px solid #e5e7eb',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    paddingLeft: 6 + depth * 16,
                    paddingRight: 4,
                    height: '100%',
                  }}
                >
                  <div onPointerDown={(e) => e.stopPropagation()} style={{ flexShrink: 0 }}>
                    <input
                      type="checkbox"
                      checked={task.done}
                      onChange={() => onToggleDone(task.id)}
                      style={{ accentColor: theme.p, width: 15, height: 15, cursor: 'pointer' }}
                    />
                  </div>
                  {depth > 0 && <span style={{ color: col, fontSize: 9, flexShrink: 0 }}>└</span>}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <EditCell
                      value={task.title}
                      onCommit={(v) => onUpdateTask(task.id, { title: v })}
                      style={{
                        fontSize: 12,
                        fontWeight: depth === 0 ? 700 : 400,
                        color: task.done ? '#9ca3af' : '#111827',
                        textDecoration: task.done ? 'line-through' : 'none',
                      }}
                    />
                    {gLabel && (
                      <div style={{ fontSize: 9, color: theme.s, marginLeft: 4, marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        🎯 {gLabel}
                      </div>
                    )}
                  </div>
                  <button
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => onDeleteTask(task.id)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 14, padding: 2 }}
                    title="削除"
                  >
                    ×
                  </button>
                </div>
                {/* today line */}
                {todayOff >= 0 && todayOff <= totalDays && (
                  <div
                    style={{
                      position: 'absolute',
                      left: LABEL_W + todayOff * DAY_W + DAY_W / 2,
                      top: 0,
                      bottom: 0,
                      width: 2,
                      background: theme.p,
                      opacity: 0.25,
                      zIndex: 2,
                      pointerEvents: 'none',
                    }}
                  />
                )}
                {/* bar */}
                <div
                  ref={(el) => setBarRef(task.id, el)}
                  style={{
                    position: 'absolute',
                    left: LABEL_W + offDays * DAY_W + 1,
                    width: Math.max(spanDays * DAY_W - 2, 32),
                    top: (ROW_H - 28) / 2,
                    height: 28,
                    zIndex: 5,
                    display: 'flex',
                    opacity: task.done ? 0.35 : isDragging ? 0.75 : 1,
                    willChange: isDragging ? 'transform' : 'auto',
                  }}
                >
                  <div
                    onPointerDown={(e) => startDrag(e, task, 'resize-l')}
                    style={{
                      width: 14,
                      flexShrink: 0,
                      background: col + '99',
                      borderRadius: '8px 0 0 8px',
                      cursor: 'ew-resize',
                      touchAction: 'none',
                    }}
                  />
                  <div
                    onPointerDown={(e) => startDrag(e, task, 'bar')}
                    style={{
                      flex: 1,
                      background: col,
                      cursor: 'grab',
                      display: 'flex',
                      alignItems: 'center',
                      paddingLeft: 6,
                      overflow: 'hidden',
                      minWidth: 0,
                      touchAction: 'none',
                      userSelect: 'none',
                    }}
                  >
                    <span style={{ fontSize: 9, color: '#fff', fontWeight: 700, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                      {task.title}
                    </span>
                  </div>
                  <div
                    onPointerDown={(e) => startDrag(e, task, 'resize-r')}
                    style={{
                      width: 14,
                      flexShrink: 0,
                      background: col + '99',
                      borderRadius: '0 8px 8px 0',
                      cursor: 'ew-resize',
                      touchAction: 'none',
                    }}
                  />
                </div>
              </div>
            );
          })}
          <div
            onClick={onAddTask}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 12px',
              borderTop: '1px dashed #e5e7eb',
              cursor: 'pointer',
              color: '#9ca3af',
              fontSize: 12,
            }}
          >
            <span style={{ fontSize: 16 }}>＋</span> タスクを追加
          </div>
        </div>
      </div>
    </div>
  );
}
