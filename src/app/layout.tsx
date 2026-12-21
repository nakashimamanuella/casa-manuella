
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Casa em Jogo | Família em Ação',
  description:
    'Uma plataforma gamificada para organizar tarefas domésticas, acompanhar conquistas e manter a casa em harmonia.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
