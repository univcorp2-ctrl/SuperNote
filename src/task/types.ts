export type Horizon = '年' | '四半期' | '月';
export type Priority = '高' | '中' | '低';
export type IssueSeverity = '高' | '中' | '低';
export type IssueStatus = '未対応' | '対応中' | '解決済み';
export type LogMood = '😀' | '🙂' | '😐' | '😟' | '😫';

export interface Goal {
  id: string;
  title: string;
  horizon: Horizon;
  start: string;
  due: string;
  parentGoalId: string | null;
  description: string;
  order: number;
}

export interface KPI {
  id: string;
  goalId: string;
  name: string;
  unit: string;
  target: number;
  cadence: '日' | '週' | '月';
}

export interface KPIEntry {
  id: string;
  kpiId: string;
  date: string;
  value: number;
}

export interface TaskItem {
  id: string;
  title: string;
  category: string;
  priority: Priority;
  start: string;
  due: string;
  done: boolean;
  parentId: string | null;
  goalId: string | null;
  noteId: string | null;
  tags: string[];
  order: number;
}

export interface DayLog {
  id: string;
  date: string;
  mood: LogMood;
  note: string;
  taskIds: string[];
}

export interface Issue {
  id: string;
  title: string;
  severity: IssueSeverity;
  status: IssueStatus;
  note: string;
}

export interface Learning {
  id: string;
  title: string;
  category: string;
  note: string;
}

export interface PipelineItem {
  id: string;
  title: string;
  stage: string;
  value: number;
  contact: string;
  date: string;
}

export interface TableColumn {
  id: string;
  key: string;
  label: string;
  type: 'text' | 'select' | 'date' | 'number';
  w: number;
  opts?: string[];
  custom?: boolean;
}

export interface TaskState {
  goals: Goal[];
  kpis: KPI[];
  kpiEntries: KPIEntry[];
  tasks: TaskItem[];
  logs: DayLog[];
  issues: Issue[];
  learnings: Learning[];
  pipeline: PipelineItem[];
  tableCols: TableColumn[];
}

export type ViewKey =
  | 'goals'
  | 'gantt'
  | 'table'
  | 'kpi'
  | 'log'
  | 'pipeline'
  | 'issues'
  | 'learnings'
  | 'done';
