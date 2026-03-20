'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Note } from '@/lib/types';

export default function NotesPage() {
  const [user, setUser] = useState<any>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
        return;
      }
      setUser(session.user);
      await loadNotes(session.user.id);
      setLoading(false);
    };
    checkAuth();
  }, [router]);

  const loadNotes = async (userId: string) => {
    const { data } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    setNotes(data || []);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-xl text-white">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <header className="glass border-b border-gray-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-6">
            <h1 className="logo-lx text-2xl text-white">LX Notes</h1>
            <nav className="hidden md:flex items-center gap-2">
              <a href="/dashboard" className="px-3 py-2 text-sm text-gray-400 hover:text-white transition rounded-lg">
                Dashboard
              </a>
              <span className="text-gray-600">/</span>
              <span className="px-3 py-2 text-sm text-white font-medium">Notas</span>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <a href="/dashboard" className="text-gray-400 hover:text-white transition">
              ← Voltar
            </a>
            <span className="text-sm text-gray-400 hidden sm:block">{user?.email}</span>
            <button
              onClick={handleSignOut}
              className="px-4 py-2 text-sm bg-red-900/50 text-red-300 border border-red-800 rounded-lg hover:bg-red-900/70 transition"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">Todas as Notas</h2>
            <p className="text-gray-400">Capture e organize suas ideias</p>
          </div>
          <button className="btn-primary flex items-center gap-2">
            <span>+</span>
            <span>Nova Nota</span>
          </button>
        </div>

        {notes.length === 0 ? (
          <div className="card-dark text-center py-20">
            <div className="text-6xl mb-6">📝</div>
            <h3 className="text-xl font-semibold text-white mb-3">Nenhuma nota criada</h3>
            <p className="text-gray-400 mb-6 max-w-md mx-auto">
              Crie sua primeira nota para começar a organizar suas ideias e projetos.
            </p>
            <button className="btn-primary">Criar primeira nota</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {notes.map((note) => (
              <div key={note.id} className="card-dark group">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-semibold text-white group-hover:text-green-400 transition">
                    {note.title}
                  </h3>
                  {note.is_pinned && (
                    <span className="text-yellow-400" title="Fixada">📌</span>
                  )}
                </div>
                {note.content && (
                  <p className="text-gray-400 text-sm mb-4 line-clamp-3">
                    {note.content}
                  </p>
                )}
                {note.tags && note.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {note.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-1 bg-purple-900/30 text-purple-300 text-xs rounded border border-purple-800"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Atualizada em {new Date(note.updated_at).toLocaleDateString('pt-BR')}</span>
                  <button className="text-green-400 hover:text-green-300 transition">
                    Abrir →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
