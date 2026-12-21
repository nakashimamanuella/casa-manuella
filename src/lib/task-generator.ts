import { supabase } from '@/lib/supabase/client';
import { Profile, Task, ScheduleEvent } from '@/types/database';
import { formatDateISO, getBrazilNow, getWeekStartDate } from '@/lib/date-utils';

/**
 * Gera as atribuições da semana respeitando:
 * 1. Rosilene: NUNCA recebe esforço 'pesado' nem requires_heavy_lifting_or_scrubbing.
 * 2. Camila: Menos carga nos dias úteis (seg-sex).
 * 3. Eventos na agenda: Evita tarefas pesadas na véspera/dia do evento.
 * 4. Recalcula Pontuação Proporcional Ponderada (1000 pts/semana) via RPC.
 */
export async function generateWeeklyAssignments(weekStartStr = getWeekStartDate()) {
  const [{ data: profiles }, { data: tasks }, { data: events }, { data: existing }] =
    await Promise.all([
      supabase.from('profiles').select('*'),
      supabase.from('tasks').select('*').eq('is_active', true),
      supabase.from('schedule_events').select('*'),
      supabase.from('task_assignments').select('id').eq('week_start_date', weekStartStr).limit(1),
    ]);

  if (existing && existing.length > 0) {
    return { created: 0, message: 'Semana já possui tarefas geradas.' };
  }
  if (!profiles || !tasks) return { created: 0, message: 'Dados insuficientes.' };

  const weekStart = new Date(`${weekStartStr}T12:00:00`);
  const inserts: Array<{
    task_id: string;
    week_start_date: string;
    scheduled_date: string;
    due_at: string;
    original_profile_id: string;
    assigned_profile_id: string;
    points_weight: number;
  }> = [];

  const profileLoad: Record<string, number> = {};
  profiles.forEach((p: Profile) => {
    profileLoad[p.id] = 0;
  });

  const hasBusyEvent = (profileId: string, dateStr: string) => {
    if (!events) return false;
    const target = new Date(`${dateStr}T12:00:00`);
    return events.some((ev: ScheduleEvent) => {
      if (ev.profile_id !== profileId || !ev.reduces_heavy_tasks) return false;
      const evDate = new Date(`${ev.event_date}T12:00:00`);
      const diffDays = Math.round((evDate.getTime() - target.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays === 0 || diffDays === 1;
    });
  };

  const pickBestProfile = (task: Task, dateStr: string, dayOfWeek: number): Profile => {
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    const isHeavy = task.effort_level === 'pesado' || task.requires_heavy_lifting_or_scrubbing;

    const candidates = (profiles as Profile[]).filter((p) => {
      if (isHeavy && !p.allow_heavy_tasks) return false;
      if (isHeavy && hasBusyEvent(p.id, dateStr)) return false;
      return true;
    });

    const pool = candidates.length > 0 ? candidates : (profiles as Profile[]);
    return pool.sort((a, b) => {
      const aPenalty = isWeekday && a.slug === 'camila' ? 120 : 0;
      const bPenalty = isWeekday && b.slug === 'camila' ? 120 : 0;
      return profileLoad[a.id] + aPenalty - (profileLoad[b.id] + bPenalty);
    })[0];
  };

  for (let offset = 0; offset < 7; offset++) {
    const currentDate = new Date(weekStart);
    currentDate.setDate(weekStart.getDate() + offset);
    const dateStr = formatDateISO(currentDate);
    const dayOfWeek = currentDate.getDay();

    for (const task of tasks as Task[]) {
      let shouldSchedule = false;
      if (task.frequency === 'diaria') {
        shouldSchedule = task.interval_days === 2 ? offset % 2 === 0 : true;
      } else if (task.frequency === 'semanal') {
        shouldSchedule = offset === 6; // Sábado como dia padrão semanal
      } else if (task.frequency === 'quinzenal') {
        const weekNum = Math.floor(getBrazilNow().getDate() / 7);
        shouldSchedule = offset === 6 && weekNum % 2 === 0;
      } else if (task.frequency === 'mensal') {
        shouldSchedule = currentDate.getDate() <= 7 && offset === 6;
      }

      if (!shouldSchedule) continue;

      if (task.assignment_mode === 'individual') {
        for (const p of profiles as Profile[]) {
          inserts.push({
            task_id: task.id,
            week_start_date: weekStartStr,
            scheduled_date: dateStr,
            due_at: `${dateStr}T23:59:59-03:00`,
            original_profile_id: p.id,
            assigned_profile_id: p.id,
            points_weight: Number(task.effort_weight) * task.estimated_minutes,
          });
        }
      } else {
        const chosen = pickBestProfile(task, dateStr, dayOfWeek);
        profileLoad[chosen.id] += Number(task.effort_weight) * task.estimated_minutes;
        inserts.push({
          task_id: task.id,
          week_start_date: weekStartStr,
          scheduled_date: dateStr,
          due_at: `${dateStr}T23:59:59-03:00`,
          original_profile_id: chosen.id,
          assigned_profile_id: chosen.id,
          points_weight: Number(task.effort_weight) * task.estimated_minutes,
        });
      }
    }
  }

  if (inserts.length > 0) {
    const { error } = await supabase.from('task_assignments').insert(inserts);
    if (error) throw error;
    await supabase.rpc('fn_recalculate_weekly_points', { p_week_start: weekStartStr });
  }

  return { created: inserts.length, message: 'Semana gerada e pontuada com sucesso!' };
}
