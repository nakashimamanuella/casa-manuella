'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, Calendar, CheckSquare, Copy, LogOut, MessageSquareWarning, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { DailyReminder, Profile } from '@/types/database';
import { THEMES } from '@/lib/themes';
import { isAfter20hBrazil } from '@/lib/date-utils';

interface ThemeShellProps {
  children: (profile: Profile) => React.ReactNode;
}

export default function ThemeShell({ children }: ThemeShellProps) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [reminder, setReminder] = useState<DailyReminder | null>(null);
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const profileId = localStorage.getItem('active_profile_id');
    if (!profileId) {
      router.push('/');
      return;
    }

    const loadProfileAndAlerts = async () => {
      await supabase.rpc('fn_sync_public_board');

      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', profileId)
        .single();

      if (!prof) {
        localStorage.removeItem('active_profile_id');
        router.push('/');
        return;
      }
      setProfile(prof as Profile);

      const { data: rem } = await supabase
        .from('vw_daily_pending_reminders')
        .select('*')
        .eq('profile_id', profileId)
        .maybeSingle();

      if (rem) setReminder(rem as DailyReminder);
    };

    loadProfileAndAlerts();
  }, [router, pathname]);

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 text-gray-700">
        Carregando seu ambiente personalizado...
      </div>
    );
  }

  const theme = THEMES[profile.theme];
  const showAlert20h = (reminder?.is_reminder_time || isAfter20hBrazil()) && (reminder?.pending_count ?? 0) > 0;

  const handleCopyWhatsApp = async () => {
    if (!reminder?.whatsapp_message) return;
    await navigator.clipboard.writeText(reminder.whatsapp_message);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleLogout = () => {
    localStorage.removeItem('active_profile_id');
    router.push('/');
  };

  const navItems = [
    { href: '/dashboard', label: 'Minhas Tarefas', icon: CheckSquare },
    { href: '/mural', label: 'Mural & Obs.', icon: MessageSquareWarning },
    { href: '/agenda', label: 'Agenda', icon: Calendar },
    { href: '/retrospectiva', label: 'Retrospectiva', icon: Sparkles },
  ];

  return (
    <div className={`min-h-screen ${theme.pageBg} ${theme.fontClass} transition-colors`}>
      <header className={`sticky top-0 z-30 px-4 py-3 backdrop-blur-md ${theme.borderClass} bg-opacity-95`}>
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${theme.accentBg} ${theme.accentText}`}>
              {theme.badge}
            </span>
            <div>
              <h1 className="font-bold text-lg leading-tight">Olá, {profile.name}</h1>
              <p className={`text-xs ${theme.textSecondary}`}>{profile.role_description}</p>
            </div>
          </div>

          <nav className="flex items-center gap-2 flex-wrap">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition ${
                    active ? theme.buttonPrimary : `${theme.cardBg} opacity-85 hover:opacity-100`
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-semibold bg-red-600/15 text-red-600 hover:bg-red-600/25"
            >
              <LogOut className="w-4 h-4" />
              <span>Sair</span>
            </button>
          </nav>
        </div>
      </header>

      {showAlert20h && reminder && (
        <div className="max-w-5xl mx-auto px-4 pt-4">
          <div className="p-4 rounded-xl bg-amber-500 text-black border-2 border-black flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
            <div className="flex items-start gap-3">
              <Bell className="w-6 h-6 shrink-0 mt-0.5 animate-bounce" />
              <div>
                <p className="font-bold">Lembrete das 20:00 — Você tem {reminder.pending_count} tarefa(s) pendente(s) hoje!</p>
                <p className="text-xs opacity-90">Se não concluir hoje, elas irão para o Mural Público.</p>
              </div>
            </div>
            <button
              onClick={handleCopyWhatsApp}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-black text-white font-semibold text-sm hover:bg-gray-800 shrink-0"
            >
              <Copy className="w-4 h-4" />
              <span>{copied ? 'Copiado!' : 'Copiar lembrete para WhatsApp'}</span>
            </button>
          </div>
        </div>
      )}

      <main className="max-w-5xl mx-auto p-4 pb-16">{children(profile)}</main>
    </div>
  );
}
