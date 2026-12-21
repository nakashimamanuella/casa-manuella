'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarPlus, Sparkles } from 'lucide-react';
import ThemeShell from '@/components/ThemeShell';
import { supabase } from '@/lib/supabase/client';
import { EventType, Profile, ScheduleEvent } from '@/types/database';
import { THEMES } from '@/lib/themes';

function AgendaContent({ profile }: { profile: Profile }) {
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<EventType>('prova');
  const [eventDate, setEventDate] = useState('');
  const [reducesHeavy, setReducesHeavy] = useState(true);
  const [reorgMessage, setReorgMessage] = useState('');

  const theme = THEMES[profile.theme];

  const loadEvents = useCallback(async () => {
    const { data } = await supabase
      .from('schedule_events')
      .select('*')
      .eq('profile_id', profile.id)
      .order('event_date', { ascending: true });
    if (data) setEvents(data as ScheduleEvent[]);
  }, [profile.id]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setReorgMessage('');

    const { data: created, error } = await supabase
      .from('schedule_events')
      .insert({
        profile_id: profile.id,
        title,
        event_type: eventType,
        event_date: eventDate,
        reduces_heavy_tasks: reducesHeavy,
      })
      .select()
      .single();

    if (error || !created) return;

    if (reducesHeavy) {
      const { data: movedCount } = await supabase.rpc('fn_reorganize_heavy_tasks_for_event', {
        p_event_id: created.id,
      });
      setReorgMessage(
        `Evento salvo! ${movedCount ?? 0} tarefa(s) pesada(s) da véspera/dia foram redistribuídas automaticamente.`
      );
    } else {
      setReorgMessage('Evento salvo na sua agenda!');
    }

    setTitle('');
    setEventDate('');
    await loadEvents();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Agenda & Reorganização Inteligente</h2>
        <p className={`text-sm ${theme.textSecondary}`}>
          Cadastre provas, consultas ou compromissos. Tarefas pesadas na véspera e no dia são redistribuídas automaticamente.
        </p>
      </div>

      <form onSubmit={handleCreateEvent} className={`p-5 rounded-2xl ${theme.cardBg} space-y-4`}>
        <div className="flex items-center gap-2 font-bold">
          <CalendarPlus className="w-5 h-5" />
          <span>Novo Compromisso</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder="Ex: Prova de Matemática"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-400/40 bg-transparent"
          />
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value as EventType)}
            className="px-3 py-2 rounded-lg border border-gray-400/40 bg-transparent"
          >
            <option value="prova" className="text-black">Prova</option>
            <option value="trabalho" className="text-black">Trabalho</option>
            <option value="consulta" className="text-black">Consulta Médica</option>
            <option value="compromisso" className="text-black">Compromisso</option>
            <option value="volta_as_aulas" className="text-black">Volta às Aulas</option>
            <option value="outro" className="text-black">Outro</option>
          </select>
          <input
            type="date"
            required
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-400/40 bg-transparent"
          />
        </div>

        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={reducesHeavy}
            onChange={(e) => setReducesHeavy(e.target.checked)}
          />
          <span>Redistribuir tarefas pesadas automaticamente na véspera e no dia</span>
        </label>

        {reorgMessage && (
          <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500 text-sm font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{reorgMessage}</span>
          </div>
        )}

        <button type="submit" className={`px-5 py-2 rounded-lg text-sm font-bold ${theme.buttonPrimary}`}>
          Salvar e Reorganizar
        </button>
      </form>

      <div className="space-y-3">
        <h3 className="font-bold text-lg">Seus Eventos Cadastrados</h3>
        {events.map((ev) => (
          <div key={ev.id} className={`p-4 rounded-xl ${theme.cardBg} flex items-center justify-between`}>
            <div>
              <p className="font-bold">{ev.title}</p>
              <p className={`text-xs ${theme.textSecondary} capitalize`}>
                {ev.event_type.replace('_', ' ')} • {ev.event_date}
              </p>
            </div>
            {ev.reduces_heavy_tasks && (
              <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${theme.accentBg} ${theme.accentText}`}>
                Proteção Pesadas Ativa
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AgendaPage() {
  return <ThemeShell>{(profile) => <AgendaContent profile={profile} />}</ThemeShell>;
}
