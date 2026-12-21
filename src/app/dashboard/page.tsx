'use client';

import { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, Flame, AlertTriangle, RefreshCw, CalendarDays, ListChecks } from 'lucide-react';
import ThemeShell from '@/components/ThemeShell';
import { supabase } from '@/lib/supabase/client';
import { Profile, TaskAssignment, TaskDebt, WeeklyProgress } from '@/types/database';
import { THEMES } from '@/lib/themes';
import { getTodayISO, getWeekStartDate } from '@/lib/date-utils';
import { generateWeeklyAssignments } from '@/lib/task-generator';

const DAYS_OF_WEEK = [
  { label: 'DOM', full: 'Domingo' },
  { label: 'SEG', full: 'Segunda' },
  { label: 'TER', full: 'Terça' },
  { label: 'QUA', full: 'Quarta' },
  { label: 'QUI', full: 'Quinta' },
  { label: 'SEX', full: 'Sexta' },
  { label: 'SÁB', full: 'Sábado' },
];

function DashboardContent({ profile }: { profile: Profile }) {
  const [assignments, setAssignments] = useState<TaskAssignment[]>([]);
  const [progress, setProgress] = useState<WeeklyProgress | null>(null);
  const [debts, setDebts] = useState<TaskDebt[]>([]);
  const [quote, setQuote] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'planner' | 'hoje' | 'historico'>('planner');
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

  const pointsPct = Math.min(100, Number(progress?.points_percentage ?? 0));

  // Agrupa tarefas por dia da semana (0 = Dom, 1 = Seg ... 6 = Sáb)
  const getTasksByDayIndex = (dayIdx: number) => {
    return assignments.filter((a) => {
      const dateObj = new Date(a.scheduled_date + 'T12:00:00');
      return dateObj.getDay() === dayIdx;
    });
  };

  const filteredList = assignments.filter((a) => {
    if (filterMode === 'hoje') return a.scheduled_date === today && a.status !== 'concluida';
    return a.status === 'concluida' || a.status === 'coberta_atraso';
  });

  return (
    <div className="space-y-6">
      {/* Cabeçalho Estilo Planner + Frase Motivacional */}
      <div className={`p-5 rounded-2xl ${theme.cardBg} flex flex-col md:flex-row md:items-center justify-between gap-4`}>
        <div>
          <span className={`inline-block text-xs font-extrabold uppercase tracking-widest px-3 py-1 rounded-full mb-2 ${theme.accentBg} ${theme.accentText}`}>
            {profile.theme === 'snoopy_peanuts' && '🐾 Weekly Planner • Snoopy Edition'}
            {profile.theme === 'cherries' && '🍒 Planejamento Semanal • Cherry'}
            {profile.theme === 'black_panther' && '⚡ Cronograma Real • Wakanda'}
            {profile.theme === 'minimalist' && '🌿 Organização Semanal'}
          </span>
          {quote && (
            <p className={`italic font-medium text-sm md:text-base flex items-center gap-2 ${theme.textPrimary}`}>
              <Flame className="w-4 h-4 shrink-0 text-amber-500" />
              &ldquo;{quote}&rdquo;
            </p>
          )}
        </div>

        {assignments.length === 0 && (
          <button
            onClick={handleGenerateWeek}
            disabled={generating}
            className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shrink-0 ${theme.buttonPrimary}`}
          >
            <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Distribuindo...' : 'Gerar Tarefas da Semana'}</span>
          </button>
        )}
      </div>

      {/* Progresso e Pontuação Proporcional (Meta 1000 pts / Prêmio R$ 20) */}
      <div className={`p-5 rounded-2xl ${theme.cardBg} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className={`text-lg font-extrabold ${theme.textPrimary}`}>Seu Progresso Semanal</h2>
            <p className={`text-xs ${theme.textSecondary}`}>
              Prêmio de Domingo: R$ 20,00 (R$ 5 de cada) • Meta justa de 1.000 pts
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Award className="w-6 h-6 text-amber-500" />
            <span className="text-2xl font-extrabold">{Number(progress?.total_points_earned ?? 0).toFixed(0)}</span>
            <span className={`text-xs ${theme.textSecondary}`}>/ 1.000 pts</span>
          </div>
        </div>

        <div className={`w-full h-4 rounded-full overflow-hidden ${theme.progressBarBg}`}>
          <div className={`h-full transition-all duration-500 ${theme.progressBarFill}`} style={{ width: `${pointsPct}%` }} />
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className={`p-2.5 rounded-xl ${theme.accentBg} ${theme.accentText}`}>
            <p className="text-xs font-bold opacity-80">Concluídas</p>
            <p className="text-lg font-extrabold">{progress?.completed_tasks ?? 0}</p>
          </div>
          <div className={`p-2.5 rounded-xl ${theme.accentBg} ${theme.accentText}`}>
            <p className="text-xs font-bold opacity-80">Pendentes</p>
            <p className="text-lg font-extrabold">{progress?.pending_tasks ?? 0}</p>
          </div>
          <div className={`p-2.5 rounded-xl ${theme.accentBg} ${theme.accentText}`}>
            <p className="text-xs font-bold opacity-80">Progresso</p>
            <p className="text-lg font-extrabold">{Number(progress?.completion_percentage ?? 0).toFixed(0)}%</p>
          </div>
        </div>
      </div>

      {/* Dívidas de Tarefa visíveis no perfil */}
      {debts.length > 0 && (
        <div className="p-4 rounded-xl bg-red-500/10 border-2 border-red-500/50 space-y-2">
          <div className="flex items-center gap-2 text-red-600 font-bold">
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

      {/* Abas de Visualização */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterMode('planner')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold ${
            filterMode === 'planner' ? theme.buttonPrimary : theme.cardBg
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>Planner Semanal (Tabela)</span>
        </button>
        <button
          onClick={() => setFilterMode('hoje')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold ${
            filterMode === 'hoje' ? theme.buttonPrimary : theme.cardBg
          }`}
        >
          <ListChecks className="w-4 h-4" />
          <span>Foco de Hoje</span>
        </button>
        <button
          onClick={() => setFilterMode('historico')}
          className={`px-4 py-2.5 rounded-xl text-sm font-bold ${
            filterMode === 'historico' ? theme.buttonPrimary : theme.cardBg
          }`}
        >
          Vitórias & Histórico
        </button>
      </div>

      {/* MODO 1: TABELA / GRADE SEMANAL ESTILO PLANNER */}
      {filterMode === 'planner' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {[1, 2, 3, 4, 5, 6, 0].map((dayIdx) => {
            const dayInfo = DAYS_OF_WEEK[dayIdx];
            const dayTasks = getTasksByDayIndex(dayIdx);
            const isToday = new Date().getDay() === dayIdx;

            return (
              <div
                key={dayIdx}
                className={`rounded-2xl overflow-hidden flex flex-col min-h-[260px] ${theme.cardBg} ${
                  isToday ? 'ring-2 ring-amber-400' : ''
                }`}
              >
                {/* Cabeçalho da Coluna do Dia */}
                <div className={`py-2.5 px-3 text-center font-extrabold text-sm tracking-wider border-b ${theme.borderClass} ${theme.accentBg} ${theme.accentText}`}>
                  {profile.theme === 'cherries' && '🍒 '}
                  {profile.theme === 'snoopy_peanuts' && '🐾 '}
