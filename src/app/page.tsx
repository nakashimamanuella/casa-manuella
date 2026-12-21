'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, KeyRound, UserCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Profile } from '@/types/database';
import { THEMES } from '@/lib/themes';

export default function LoginPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selected, setSelected] = useState<Profile | null>(null);
  const [password, setPassword] = useState('');
  const [secretQuestion, setSecretQuestion] = useState('');
  const [secretAnswer, setSecretAnswer] = useState('');
  const [credentialInput, setCredentialInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    supabase
      .from('profiles')
      .select('*')
      .order('age', { ascending: false })
      .then(({ data }) => {
        if (data) setProfiles(data as Profile[]);
      });
  }, []);

  const handleFirstAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setErrorMsg('');
    setLoading(true);

    const { error } = await supabase.rpc('fn_setup_profile_credentials', {
      p_profile_id: selected.id,
      p_password: password || null,
      p_secret_question: secretQuestion || null,
      p_secret_answer: secretAnswer || null,
    });

    setLoading(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    localStorage.setItem('active_profile_id', selected.id);
    router.push('/dashboard');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setErrorMsg('');
    setLoading(true);

    const { data: isValid, error } = await supabase.rpc('fn_verify_profile_login', {
      p_profile_id: selected.id,
      p_credential: credentialInput,
    });

    setLoading(false);
    if (error || !isValid) {
      setErrorMsg('Senha ou resposta secreta incorreta.');
      return;
    }

    localStorage.setItem('active_profile_id', selected.id);
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6">
      <div className="max-w-3xl w-full space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Casa Gamificada</h1>
          <p className="text-slate-400">Selecione seu perfil para acessar suas tarefas privadas</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {profiles.map((prof) => {
            const theme = THEMES[prof.theme];
            const isSelected = selected?.id === prof.id;
            return (
              <button
                key={prof.id}
                onClick={() => {
                  setSelected(prof);
                  setErrorMsg('');
                }}
                className={`p-5 rounded-2xl text-left transition transform ${theme.pageBg} ${theme.borderClass} ${
                  isSelected ? 'ring-4 ring-emerald-400 scale-[1.02]' : 'opacity-90 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold">{prof.name}</span>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${theme.accentBg} ${theme.accentText}`}>
                    {theme.badge}
                  </span>
                </div>
                <p className={`text-xs mt-2 ${theme.textSecondary}`}>{prof.role_description}</p>
                <p className="text-xs mt-3 font-semibold opacity-75">
                  {prof.is_first_access ? '✨ Primeiro acesso (criar senha)' : '🔒 Acesso com senha/pergunta'}
                </p>
              </button>
            );
          })}
        </div>

        {selected && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md mx-auto">
            {selected.is_first_access ? (
              <form onSubmit={handleFirstAccess} className="space-y-4">
                <div className="flex items-center gap-2 text-emerald-400 font-bold">
                  <UserCheck className="w-5 h-5" />
                  <h2>Primeiro Acesso — {selected.name}</h2>
                </div>
                <p className="text-xs text-slate-400">
                  Crie uma senha OU configure uma pergunta secreta para seus próximos acessos.
                </p>
                <div>
                  <label className="block text-xs font-semibold mb-1">Senha (opcional se usar pergunta)</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 3 caracteres"
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Pergunta Secreta (opcional)</label>
                  <input
                    type="text"
                    value={secretQuestion}
                    onChange={(e) => setSecretQuestion(e.target.value)}
                    placeholder="Ex: Nome do meu primeiro bichinho?"
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Resposta Secreta</label>
                  <input
                    type="text"
                    value={secretAnswer}
                    onChange={(e) => setSecretAnswer(e.target.value)}
                    placeholder="Sua resposta"
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                  />
                </div>
                {errorMsg && <p className="text-xs text-red-400 font-semibold">{errorMsg}</p>}
                <button
                  disabled={loading}
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold"
                >
                  {loading ? 'Salvando...' : 'Salvar e Entrar'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="flex items-center gap-2 text-sky-400 font-bold">
                  <Lock className="w-5 h-5" />
                  <h2>Entrar como {selected.name}</h2>
                </div>
                {selected.secret_question && (
                  <p className="text-xs text-slate-300 bg-slate-800 p-2.5 rounded-lg flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Pergunta secreta: <strong>{selected.secret_question}</strong></span>
                  </p>
                )}
                <div>
                  <label className="block text-xs font-semibold mb-1">Senha ou Resposta Secreta</label>
                  <input
                    type="password"
                    required
                    value={credentialInput}
                    onChange={(e) => setCredentialInput(e.target.value)}
                    placeholder="Digite sua senha ou resposta"
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                  />
                </div>
                {errorMsg && <p className="text-xs text-red-400 font-semibold">{errorMsg}</p>}
                <button
                  disabled={loading}
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold"
                >
                  {loading ? 'Verificando...' : 'Entrar'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
