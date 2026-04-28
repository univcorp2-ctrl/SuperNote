import { useCallback, useEffect, useMemo, useState } from 'react';
import type { TaskState, TaskItem, Goal, KPI, KPIEntry, DayLog, Issue, Learning, PipelineItem, TableColumn } from './types';
import { CATS, PRIS, addDays, fmt, today, uid } from './util';
import { loadState, saveState } from './storage';

function buildSeed(): TaskState {
  const t0 = today();
  const yearGoalId = uid();
  const qGoalId = uid();
  const kpi1 = uid();
  const kpi2 = uid();
  const baseTask = {
    done: false,
    parentId: null,
    noteId: null,
    tags: [] as string[],
  };
  const tableCols: TableColumn[] = [
    { id: uid(), key: 'title', label: 'タスク名', type: 'text', w: 220 },
    { id: uid(), key: 'category', label: 'カテゴリ', type: 'select', w: 90, opts: CATS },
    { id: uid(), key: 'priority', label: '優先度', type: 'select', w: 70, opts: PRIS },
    { id: uid(), key: 'start', label: '開始', type: 'date', w: 110 },
    { id: uid(), key: 'due', label: '期限', type: 'date', w: 110 },
  ];
  return {
    goals: [
      {
        id: yearGoalId,
        title: '今年の目標：プロダクトを軌道に乗せる',
        horizon: '年',
        start: t0,
        due: fmt(addDays(new Date(), 300)),
        parentGoalId: null,
        description: '',
        order: 1000,
      },
      {
        id: qGoalId,
        title: 'Q2：ベータ版リリース',
        horizon: '四半期',
        start: t0,
        due: fmt(addDays(new Date(), 90)),
        parentGoalId: yearGoalId,
        description: '',
        order: 2000,
      },
    ],
    kpis: [
      { id: kpi1, goalId: qGoalId, name: '登録ユーザー数', unit: '人', target: 100, cadence: '週' },
      { id: kpi2, goalId: qGoalId, name: '日次アクティブ', unit: '人', target: 30, cadence: '日' },
    ],
    kpiEntries: [],
    tasks: [
      {
        ...baseTask,
        id: uid(),
        title: 'Q2プロジェクト計画',
        category: '仕事',
        priority: '高',
        start: t0,
        due: fmt(addDays(new Date(), 7)),
        goalId: qGoalId,
        order: 1000,
      },
      {
        ...baseTask,
        id: uid(),
        title: '企画書作成',
        category: '仕事',
        priority: '高',
        start: t0,
        due: fmt(addDays(new Date(), 4)),
        goalId: qGoalId,
        order: 2000,
      },
      {
        ...baseTask,
        id: uid(),
        title: '英語学習（毎日30分）',
        category: '学習',
        priority: '中',
        start: t0,
        due: fmt(addDays(new Date(), 30)),
        goalId: null,
        order: 3000,
      },
      {
        ...baseTask,
        id: uid(),
        title: 'ジム',
        category: '健康',
        priority: '中',
        start: fmt(addDays(new Date(), 1)),
        due: fmt(addDays(new Date(), 1)),
        goalId: null,
        order: 4000,
      },
    ],
    logs: [],
    issues: [],
    learnings: [],
    pipeline: [],
    tableCols,
  };
}

export interface TaskApi {
  state: TaskState;
  setTask: (id: string, patch: Partial<TaskItem>) => void;
  setTasks: (updater: (prev: TaskItem[]) => TaskItem[]) => void;
  addTask: (patch: Partial<TaskItem>) => TaskItem;
  deleteTask: (id: string) => void;
  toggleDone: (id: string) => void;
  reorderTasks: (id: string, toIdx: number, idsInView: string[]) => void;

  setGoal: (id: string, patch: Partial<Goal>) => void;
  addGoal: (patch: Partial<Goal>) => Goal;
  deleteGoal: (id: string) => void;

  setKPI: (id: string, patch: Partial<KPI>) => void;
  addKPI: (patch: Partial<KPI>) => KPI;
  deleteKPI: (id: string) => void;
  addKPIEntry: (entry: Omit<KPIEntry, 'id'>) => void;
  deleteKPIEntry: (id: string) => void;

  upsertLog: (log: DayLog) => void;
  deleteLog: (id: string) => void;

  setIssue: (id: string, patch: Partial<Issue>) => void;
  addIssue: () => void;
  deleteIssue: (id: string) => void;

  setLearning: (id: string, patch: Partial<Learning>) => void;
  addLearning: () => void;
  deleteLearning: (id: string) => void;

  setPipelineItem: (id: string, patch: Partial<PipelineItem>) => void;
  addPipelineItem: (item: Omit<PipelineItem, 'id'>) => void;
  deletePipelineItem: (id: string) => void;

