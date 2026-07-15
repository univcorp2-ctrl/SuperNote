import type { TaskState } from './types';

const KEY = 'supernote_tasks_v1';

export function loadState(initial: TaskState): TaskState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw) as Partial<TaskState>;
    return {
      goals: parsed.goals ?? initial.goals,
      kpis: parsed.kpis ?? initial.kpis,
      kpiEntries: parsed.kpiEntries ?? initial.kpiEntries,
      tasks: parsed.tasks ?? initial.tasks,
      logs: parsed.logs ?? initial.logs,
      issues: parsed.issues ?? initial.issues,
      learnings: parsed.learnings ?? initial.learnings,
      pipeline: parsed.pipeline ?? initial.pipeline,
      tableCols: parsed.tableCols ?? initial.tableCols,
    };
  } catch {
    return initial;
  }
}

export function saveState(state: TaskState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* quota exceeded — ignore */
  }
}
