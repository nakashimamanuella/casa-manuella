casa-gamificada/
├── .env.local.example
├── package.json
├── src/
│   ├── app/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── page.tsx                  # Login (Seleção de Perfil + Primeiro Acesso / Senha)
│   │   ├── dashboard/
│   │   │   └── page.tsx              # Painel Privado (Tarefas, Progresso %, Dívidas, Frases)
│   │   ├── mural/
│   │   │   └── page.tsx              # Mural Público (Tarefas Incompletas) + Observações
│   │   ├── agenda/
│   │   │   └── page.tsx              # Agenda + Reorganização Automática de Tarefas Pesadas
│   │   └── retrospectiva/
│   │       └── page.tsx              # Spotify Wrapped (Domingo 07h) + Painel Geral da Manuella
│   ├── components/
│   │   └── ThemeShell.tsx            # Layout temático (Snoopy, Minimalista, Pantera, Cerejas) + Alerta 20h
│   ├── lib/
│   │   ├── date-utils.ts             # Datas (America/Sao_Paulo), Domingo 07h e Alerta 20h
│   │   ├── task-generator.ts         # Distribuição semanal inteligente respeitando restrições
│   │   ├── themes.ts                 # Configuração visual completa dos 4 temas
│   │   └── supabase/
│   │       └── client.ts             # Cliente Supabase
│   └── types/
│       └── database.ts               # Tipagem exata do banco SQL
