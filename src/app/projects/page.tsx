'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Project } from '@/lib/types';

export default function ProjectsPage() {
  const [user, setUser] = useState<any>(null);
  const [projects, setProjects] = useState<Project[]>([]);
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
      await loadProjects(session.user.id);
      setLoading(false);
    };
    checkAuth();
  }, [router]);

  const loadProjects = async (userId: string) => {
    const { data } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    setProjects(data || []);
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
              <span className="px-3 py-2 text-sm text-white font-medium">Projetos</span>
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
            <h2 className="text-3xl font-bold text-white mb-2">Projetos</h2>
            <p className="text-gray-400">Organize suas notas por projeto</p>
          </div>
          <button className="btn-primary flex items-center gap-2">
            <span>+</span>
            <span>Novo Projeto</span>
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="card-dark text-center py-20">
            <div className="text-6xl mb-6">📋</div>
            <h3 className="text-xl font-semibold text-white mb-3">Nenhum projeto criado</h3>
            <p className="text-gray-400 mb-6 max-w-md mx-auto">
              Crie seu primeiro projeto para organizar suas notas e aumentar sua produtividade.
            </p>
            <button className="btn-primary">Criar primeiro projeto</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div key={project.id} className="card-dark group">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-900/50 flex items-center justify-center border border-blue-800">
                      <span className="text-xl">📁</span>
                    </div>
                    <h3 className="text-lg font-semibold text-white group-hover:text-blue-400 transition">
                      {project.name}
                    </h3>
                  </div>
                </div>
                {project.description && (
                  <p className="text-gray-400 text-sm mb-4 line-clamp-2">{project.description}</p>
                )}
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Criado em {new Date(project.created_at).toLocaleDateString('pt-BR')}</span>
                  <button className="text-blue-400 hover:text-blue-300 transition">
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
