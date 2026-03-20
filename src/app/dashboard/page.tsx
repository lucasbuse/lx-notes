'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Workspace, Project, Note } from '@/lib/types';

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'workspaces' | 'projects' | 'notes'>('overview');
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
        return;
      }
      setUser(session.user);

      // Carregar workspaces
      const { data: workspacesData } = await supabase
        .from('workspaces')
        .select('*')
        .eq('user_id', session.user.id);

      if (workspacesData) {
        setWorkspaces(workspacesData);

        // Carregar projetos do primeiro workspace
        const defaultWs = workspacesData.find((w: Workspace) => w.is_default) || workspacesData[0];
        if (defaultWs) {
          const { data: projectsData } = await supabase
            .from('projects')
            .select('*')
            .eq('workspace_id', defaultWs.id);
          setProjects(projectsData || []);

          // Carregar notas
          const { data: notesData } = await supabase
            .from('notes')
            .select('*')
            .eq('workspace_id', defaultWs.id)
            .order('updated_at', { ascending: false });
          setNotes(notesData || []);
        }
      }

      setLoading(false);
    };

    checkAuth();
  }, [router]);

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

  const tabs = [
    { id: 'overview', label: 'Visão Geral', icon: '🏠' },
    { id: 'workspaces', label: 'Workspaces', icon: '📁' },
    { id: 'projects', label: 'Projetos', icon: '📋' },
    { id: 'notes', label: 'Notas', icon: '📝' },
  ];

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="glass border-b border-gray-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="logo-lx text-2xl text-white">LX Notes</h1>

          {/* Navegação Desktop */}
          <nav className="hidden md:flex items-center gap-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                <span>{tab.icon}</span>
                <span className="text-sm font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-4">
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

      {/* Navegação Mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 glass border-t border-gray-800 z-50">
        <div className="flex justify-around py-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded transition ${
                activeTab === tab.id
                  ? 'text-blue-400'
                  : 'text-gray-500'
              }`}
            >
              <span className="text-lg">{tab.icon}</span>
              <span className="text-xs">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-8 pb-24 md:pb-8">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <section>
              <h2 className="text-2xl font-bold text-white mb-6">Visão Geral</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="card-dark">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white">Workspaces</h3>
                    <span className="text-3xl">📁</span>
                  </div>
                  <p className="text-3xl font-bold text-blue-400">{workspaces.length}</p>
                  <p className="text-sm text-gray-500 mt-2">Total de workspaces</p>
                </div>

                <div className="card-dark">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white">Projetos</h3>
                    <span className="text-3xl">📋</span>
                  </div>
                  <p className="text-3xl font-bold text-purple-400">{projects.length}</p>
                  <p className="text-sm text-gray-500 mt-2">Total de projetos</p>
                </div>

                <div className="card-dark">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white">Notas</h3>
                    <span className="text-3xl">📝</span>
                  </div>
                  <p className="text-3xl font-bold text-green-400">{notes.length}</p>
                  <p className="text-sm text-gray-500 mt-2">Total de notas</p>
                </div>
              </div>
            </section>

            <section>
              <h3 className="text-xl font-bold text-white mb-4">Workspace Padrão</h3>
              <div className="card-dark">
                {workspaces.find(w => w.is_default) ? (
                  <div>
                    <h4 className="text-lg font-semibold text-white mb-2">
                      {workspaces.find(w => w.is_default)?.name}
                    </h4>
                    <p className="text-gray-400 text-sm">
                      Seu workspace principal criado automaticamente
                    </p>
                  </div>
                ) : (
                  <p className="text-gray-500">Nenhum workspace padrão definido</p>
                )}
              </div>
            </section>
          </div>
        )}

        {/* Workspaces Tab */}
        {activeTab === 'workspaces' && (
          <section>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">Workspaces</h2>
              <button className="btn-primary">+ Novo Workspace</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {workspaces.map((ws) => (
                <div key={ws.id} className="card-dark">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-lg font-semibold text-white">{ws.name}</h3>
                    {ws.is_default && (
                      <span className="px-2 py-1 bg-blue-900/50 text-blue-300 text-xs rounded border border-blue-800">
                        Padrão
                      </span>
                    )}
                  </div>
                  {ws.description && (
                    <p className="text-gray-400 text-sm mb-4">{ws.description}</p>
                  )}
                  <div className="text-xs text-gray-500">
                    Criado em {new Date(ws.created_at).toLocaleDateString('pt-BR')}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Projects Tab */}
        {activeTab === 'projects' && (
          <section>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">Projetos</h2>
              <button className="btn-primary">+ Novo Projeto</button>
            </div>

            {projects.length === 0 ? (
              <div className="card-dark text-center py-12">
                <p className="text-gray-500 mb-4">Nenhum projeto criado ainda.</p>
                <button className="btn-primary">Criar primeiro projeto</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map((project) => (
                  <div key={project.id} className="card-dark">
                    <h3 className="text-lg font-semibold text-white mb-2">{project.name}</h3>
                    {project.description && (
                      <p className="text-gray-400 text-sm mb-4">{project.description}</p>
                    )}
                    <div className="text-xs text-gray-500">
                      Criado em {new Date(project.created_at).toLocaleDateString('pt-BR')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Notes Tab */}
        {activeTab === 'notes' && (
          <section>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">Notas</h2>
              <button className="btn-primary">+ Nova Nota</button>
            </div>

            {notes.length === 0 ? (
              <div className="card-dark text-center py-12">
                <p className="text-gray-500 mb-4">Nenhuma nota criada ainda.</p>
                <button className="btn-primary">Criar primeira nota</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {notes.map((note) => (
                  <div key={note.id} className="card-dark">
                    <h3 className="text-lg font-semibold text-white mb-2">{note.title}</h3>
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
                    <div className="text-xs text-gray-500">
                      Atualizada em {new Date(note.updated_at).toLocaleDateString('pt-BR')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
