
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Award,
  CheckCircle2,
  Flame,
  AlertTriangle,
  RefreshCw,
  CalendarDays,
  Clock3,
  CircleCheck,
  ListTodo,
} from 'lucide-react';

import ThemeShell from '@/components/ThemeShell';

import { supabase } from '@/lib/supabase/client';

import {
  Profile,
  TaskAssignment,
  TaskDebt,
  WeeklyProgress,
} from '@/types/database';

import { THEMES } from '@/lib/themes';

import {
  getTodayISO,
  getWeekStartDate,
} from '@/lib/date-utils';

import {
  generateWeeklyAssignments,
} from '@/lib/task-generator';

// ======================================================
// TIPOS E CONFIGURAÇÕES
// ======================================================

type FilterMode = 'hoje' | 'semana' | 'historico';

interface WeekDay {
  date: string;
  label: string;
  shortLabel: string;
  isToday: boolean;
}

// ======================================================
// FUNÇÕES AUXILIARES
// ======================================================

function formatDate(date: string): string {
  const parsed = new Date(`${date}T12:00:00`);

  return parsed.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  });
}

function createWeekDays(weekStart: string): WeekDay[] {
  const start = new Date(`${weekStart}T12:00:00`);

  const today = getTodayISO();

  const labels = [
    'Segunda',
    'Terça',
    'Quarta',
    'Quinta',
    'Sexta',
    'Sábado',
    'Domingo',
  ];

  const shortLabels = [
    'SEG',
    'TER',
    'QUA',
    'QUI',
    'SEX',
    'SÁB',
    'DOM',
  ];

  return labels.map((label, index) => {
    const date = new Date(start);

    date.setDate(start.getDate() + index);

    const isoDate = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-');

    return {
      date: isoDate,
      label,
      shortLabel: shortLabels[index],
      isToday: isoDate === today,
    };
  });
}

// ======================================================
// COMPONENTE DE TAREFA
// ======================================================

