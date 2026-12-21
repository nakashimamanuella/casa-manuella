'use client';

import { useCallback, useEffect, useState } from 'react';
import { HandHeart, MessageSquarePlus } from 'lucide-react';
import ThemeShell from '@/components/ThemeShell';
import { supabase } from '@/lib/supabase/client';
import { Observation, Profile, PublicBoardItem, Room } from '@/types/database';
import { THEMES } from '@/lib/themes';

function MuralContent({ profile }: { profile: Profile }) {
  const [boardItems, setBoardItems] = useState<PublicBoardItem[]>([]);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [obsTitle, setObsTitle] = useState('');
  const [obsContent, setObsContent] = useState('');
  const [obsRoomId, setObsRoomId] = useState('');
  const [feedback, setFeedback] = useState('');

  const theme = THEMES[profile.theme];

  const loadMural = useCallback(async () => {
    await supabase.rpc('fn_sync_public_board');

    const [{ data: board }, { data: obs }, { data: rms }] = await Promise.all([
      supabase.from('vw_public_incomplete_board').select('*'),
      supabase
        .from('observations')
        .select('*, author:profiles!observations_author_profile_id_fkey(name), rooms(name)')
        .order('created_at', { ascending: false })
        .limit(20),
      supabase.from('rooms').select('*').order('name'),
    ]);

    if (board) setBoardItems(board as PublicBoardItem[]);
    if (obs) setObservations(obs as Observation[]);
    if (rms) setRooms(rms as Room[]);
  }, []);

  useEffect(() => {
    loadMural();
  }, [loadMural]);

  const handleClaim = async (assignmentId: string) => {
    setFeedback('');
    const { error } = await supabase.rpc('fn_claim_public_task', {
      p_assignment_id: assignmentId,
      p_claimer_profile_id: profile.id,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setFeedback('Tarefa assumida! Conclua até 23:59 ou ela voltará para o mural amanhã.');
    await loadMural();
  };

  const handleAddObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!obsTitle.trim() || !obsContent.trim()) return;

    await supabase.from('observations').insert({
      author_profile_id: profile.id,
      room_id: obsRoomId || null,
      title: obsTitle.trim(),
      content: obsContent.trim(),
    });

    setObsTitle('');
    setObsContent('');
    setObsRoomId('');
    await loadMural();
  };

  return (
    <div className="space-y-8">
      {/* Seção Mural Público */}
      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold">Mural Público — Tarefas Incompletas</h2>
          <p className={`text-sm ${theme.textSecondary}`}>
            Quem pegar assume a tarefa até 23:59. Se outra pessoa cobrir atraso, a responsável original acumula uma Dívida de Tarefa.
          </p>
        </div>

        {feedback && (
          <div className="p-3 rounded-lg bg-amber-500/20 border border-amber-500 text-sm font-semibold">
            {feedback}
          </div>
        )}

        {boardItems.length === 0 ? (
          <div className={`p-6 rounded-2xl text-center ${theme.cardBg}`}>
            <p className={theme.textSecondary}>Nenhuma tarefa atrasada no mural no momento!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {boardItems.map((item) => (
              <div key={item.assignment_id} className={`p-4 rounded-xl ${theme.cardBg} flex flex-col justify-between gap-3`}>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{item.task_title}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-500 font-bold uppercase">
                      {item.effort_level}
                    </span>
                  </div>
                  <p className={`text-xs mt-1 ${theme.textSecondary}`}>
                    Cômodo: <strong>{item.room_name ?? 'Geral'}</strong> • Responsável original:{' '}
                    <strong>{item.original_profile_name}</strong>
                  </p>
                  <p className={`text-xs ${theme.textSecondary}`}>Data prevista: {item.scheduled_date}</p>
                </div>

                <button
                  onClick={() => handleClaim(item.assignment_id)}
                  className={`flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-bold ${theme.buttonPrimary}`}
                >
                  <HandHeart className="w-4 h-4" />
                  <span>Pegar tarefa</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Seção Mural de Observações */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Mural de Observações</h2>

        <form onSubmit={handleAddObservation} className={`p-5 rounded-2xl ${theme.cardBg} space-y-3`}>
          <div className="flex items-center gap-2 font-bold">
            <MessageSquarePlus className="w-5 h-5" />
            <span>Registrar Ocorrência</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Título da observação"
              value={obsTitle}
              onChange={(e) => setObsTitle(e.target.value)}
              className="px-3 py-2 rounded-lg border border-gray-400/40 bg-transparent"
            />
            <select
              value={obsRoomId}
              onChange={(e) => setObsRoomId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-gray-400/40 bg-transparent"
            >
              <option value="" className="text-black">Cômodo (opcional)</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id} className="text-black">
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <textarea
            required
            rows={2}
            placeholder="Descreva a ocorrência..."
            value={obsContent}
            onChange={(e) => setObsContent(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-400/40 bg-transparent"
          />
          <button type="submit" className={`px-4 py-2 rounded-lg text-sm font-bold ${theme.buttonPrimary}`}>
            Publicar Observação
          </button>
        </form>

        <div className="space-y-3">
          {observations.map((obs) => (
            <div key={obs.id} className={`p-4 rounded-xl ${theme.cardBg}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-bold">{obs.title}</h3>
                <span className={`text-xs ${theme.textSecondary}`}>
                  {obs.author?.name} {obs.rooms?.name ? `• ${obs.rooms.name}` : ''}
                </span>
              </div>
              <p className={`text-sm mt-1 ${theme.textSecondary}`}>{obs.content}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function MuralPage() {
  return <ThemeShell>{(profile) => <MuralContent profile={profile} />}</ThemeShell>;
}
