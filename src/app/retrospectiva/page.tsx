'use client';

import { useEffect, useState } from 'react';
import { Crown, Lock, Trophy } from 'lucide-react';
import ThemeShell from '@/components/ThemeShell';
import { supabase } from '@/lib/supabase/client';
import { Profile, WeeklyRetrospectiveRow } from '@/types/database';
import { THEMES } from '@/lib/themes';
import { getWeekStartDate, isSundayAfter07hBrazil } from '@/lib/date-utils';

function RetrospectivaContent({ profile }: { profile: Profile }) {
  const [myRetro, setMyRetro] = useState<WeeklyRetrospectiveRow | null>(null);
  const [manuellaReport, setManuellaReport] = useState<WeeklyRetrospectiveRow[]>([]);
  const theme = THEMES[profile.theme];
  const weekStart = getWeekStartDate();

  useEffect(() => {
    const loadRetro = async () => {
      const { data: myData } = await supabase
        .from('vw_weekly_retrospective')
        .select('*')
        .eq('profile_id', profile.id)
        .eq('week_start_date', weekStart)
        .maybeSingle();

      if (myData) setMyRetro(myData as WeeklyRetrospectiveRow);

      if (profile.can_view_general_report) {
        const { data: allData } = await supabase
          .from('vw_manuella_comparative_report')
          .select('*')
          .eq('week_start_date', weekStart);
        if (allData) setManuellaReport(allData as WeeklyRetrospectiveRow[]);
      }
    };
    loadRetro();
  }, [profile.id, profile.can_view_general_report, weekStart]);

  const unlocked = myRetro?.is_sunday_retrospective_unlocked || isSundayAfter07hBrazil();

  return (
    <div className="space-y-8">
      {/* Spotify Wrapped Individual (Domingo 07:00) */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Sua Retrospectiva Semanal (Domingo 07:00)</h2>

        {!unlocked ? (
          <div className={`p-8 rounded-2xl text-center space-y-3 ${theme.cardBg}`}>
            <Lock className="w-10 h-10 mx-auto opacity-60" />
            <p className="font-bold text-lg">Aguardando Domingo às 07:00!</p>
            <p className={`text-sm ${theme.textSecondary}`}>
              Seu resumo estilo Spotify Wrapped será desbloqueado no domingo às 07h para revelar a vencedora do prêmio de R$ 20,00.
            </p>
          </div>
        ) : (
          <div className="p-6 rounded-3xl bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 text-white shadow-xl space-y-6">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-widest font-bold bg-white/20 px-3 py-1 rounded-full">
                Wrapped da Casa • Semana {weekStart}
              </span>
              <Trophy className="w-8 h-8 text-yellow-300" />
            </div>

            <div>
              <p className="text-sm opacity-90">Sua pontuação proporcional final:</p>
              <p className="text-5xl font-black mt-1">
                {Number(myRetro?.total_points_earned ?? 0).toFixed(0)}{' '}
                <span className="text-xl font-semibold opacity-80">/ 1000 pts</span>
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 bg-black/20 p-4 rounded-2xl text-center">
              <div>
                <p className="text-xs opacity-80">Tarefas</p>
                <p className="text-xl font-bold">
                  {myRetro?.completed_tasks ?? 0}/{myRetro?.total_tasks ?? 0}
                </p>
              </div>
              <div>
                <p className="text-xs opacity-80">Aproveitamento</p>
                <p className="text-xl font-bold">{Number(myRetro?.completion_percentage ?? 0).toFixed(0)}%</p>
              </div>
              <div>
                <p className="text-xs opacity-80">Posição</p>
                <p className="text-xl font-bold">#{myRetro?.ranking_position ?? '-'}</p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Painel Admin / Relatório Geral Exclusivo da Manuella */}
      {profile.can_view_general_report && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Crown className="w-6 h-6 text-amber-500" />
            <h2 className="text-2xl font-bold">Relatório Geral Comparativo (Exclusivo Manuella)</h2>
          </div>
          <p className={`text-sm ${theme.textSecondary}`}>
            Comparativo semanal justo entre as 4 integrantes (Prêmio: R$ 20,00 — R$ 5,00 de cada).
          </p>

          <div className={`rounded-2xl overflow-hidden ${theme.cardBg}`}>
            <table className="w-full text-left text-sm">
              <thead className={`${theme.accentBg} ${theme.accentText}`}>
                <tr>
                  <th className="p-3">#</th>
                  <th className="p-3">Integrante</th>
                  <th className="p-3">Pontos (Meta 1000)</th>
                  <th className="p-3">Concluídas</th>
                  <th className="p-3">Dívidas</th>
                </tr>
              </thead>
              <tbody>
                {manuellaReport.map((row) => (
                  <tr key={row.profile_id} className="border-t border-gray-400/20">
                    <td className="p-3 font-bold">#{row.ranking_position}</td>
                    <td className="p-3 font-bold">{row.name}</td>
                    <td className="p-3">{Number(row.total_points_earned).toFixed(1)} pts</td>
                    <td className="p-3">
                      {row.completed_tasks}/{row.total_tasks} ({Number(row.completion_percentage).toFixed(0)}%)
                    </td>
                    <td className="p-3">{row.open_debt_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export default function RetrospectivaPage() {
  return <ThemeShell>{(profile) => <RetrospectivaContent profile={profile} />}</ThemeShell>;
}
