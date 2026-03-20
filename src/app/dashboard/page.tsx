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
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">LX Notes</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">{user?.email}</span>
            <button
              onClick={handleSignOut}
              className="px-4 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Workspaces */}
          <section>
            <h2 className="text-xl font-semibold mb-4">Workspaces</h2>
            <div className="space-y-2">
              {workspaces.map((ws) => (
                <div
                  key={ws.id}
                  className="p-4 bg-white rounded shadow"
                >
                  <h3 className="font-medium">{ws.name}</h3>
                  {ws.is_default && (
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                      Padrão
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Projects */}
          <section>
            <h2 className="text-xl font-semibold mb-4">Projetos</h2>
            <div className="space-y-2">
              {projects.length === 0 ? (
                <p className="text-gray-500">Nenhum projeto ainda.</p>
              ) : (
                projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="p-4 bg-white rounded shadow"
                  >
                    <h3 className="font-medium">{proj.name}</h3>
                    {proj.description && (
                      <p className="text-sm text-gray-600">{proj.description}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Recent Notes */}
          <section>
            <h2 className="text-xl font-semibold mb-4">Notas Recentes</h2>
            <div className="space-y-2">
              {notes.length === 0 ? (
                <p className="text-gray-500">Nenhuma nota ainda.</p>
              ) : (
                notes.slice(0, 5).map((note) => (
                  <div
                    key={note.id}
                    className="p-4 bg-white rounded shadow"
                  >
                    <h3 className="font-medium">{note.title}</h3>
                    {note.content && (
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {note.content.substring(0, 100)}...
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Links rápidos */}
        <div className="mt-8 flex gap-4">
          <a
            href="/notes"
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Ver Todas as Notas
          </a>
          <a
            href="/projects"
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Gerenciar Projetos
          </a>
        </div>
      </main>
    </div>
  );
}
