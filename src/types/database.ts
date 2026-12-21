export type ThemeType = 'snoopy_peanuts' | 'minimalist' | 'black_panther' | 'cherries';
export type TaskFrequency = 'diaria' | 'semanal' | 'quinzenal' | 'mensal';
export type EffortLevel = 'leve' | 'medio' | 'pesado';
export type AssignmentMode = 'rodizio' | 'individual' | 'fixa';
export type TaskStatus = 'pendente' | 'concluida' | 'incompleta_mural' | 'assumida_mural' | 'coberta_atraso';
export type EventType = 'prova' | 'trabalho' | 'consulta' | 'compromisso' | 'volta_as_aulas' | 'outro';
export type DebtStatus = 'aberta' | 'quitada';

export interface Profile {
  id: string;
  name: string;
  slug: string;
  age: number;
  role_description: string;
  theme: ThemeType;
  theme_config: Record<string, string>;
  allow_heavy_tasks: boolean;
  max_effort_level: EffortLevel;
  health_notes: string | null;
  weekday_available_minutes: number;
  weekend_available_minutes: number;
  is_on_vacation: boolean;
  can_view_general_report: boolean;
  weekly_target_points: number;
  is_first_access: boolean;
  secret_question: string | null;
}

export interface Room {
  id: string;
  name: string;
  slug: string;
  owner_profile_id: string | null;
  is_common_area: boolean;
}

export interface Task {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  room_id: string | null;
  frequency: TaskFrequency;
  interval_days: number;
  effort_level: EffortLevel;
  effort_weight: number;
  estimated_minutes: number;
  assignment_mode: AssignmentMode;
  fixed_profile_id: string | null;
  is_laundry: boolean;
  laundry_stage: string | null;
  laundry_category: string | null;
  requires_heavy_lifting_or_scrubbing: boolean;
  is_active: boolean;
  rooms?: Room | null;
}

export interface TaskAssignment {
  id: string;
  task_id: string;
  week_start_date: string;
  scheduled_date: string;
  due_at: string;
  original_profile_id: string;
  assigned_profile_id: string;
  completed_by_profile_id: string | null;
  status: TaskStatus;
  is_on_public_board: boolean;
  claimed_at: string | null;
  claim_expires_at: string | null;
  completed_at: string | null;
  points_weight: number;
  proportional_points: number;
  points_earned: number;
  reorganized_due_to_event_id: string | null;
  tasks?: Task;
}

export interface TaskDebt {
  id: string;
  assignment_id: string;
  debtor_profile_id: string;
  creditor_profile_id: string;
  status: DebtStatus;
  notes: string | null;
  created_at: string;
  creditor?: { name: string };
  debtor?: { name: string };
  task_assignments?: { tasks?: { title: string } };
}

export interface Observation {
  id: string;
  author_profile_id: string;
  target_profile_id: string | null;
  room_id: string | null;
  title: string;
  content: string;
  created_at: string;
  author?: { name: string };
  target?: { name: string } | null;
  rooms?: { name: string } | null;
}

export interface ScheduleEvent {
  id: string;
  profile_id: string;
  title: string;
  event_type: EventType;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  reduces_heavy_tasks: boolean;
  notes: string | null;
}

export interface WeeklyProgress {
  profile_id: string;
  name: string;
  theme: ThemeType;
  week_start_date: string | null;
  total_tasks: number;
  completed_tasks: number;
  pending_tasks: number;
  completion_percentage: number;
  total_points_earned: number;
  weekly_target_points: number;
  points_percentage: number;
  open_debt_count: number;
}

export interface PublicBoardItem {
  assignment_id: string;
  task_title: string;
  room_name: string | null;
  effort_level: EffortLevel;
  estimated_minutes: number;
  original_profile_id: string;
  original_profile_name: string;
  scheduled_date: string;
  due_at: string;
  proportional_points: number;
}

export interface DailyReminder {
  profile_id: string;
  profile_name: string;
  pending_count: number;
  is_reminder_time: boolean;
  whatsapp_message: string;
}

export interface WeeklyRetrospectiveRow {
  week_start_date: string;
  profile_id: string;
  name: string;
  theme: ThemeType;
  total_tasks: number;
  completed_tasks: number;
  completion_percentage: number;
  total_points_earned: number;
  points_percentage: number;
  open_debt_count: number;
  ranking_position: number;
  is_sunday_retrospective_unlocked: boolean;
}
