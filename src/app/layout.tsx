import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Casa Gamificada | Família em Ação',
  description: 'Gerenciamento gamificado de tarefas domésticas com pontuação proporcional justa.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <script src="https://tailwindcss.com"></script>
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}