  setTableCols: (cols: TableColumn[]) => void;
  resetAll: () => void;
}

export function useTaskState(): TaskApi {
  const [state, setState] = useState<TaskState>(() => loadState(buildSeed()));

  useEffect(() => {
    saveState(state);
  }, [state]);

  const update = useCallback(<K extends keyof TaskState>(key: K, value: TaskState[K]) => {
    setState((s) => ({ ...s, [key]: value }));
  }, []);

  const setTask = useCallback<TaskApi['setTask']>((id, patch) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const setTasks = useCallback<TaskApi['setTasks']>((updater) => {
    setState((s) => ({ ...s, tasks: updater(s.tasks) }));
  }, []);

  const addTask = useCallback<TaskApi['addTask']>((patch) => {
    const t: TaskItem = {
      id: uid(),
      title: patch.title ?? '新しいタスク',
      category: patch.category ?? '仕事',
      priority: patch.priority ?? '中',
      start: patch.start ?? today(),
      due: patch.due ?? fmt(addDays(new Date(), 3)),
      done: false,
      parentId: patch.parentId ?? null,
      goalId: patch.goalId ?? null,
      noteId: patch.noteId ?? null,
      tags: patch.tags ?? [],
      order: Date.now(),
    };
    setState((s) => ({ ...s, tasks: [...s.tasks, t] }));
    return t;
  }, []);

  const collectDescendants = (tasks: TaskItem[], id: string): string[] => {
    const out: string[] = [];
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop()!;
      tasks.forEach((t) => {
        if (t.parentId === cur) {
          out.push(t.id);
          stack.push(t.id);
        }
      });
    }
    return out;
  };

  const deleteTask = useCallback<TaskApi['deleteTask']>((id) => {
    setState((s) => {
      const descs = collectDescendants(s.tasks, id);
      const remove = new Set([id, ...descs]);
      return { ...s, tasks: s.tasks.filter((t) => !remove.has(t.id)) };
    });
  }, []);

  const toggleDone = useCallback<TaskApi['toggleDone']>((id) => {
    setState((s) => {
      const target = s.tasks.find((t) => t.id === id);
      if (!target) return s;
      const newDone = !target.done;
      const descs = collectDescendants(s.tasks, id);
      const ids = new Set([id, ...descs]);
      return {
        ...s,
        tasks: s.tasks.map((t) => (ids.has(t.id) ? { ...t, done: newDone } : t)),
      };
    });
  }, []);

  const reorderTasks = useCallback<TaskApi['reorderTasks']>((id, toIdx, idsInView) => {
    setState((s) => {
      const fromIdx = idsInView.indexOf(id);
      if (fromIdx < 0) return s;
      const order = [...idsInView];
      order.splice(fromIdx, 1);
      const clamped = Math.max(0, Math.min(toIdx, order.length));
      order.splice(clamped, 0, id);
      const orderMap = new Map(order.map((tid, i) => [tid, (i + 1) * 1000]));
      return {
        ...s,
        tasks: s.tasks.map((t) =>
          orderMap.has(t.id) ? { ...t, order: orderMap.get(t.id)! } : t,
        ),
      };
    });
  }, []);

  const setGoal = useCallback<TaskApi['setGoal']>((id, patch) => {
    setState((s) => ({
      ...s,
      goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    }));
  }, []);

  const addGoal = useCallback<TaskApi['addGoal']>((patch) => {
    const g: Goal = {
      id: uid(),
      title: patch.title ?? '新しい目標',
      horizon: patch.horizon ?? '月',
      start: patch.start ?? today(),
      due: patch.due ?? fmt(addDays(new Date(), 30)),
      parentGoalId: patch.parentGoalId ?? null,
      description: patch.description ?? '',
      order: Date.now(),
    };
    setState((s) => ({ ...s, goals: [...s.goals, g] }));
    return g;
  }, []);

  const deleteGoal = useCallback<TaskApi['deleteGoal']>((id) => {
    setState((s) => ({
      ...s,
      goals: s.goals.filter((g) => g.id !== id && g.parentGoalId !== id),
      kpis: s.kpis.filter((k) => k.goalId !== id),
      tasks: s.tasks.map((t) => (t.goalId === id ? { ...t, goalId: null } : t)),
    }));
  }, []);

  const setKPI = useCallback<TaskApi['setKPI']>((id, patch) => {
    setState((s) => ({
      ...s,
      kpis: s.kpis.map((k) => (k.id === id ? { ...k, ...patch } : k)),
    }));
  }, []);

  const addKPI = useCallback<TaskApi['addKPI']>((patch) => {
    const k: KPI = {
      id: uid(),
      goalId: patch.goalId ?? '',
      name: patch.name ?? '新KPI',
      unit: patch.unit ?? '回',
      target: patch.target ?? 1,
      cadence: patch.cadence ?? '週',
    };
    setState((s) => ({ ...s, kpis: [...s.kpis, k] }));
    return k;
  }, []);

  const deleteKPI = useCallback<TaskApi['deleteKPI']>((id) => {
    setState((s) => ({
      ...s,
      kpis: s.kpis.filter((k) => k.id !== id),
      kpiEntries: s.kpiEntries.filter((e) => e.kpiId !== id),
    }));
  }, []);

  const addKPIEntry = useCallback<TaskApi['addKPIEntry']>((entry) => {
    setState((s) => ({
      ...s,
      kpiEntries: [...s.kpiEntries.filter((e) => !(e.kpiId === entry.kpiId && e.date === entry.date)), { ...entry, id: uid() }],
    }));
  }, []);

  const deleteKPIEntry = useCallback<TaskApi['deleteKPIEntry']>((id) => {
    setState((s) => ({ ...s, kpiEntries: s.kpiEntries.filter((e) => e.id !== id) }));
  }, []);

  const upsertLog = useCallback<TaskApi['upsertLog']>((log) => {
    setState((s) => {
      const exists = s.logs.find((l) => l.date === log.date);
      if (exists) {
        return { ...s, logs: s.logs.map((l) => (l.date === log.date ? { ...log, id: exists.id } : l)) };
      }
      return { ...s, logs: [...s.logs, log] };
    });
  }, []);

  const deleteLog = useCallback<TaskApi['deleteLog']>((id) => {
    setState((s) => ({ ...s, logs: s.logs.filter((l) => l.id !== id) }));
  }, []);

  const setIssue = useCallback<TaskApi['setIssue']>((id, patch) => {
    setState((s) => ({ ...s, issues: s.issues.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  }, []);

  const addIssue = useCallback<TaskApi['addIssue']>(() => {
    setState((s) => ({
      ...s,
      issues: [
        ...s.issues,
        { id: uid(), title: '新しい課題', severity: '中', status: '未対応', note: '' },
      ],
    }));
  }, []);

  const deleteIssue = useCallback<TaskApi['deleteIssue']>((id) => {
    setState((s) => ({ ...s, issues: s.issues.filter((i) => i.id !== id) }));
  }, []);

  const setLearning = useCallback<TaskApi['setLearning']>((id, patch) => {
    setState((s) => ({ ...s, learnings: s.learnings.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  }, []);

  const addLearning = useCallback<TaskApi['addLearning']>(() => {
    setState((s) => ({
      ...s,
      learnings: [
        ...s.learnings,
        { id: uid(), title: '新しい学び', category: '技術', note: '' },
      ],
    }));
  }, []);

  const deleteLearning = useCallback<TaskApi['deleteLearning']>((id) => {
    setState((s) => ({ ...s, learnings: s.learnings.filter((l) => l.id !== id) }));
  }, []);

  const setPipelineItem = useCallback<TaskApi['setPipelineItem']>((id, patch) => {
    setState((s) => ({ ...s, pipeline: s.pipeline.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  }, []);

  const addPipelineItem = useCallback<TaskApi['addPipelineItem']>((item) => {
    setState((s) => ({ ...s, pipeline: [...s.pipeline, { ...item, id: uid() }] }));
  }, []);

  const deletePipelineItem = useCallback<TaskApi['deletePipelineItem']>((id) => {
    setState((s) => ({ ...s, pipeline: s.pipeline.filter((p) => p.id !== id) }));
  }, []);

  const setTableCols = useCallback<TaskApi['setTableCols']>((cols) => {
    update('tableCols', cols);
  }, [update]);

  const resetAll = useCallback<TaskApi['resetAll']>(() => {
    setState(buildSeed());
  }, []);

  return useMemo<TaskApi>(() => ({
    state,
    setTask, setTasks, addTask, deleteTask, toggleDone, reorderTasks,
    setGoal, addGoal, deleteGoal,
    setKPI, addKPI, deleteKPI, addKPIEntry, deleteKPIEntry,
    upsertLog, deleteLog,
    setIssue, addIssue, deleteIssue,
    setLearning, addLearning, deleteLearning,
    setPipelineItem, addPipelineItem, deletePipelineItem,
    setTableCols, resetAll,
  }), [
    state,
    setTask, setTasks, addTask, deleteTask, toggleDone, reorderTasks,
    setGoal, addGoal, deleteGoal,
    setKPI, addKPI, deleteKPI, addKPIEntry, deleteKPIEntry,
    upsertLog, deleteLog,
    setIssue, addIssue, deleteIssue,
    setLearning, addLearning, deleteLearning,
    setPipelineItem, addPipelineItem, deletePipelineItem,
    setTableCols, resetAll,
  ]);
}
