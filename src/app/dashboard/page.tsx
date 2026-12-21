'use client';

import { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, Flame, AlertTriangle, RefreshCw } from 'lucide-react';
import ThemeShell from '@/components/ThemeShell';
import { supabase } from '@/lib/supabase/client';
import { Profile, TaskAssignment, TaskDebt, WeeklyProgress } from '@/types/database';
import { THEMES } from '@/lib/themes';
import { getTodayISO, getWeekStartDate } from '@/lib/date-utils';
import { generateWeeklyAssignments } from '@/lib/task-generator';

function DashboardContent({ profile }: { profile: Profile }) {
  const [assignments, setAssignments] = useState<TaskAssignment[]>([]);
  const [progress, setProgress] = useState<WeeklyProgress | null>(null);
  const [debts, setDebts] = useState<TaskDebt[]>([]);
  const [quote, setQuote] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'hoje' | 'semana' | 'historico'>('hoje');
  const [generating, setGenerating] = useState(false);

  const theme = THEMES[profile.theme];
  const weekStart = getWeekStartDate();
  const today = getTodayISO();

  const loadData = useCallback(async () => {
    const [{ data: myTasks }, { data: myProg }, { data: myDebts }, { data: quotes }] = await Promise.all([
      supabase
        .from('task_assignments')
        .select('*, tasks(*, rooms(*))')
        .eq('assigned_profile_id', profile.id)
        .eq('week_start_date', weekStart)
        .order('scheduled_date', { ascending: true }),
      supabase
        .from('vw_weekly_progress')
        .select('*')
        .eq('profile_id', profile.id)
        .eq('week_start_date', weekStart)
        .maybeSingle(),
      supabase
        .from('task_debts')
        .select('*, creditor:profiles!task_debts_creditor_profile_id_fkey(name), task_assignments(tasks(title))')
        .eq('debtor_profile_id', profile.id)
        .eq('status', 'aberta'),
      supabase.from('motivational_quotes').select('quote').eq('theme', profile.theme),
    ]);

    if (myTasks) setAssignments(myTasks as TaskAssignment[]);
    if (myProg) setProgress(myProg as WeeklyProgress);
    if (myDebts) setDebts(myDebts as TaskDebt[]);
    if (quotes && quotes.length > 0) {
      const randomIdx = new Date().getDate() % quotes.length;
      setQuote(quotes[randomIdx].quote);
    }
  }, [profile.id, profile.theme, weekStart]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleComplete = async (assignmentId: string) => {
    const { error } = await supabase.rpc('fn_complete_task', {
      p_assignment_id: assignmentId,
      p_actor_profile_id: profile.id,
    });
    if (!error) await loadData();
  };

  const handleGenerateWeek = async () => {
    setGenerating(true);
    await generateWeeklyAssignments(weekStart);
    await loadData();
    setGenerating(false);
  };

  const filteredTasks = assignments.filter((a) => {
    if (filterMode === 'hoje') return a.scheduled_date === today && a.status !== 'concluida';
    if (filterMode === 'semana') return a.status !== 'concluida';
    return a.status === 'concluida' || a.status === 'coberta_atraso';
  });

  const pointsPct = Math.min(100, Number(progress?.points_percentage ?? 0));

  return (
    <div className="space-y-6">
      {/* Frase Motivacional do Tema */}
      {quote && (
        <div className={`p-4 rounded-xl ${theme.cardBg} flex items-center gap-3`}>
          <Flame className="w-6 h-6 shrink-0" />
          <p className={`italic font-medium ${theme.textPrimary}`}>&ldquo;{quote}&rdquo;</p>
        </div>
      )}

      {/* Progresso e Pontuação Proporcional (Meta 1000 pts / Prêmio R$ 20) */}
      <div className={`p-5 rounded-2xl ${theme.cardBg} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className={`text-xl font-bold ${theme.textPrimary}`}>Seu Progresso Semanal</h2>
            <p className={`text-sm ${theme.textSecondary}`}>
              Prêmio de Domingo: R$ 20,00 (R$ 5 de cada) • Meta justa de 1.000 pts
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Award className="w-6 h-6 text-amber-500" />
            <span className="text-2xl font-extrabold">{Number(progress?.total_points_earned ?? 0).toFixed(0)}</span>
            <span className={`text-sm ${theme.textSecondary}`}>/ 1.000 pts</span>
          </div>
        </div>

        <div className={`w-full h-4 rounded-full overflow-hidden ${theme.progressBarBg}`}>
          <div className={`h-full transition-all duration-500 ${theme.progressBarFill}`} style={{ width: `${pointsPct}%` }} />
        </div>

        <div className="grid grid-cols-3 gap-3 text-center pt-1">
          <div className={`p-3 rounded-xl ${theme.accentBg}`}>
            <p className="text-xs font-semibold opacity-80">Concluídas</p>
            <p className="text-lg font-bold">{progress?.completed_tasks ?? 0}</p>
          </div>
          <div className={`p-3 rounded-xl ${theme.accentBg}`}>
            <p className="text-xs font-semibold opacity-80">Pendentes</p>
            <p className="text-lg font-bold">{progress?.pending_tasks ?? 0}</p>
          </div>
          <div className={`p-3 rounded-xl ${theme.accentBg}`}>
            <p className="text-xs font-semibold opacity-80">Progresso</p>
            <p className="text-lg font-bold">{Number(progress?.completion_percentage ?? 0).toFixed(0)}%</p>
          </div>
        </div>
      </div>

      {/* Dívidas de Tarefa visíveis no perfil */}
      {debts.length > 0 && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/40 space-y-2">
          <div className="flex items-center gap-2 text-red-500 font-bold">
            <AlertTriangle className="w-5 h-5" />
            <h3>Dívidas de Tarefa ({debts.length})</h3>
          </div>
          <ul className="text-sm space-y-1">
            {debts.map((d) => (
              <li key={d.id}>
                • <strong>{d.task_assignments?.tasks?.title}</strong> — coberta por{' '}
                <strong>{d.creditor?.name}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Filtros e Botão Gerar Semana */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(['hoje', 'semana', 'historico'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilterMode(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-bold capitalize ${
                filterMode === tab ? theme.buttonPrimary : theme.cardBg
              }`}
            >
              {tab === 'historico' ? 'Vitórias & Histórico' : tab}
            </button>
          ))}
        </div>

        {assignments.length === 0 && (
          <button
            onClick={handleGenerateWeek}
            disabled={generating}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold ${theme.buttonPrimary}`}
          >
            <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Distribuindo...' : 'Gerar Tarefas da Semana'}</span>
          </button>
        )}
      </div>

      {/* Lista de Tarefas */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className={`p-8 text-center rounded-2xl ${theme.cardBg}`}>
            <p className={theme.textSecondary}>Nenhuma tarefa nesta visualização.</p>
          </div>
        ) : (
          filteredTasks.map((item) => (
            <div key={item.id} className={`p-4 rounded-xl ${theme.cardBg} flex items-center justify-between gap-4`}>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-base">{item.tasks?.title}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${theme.accentBg} ${theme.accentText}`}>
                    {item.tasks?.rooms?.name ?? 'Individual'}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-500/20 font-semibold uppercase">
                    {item.tasks?.effort_level}
                  </span>
                </div>
                <p className={`text-xs ${theme.textSecondary}`}>
                  Data: {item.scheduled_date} • Vale {Number(item.proportional_points).toFixed(1)} pts •{' '}
                  {item.tasks?.estimated_minutes} min
                </p>
              </div>

              {item.status !== 'concluida' && item.status !== 'coberta_atraso' ? (
                <button
                  onClick={() => handleComplete(item.id)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold shrink-0 ${theme.buttonPrimary}`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Concluir</span>
                </button>
              ) : (
                <span className="text-xs font-bold text-emerald-500 shrink-0">
                  {item.status === 'coberta_atraso' ? 'Coberta c/ Dívida (0 pts)' : 'Concluída ✓'}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return <ThemeShell>{(profile) => <DashboardContent profile={profile} />}</ThemeShell>;
}