function TaskCard({
  item,
  theme,
  onComplete,
  completing,
}: {
  item: TaskAssignment;
  theme: (typeof THEMES)[keyof typeof THEMES];
  onComplete: (id: string) => void;
  completing: boolean;
}) {
  const completed = item.status === 'concluida';

  const covered = item.status === 'coberta_atraso';

  const finished = completed || covered;

  const roomName = item.tasks?.rooms?.name ?? 'Individual';

  const effort = item.tasks?.effort_level ?? 'leve';

  const effortLabels: Record<string, string> = {
    leve: 'Leve',
    medio: 'Médio',
    pesado: 'Pesado',
  };

  return (
    <div
      className={`
        rounded-lg
        p-3
        border
        transition-all
        duration-200
        ${theme.borderClass}
        ${theme.cardBg}
        ${finished ? 'opacity-75' : 'hover:-translate-y-0.5'}
      `}
    >
      <div className="flex items-start justify-between gap-2">
        <p
          className={`
            text-sm
            font-bold
            leading-snug
            ${theme.textPrimary}
            ${completed ? 'line-through opacity-70' : ''}
          `}
        >
          {item.tasks?.title ?? 'Tarefa'}
        </p>

        {completed && (
          <CircleCheck
            className="w-4 h-4 text-emerald-500 shrink-0"
          />
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 mt-3">
        <span
          className={`
            text-[10px]
            px-2
            py-1
            rounded-full
            font-semibold
            ${theme.accentBg}
            ${theme.accentText}
          `}
        >
          {roomName}
        </span>

        <span className="text-[10px] px-2 py-1 rounded-full bg-slate-500/10 font-semibold">
          {effortLabels[effort] ?? effort}
        </span>
      </div>

      <div
        className={`
          flex
          items-center
          justify-between
          gap-2
          mt-3
          text-[11px]
          ${theme.textSecondary}
        `}
      >
        <span className="flex items-center gap-1">
          <Clock3 className="w-3 h-3" />

          {item.tasks?.estimated_minutes ?? 0} min
        </span>

        <span className="font-bold">
          {Number(item.proportional_points).toFixed(1)} pts
        </span>
      </div>

      <div className="mt-3">
        {completed ? (
          <div className="text-xs font-bold text-emerald-500 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Concluída
          </div>
        ) : covered ? (
          <div className="text-xs font-bold text-amber-500">
            Coberta com dívida (0 pts)
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onComplete(item.id)}
            disabled={completing}
            className={`
              w-full
              flex
              items-center
              justify-center
              gap-1.5
              px-2
              py-2
              rounded-lg
              text-xs
              font-bold
              transition
              disabled:opacity-50
              ${theme.buttonPrimary}
            `}
          >
            {completing ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                Concluir tarefa
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

// ======================================================
// CONTEÚDO PRINCIPAL DO DASHBOARD
// ======================================================

function DashboardContent({
  profile,
}: {
  profile: Profile;
}) {
  const [assignments, setAssignments] = useState<TaskAssignment[]>([]);

  const [progress, setProgress] = useState<WeeklyProgress | null>(null);

  const [debts, setDebts] = useState<TaskDebt[]>([]);

  const [quote, setQuote] = useState('');

  const [filterMode, setFilterMode] = useState<FilterMode>('semana');

  const [generating, setGenerating] = useState(false);

  const [completingId, setCompletingId] = useState<string | null>(null);

  const [errorMessage, setErrorMessage] = useState('');

  const theme = THEMES[profile.theme];

  const weekStart = getWeekStartDate();

  const today = getTodayISO();

  const weekDays = useMemo(
    () => createWeekDays(weekStart),
    [weekStart]
  );

  // ====================================================
  // CARREGAMENTO DOS DADOS DO SUPABASE
  // ====================================================

  const loadData = useCallback(async () => {
    setErrorMessage('');

    const [
      { data: myTasks, error: tasksError },
      { data: myProg, error: progressError },
      { data: myDebts, error: debtsError },
      { data: quotes, error: quotesError },
    ] = await Promise.all([
      supabase
        .from('task_assignments')
        .select('*, tasks(*, rooms(*))')
        .eq('assigned_profile_id', profile.id)
        .eq('week_start_date', weekStart)
        .order('scheduled_date', {
          ascending: true,
        }),

      supabase
        .from('vw_weekly_progress')
        .select('*')
        .eq('profile_id', profile.id)
        .eq('week_start_date', weekStart)
        .maybeSingle(),

      supabase
        .from('task_debts')
        .select(
          '*, creditor:profiles!task_debts_creditor_profile_id_fkey(name), task_assignments(tasks(title))'
        )
        .eq('debtor_profile_id', profile.id)
        .eq('status', 'aberta'),

      supabase
        .from('motivational_quotes')
        .select('quote')
        .eq('theme', profile.theme),
    ]);

    if (tasksError) {
      setErrorMessage(
        'Não foi possível carregar suas tarefas. Verifique sua conexão.'
      );

      return;
    }

    if (progressError) {
      console.error('Erro ao carregar progresso:', progressError);
    }

    if (debtsError) {
      console.error('Erro ao carregar dívidas:', debtsError);
    }

    if (quotesError) {
      console.error('Erro ao carregar frases:', quotesError);
    }

    if (myTasks) {
      setAssignments(myTasks as TaskAssignment[]);
    }

    if (myProg) {
      setProgress(myProg as WeeklyProgress);
    }

    if (myDebts) {
      setDebts(myDebts as TaskDebt[]);
    }

    if (quotes && quotes.length > 0) {
      const randomIdx = new Date().getDate() % quotes.length;

      setQuote(quotes[randomIdx].quote);
    }
  }, [profile.id, profile.theme, weekStart]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // ====================================================
  // CONCLUSÃO DE TAREFAS
  // ====================================================

  const handleComplete = async (assignmentId: string) => {
    if (completingId) return;

    setCompletingId(assignmentId);

    setErrorMessage('');

    try {
      const { error } = await supabase.rpc('fn_complete_task', {
        p_assignment_id: assignmentId,
        p_actor_profile_id: profile.id,
      });

      if (error) {
        console.error('Erro ao concluir tarefa:', error);

        setErrorMessage(
          'Não foi possível concluir a tarefa. Tente novamente.'
        );

        return;
      }

      await loadData();
    } catch (error) {
      console.error(error);

      setErrorMessage(
        'Ocorreu um erro inesperado ao concluir a tarefa.'
      );
    } finally {
      setCompletingId(null);
    }
  };

  // ====================================================
  // GERAÇÃO SEMANAL DE TAREFAS
  // ====================================================

  const handleGenerateWeek = async () => {
    if (generating) return;

    setGenerating(true);

    setErrorMessage('');

    try {
      await generateWeeklyAssignments(weekStart);

      await loadData();
    } catch (error) {
      console.error('Erro ao gerar tarefas:', error);

      setErrorMessage(
        'Não foi possível distribuir as tarefas desta semana.'
      );
    } finally {
      setGenerating(false);
    }
  };

  // ====================================================
  // FILTROS
  // ====================================================

  const filteredTasks = useMemo(() => {
    return assignments.filter((assignment) => {
      if (filterMode === 'hoje') {
        return (
          assignment.scheduled_date === today &&
          assignment.status !== 'concluida'
        );
      }

      if (filterMode === 'semana') {
        return assignment.status !== 'concluida';
      }

      return (
        assignment.status === 'concluida' ||
        assignment.status === 'coberta_atraso'
      );
    });
  }, [assignments, filterMode, today]);

  // ====================================================
  // INDICADORES DE PROGRESSO
  // ====================================================

  const pointsPct = Math.min(
    100,
    Math.max(0, Number(progress?.points_percentage ?? 0))
  );

  const completionPct = Math.min(
    100,
    Math.max(0, Number(progress?.completion_percentage ?? 0))
  );

  const tasksCompleted = progress?.completed_tasks ?? 0;

  const tasksPending = progress?.pending_tasks ?? 0;

  // ====================================================
  // RENDERIZAÇÃO
  // ====================================================

  return (
    <div className="space-y-6">

      {/* CABEÇALHO DO PLANNER */}

      <section className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <div className="flex items-center gap-2">
            <CalendarDays className="w-6 h-6" />

            <h2 className="text-2xl font-extrabold">
              Meu Planner Semanal
            </h2>
          </div>

          <p className={`text-sm mt-1 ${theme.textSecondary}`}>
            Organize sua semana, cumpra suas missões e conquiste pontos!
          </p>
        </div>

        <div
          className={`
            px-3
            py-2
            rounded-xl
            text-xs
            font-bold
            ${theme.accentBg}
            ${theme.accentText}
          `}
        >
          {theme.badge}
        </div>

      </section>

      {/* FRASE MOTIVACIONAL */}

      {quote && (
        <section
          className={`
            p-4
            rounded-xl
            flex
            items-center
            gap-3
            ${theme.cardBg}
          `}
        >
          <Flame className="w-6 h-6 shrink-0" />

          <p className={`italic font-medium ${theme.textPrimary}`}>
            &ldquo;{quote}&rdquo;
          </p>
        </section>
      )}

      {/* PROGRESSO SEMANAL */}

      <section
        className={`
          p-5
          rounded-2xl
          space-y-4
          ${theme.cardBg}
        `}
      >

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <h3 className="text-xl font-bold">
              Seu Progresso Semanal
            </h3>

            <p className={`text-sm mt-1 ${theme.textSecondary}`}>
              Prêmio de Domingo: R$ 20,00 (R$ 5 de cada) • Meta de 1.000 pts
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Award className="w-7 h-7 text-amber-500" />

            <span className="text-3xl font-extrabold">
              {Number(progress?.total_points_earned ?? 0).toFixed(0)}
            </span>

            <span className={`text-sm ${theme.textSecondary}`}>
              / 1.000 pts
            </span>
          </div>

        </div>

        {/* BARRA DE PONTUAÇÃO */}

        <div
          className={`
            w-full
            h-4
            rounded-full
            overflow-hidden
            ${theme.progressBarBg}
          `}
        >
          <div
            className={`
              h-full
              transition-all
              duration-500
              ${theme.progressBarFill}
            `}
            style={{
              width: `${pointsPct}%`,
            }}
          />
        </div>

        {/* INDICADORES */}

        <div className="grid grid-cols-3 gap-3 text-center">

          <div className={`p-3 rounded-xl ${theme.accentBg}`}>
            <p className="text-xs font-semibold opacity-80">
              Concluídas
            </p>

            <p className="text-xl font-bold">
              {tasksCompleted}
            </p>
          </div>

          <div className={`p-3 rounded-xl ${theme.accentBg}`}>
            <p className="text-xs font-semibold opacity-80">
              Pendentes
            </p>

            <p className="text-xl font-bold">
              {tasksPending}
            </p>
          </div>

          <div className={`p-3 rounded-xl ${theme.accentBg}`}>
            <p className="text-xs font-semibold opacity-80">
              Progresso
            </p>

            <p className="text-xl font-bold">
              {completionPct.toFixed(0)}%
            </p>
          </div>

        </div>

      </section>

      {/* DÍVIDAS DE TAREFAS */}

      {debts.length > 0 && (
        <section className="p-4 rounded-xl bg-red-500/10 border border-red-500/40 space-y-2">

          <div className="flex items-center gap-2 text-red-500 font-bold">

            <AlertTriangle className="w-5 h-5" />

            <h3>
              Dívidas de Tarefa ({debts.length})
            </h3>

          </div>

          <ul className="text-sm space-y-2">

            {debts.map((debt) => (
              <li key={debt.id}>
                <span className="font-semibold">
                  {debt.task_assignments?.tasks?.title}
                </span>

                {' — coberta por '}

                <span className="font-semibold">
                  {debt.creditor?.name}
                </span>
              </li>
            ))}

          </ul>

        </section>
      )}

      {/* FILTROS E AÇÕES */}

      <section className="flex flex-wrap items-center justify-between gap-3">

        <div className="flex flex-wrap gap-2">

          {(
            ['hoje', 'semana', 'historico'] as const
          ).map((tab) => {

            const labels = {
              hoje: 'Hoje',
              semana: 'Minha Semana',
              historico: 'Histórico',
            };

            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterMode(tab)}
                className={`
                  px-4
                  py-2
                  rounded-lg
                  text-sm
                  font-bold
                  transition
                  ${
                    filterMode === tab
                      ? theme.buttonPrimary
                      : `${theme.cardBg} opacity-80 hover:opacity-100`
                  }
                `}
              >
                {labels[tab]}
              </button>
            );
          })}

        </div>

        {assignments.length === 0 && (
          <button
            type="button"
            onClick={handleGenerateWeek}
            disabled={generating}
            className={`
              flex
              items-center
              gap-2
              px-4
              py-2
              rounded-lg
              text-sm
              font-bold
              disabled:opacity-50
              ${theme.buttonPrimary}
            `}
          >
            <RefreshCw
              className={`
                w-4
                h-4
                ${generating ? 'animate-spin' : ''}
              `}
            />

            {generating
              ? 'Distribuindo...'
              : 'Gerar Tarefas da Semana'}
          </button>
        )}

      </section>

      {/* ERROS */}

      {errorMessage && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-red-500 text-sm"
        >
          {errorMessage}
        </div>
      )}

      {/* PLANNER SEMANAL - 7 COLUNAS */}

      <section className="space-y-3">

        <div className="flex items-center justify-between gap-3">

          <div className="flex items-center gap-2">
            <ListTodo className="w-5 h-5" />

            <h3 className="text-lg font-bold">
              {filterMode === 'hoje'
                ? 'Tarefas de Hoje'
                : filterMode === 'historico'
                  ? 'Suas Conquistas'
                  : 'Sua Semana'}
            </h3>
          </div>

          <span className={`text-xs ${theme.textSecondary}`}>
            {filteredTasks.length} tarefa(s)
          </span>

        </div>

        <div className="overflow-x-auto pb-3">

          <div className="grid grid-cols-7 gap-2 min-w-[1050px]">

            {weekDays.map((day) => {

              const dayTasks = filteredTasks.filter(
                (assignment) =>
                  assignment.scheduled_date === day.date
              );

              return (
                <div
                  key={day.date}
                  className={`
                    min-w-0
                    rounded-xl
                    border
                    flex
                    flex-col
                    ${theme.borderClass}
                    ${
                      day.isToday
                        ? 'ring-2 ring-offset-2 ring-blue-400'
                        : ''
                    }
                    ${theme.cardBg}
                  `}
                >

                  {/* CABEÇALHO DO DIA */}

                  <div
                    className={`
                      p-3
                      rounded-t-xl
                      text-center
                      border-b
                      ${theme.borderClass}
                      ${
                        day.isToday
                          ? 'bg-blue-500 text-white'
                          : theme.accentBg
                      }
                    `}
                  >

                    <p className="text-xs font-extrabold tracking-wider">
                      {day.shortLabel}
                    </p>

                    <p className="text-sm font-bold mt-1">
                      {formatDate(day.date)}
                    </p>

                    {day.isToday && (
                      <span className="text-[10px] font-bold">
                        HOJE
                      </span>
                    )}

                  </div>

                  {/* LISTA DE TAREFAS DO DIA */}

                  <div className="p-2 space-y-2 flex-1 min-h-[190px]">

                    {dayTasks.length === 0 ? (

                      <div className="h-full min-h-[150px] flex flex-col items-center justify-center text-center gap-2">

                        <CalendarDays
                          className={`
                            w-6
                            h-6
                            opacity-30
                            ${theme.textSecondary}
                          `}
                        />

                        <p
                          className={`
                            text-[11px]
                            ${theme.textSecondary}
                          `}
                        >
                          Nenhuma tarefa
                        </p>

                      </div>

                    ) : (

                      dayTasks.map((item) => (
                        <TaskCard
                          key={item.id}
                          item={item}
                          theme={theme}
                          onComplete={handleComplete}
                          completing={completingId === item.id}
                        />
                      ))

                    )}

                  </div>

                  {/* RODAPÉ DO DIA */}

                  <div
                    className={`
                      p-2
                      text-center
                      text-[10px]
                      font-semibold
                      border-t
                      ${theme.borderClass}
                      ${theme.textSecondary}
                    `}
                  >
                    {dayTasks.length}{' '}
                    {dayTasks.length === 1 ? 'tarefa' : 'tarefas'}
                  </div>

                </div>
              );
            })}

          </div>

        </div>

        <p className={`text-xs text-center ${theme.textSecondary}`}>
          Deslize horizontalmente para visualizar todos os dias em telas menores.
        </p>

      </section>

      {/* RESUMO FINAL */}

      <section
        className={`
          p-4
          rounded-xl
          flex
          flex-wrap
          items-center
          justify-between
          gap-3
          ${theme.cardBg}
        `}
      >

        <div>
          <p className="font-bold text-sm">
            Resumo da semana
          </p>

          <p className={`text-xs mt-1 ${theme.textSecondary}`}>
            Continue cumprindo suas tarefas para alcançar sua meta!
          </p>
        </div>

        <div className="text-right">

          <p className="text-xl font-extrabold">
            {tasksCompleted} / {(progress?.total_tasks ?? 0)}
          </p>

          <p className={`text-xs ${theme.textSecondary}`}>
            tarefas concluídas
          </p>

        </div>

      </section>

    </div>
  );
}

// ======================================================
// PÁGINA PRINCIPAL
// ======================================================

export default function DashboardPage() {
  return (
    <ThemeShell>
      {(profile) => (
        <DashboardContent profile={profile} />
      )}
    </ThemeShell>
  );
}
