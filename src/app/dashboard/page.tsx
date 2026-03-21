'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Workspace, Project, Note, Tab } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner, LoadingScreen } from '@/components/ui/Spinner';

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'workspaces' | 'projects' | 'notes'>('overview');
  const [createModal, setCreateModal] = useState<'workspace' | 'project' | 'note' | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '', title: '', content: '', tags: '' });
  const router = useRouter();

  const loadData = useCallback(async (userId: string) => {
    const { data: workspacesData } = await supabase.from('workspaces').select('*').eq('user_id', userId);
    if (workspacesData) {
      setWorkspaces(workspacesData);
      const defaultWs = workspacesData.find((w: Workspace) => w.is_default) || workspacesData[0];
      if (defaultWs) {
        const { data: projectsData } = await supabase.from('projects').select('*').eq('workspace_id', defaultWs.id);
        setProjects(projectsData || []);
        const { data: notesData } = await supabase.from('notes').select('*').eq('workspace_id', defaultWs.id).order('updated_at', { ascending: false });
        setNotes(notesData || []);
      }
    }
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) { router.push('/login'); return; }
        setUser(session.user);
        await loadData(session.user.id);
      } catch (error: any) {
        console.error('Dashboard auth error:', error);
        alert('Erro de autenticação: ' + error.message);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session) {
        setUser(session.user);
        try {
          await loadData(session.user.id);
        } catch (error) {
          console.error('Dashboard data load error:', error);
        }
      } else {
        router.push('/login');
      }
    });
    return () => subscription.unsubscribe();
  }, [router, loadData]);

  const handleSignOut = async () => { await supabase.auth.signOut(); router.push('/login'); };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !createModal) return;

    if (createModal === 'workspace') {
      const { error } = await supabase.from('workspaces').insert([{ user_id: user.id, name: formData.name, description: formData.description, is_default: workspaces.length === 0 }]);
      if (error) alert('Erro: ' + error.message);
    } else if (createModal === 'project') {
      const defaultWs = workspaces.find(w => w.is_default) || workspaces[0];
      if (!defaultWs) { alert('Crie um workspace primeiro'); return; }
      const { error } = await supabase.from('projects').insert([{ user_id: user.id, workspace_id: defaultWs.id, name: formData.name, description: formData.description }]);
      if (error) alert('Erro: ' + error.message);
    } else if (createModal === 'note') {
      const defaultWs = workspaces.find(w => w.is_default) || workspaces[0];
      if (!defaultWs) { alert('Crie um workspace primeiro'); return; }
      const tags = formData.tags.split(',').map(t => t.trim()).filter(Boolean);
      const { error } = await supabase.from('notes').insert([{ user_id: user.id, workspace_id: defaultWs.id, title: formData.title, content: formData.content, tags }]);
      if (error) alert('Erro: ' + error.message);
    }

    await loadData(user.id);
    setCreateModal(null);
    setFormData({ name: '', description: '', title: '', content: '', tags: '' });
  };

  if (loading) return <LoadingScreen />;

  const tabs: Tab[] = [
    { id: 'overview', label: 'Visão Geral', icon: '🏠' },
    { id: 'workspaces', label: 'Workspaces', icon: '📁' },
    { id: 'projects', label: 'Projetos', icon: '📋' },
    { id: 'notes', label: 'Notas', icon: '📝' },
    { id: 'calendar', label: 'Calendário', icon: '📅', href: '/calendar' },
  ];

  const defaultWorkspace = workspaces.find(w => w.is_default) || workspaces[0];

  return (
    <div className="min-h-screen bg-black flex flex-col">
      <header className="glass-dark border-b border-gray-800 sticky top-0 z-50">
        <div className="container-main flex justify-between items-center">
          <div className="flex items-center gap-6">
            <h1 className="logo-lx text-2xl text-white">LX Notes</h1>
            <nav className="hidden md:flex items-center gap-2">
              {tabs.map((tab) => (
                <a key={tab.id} href={tab.href || '#'} onClick={(e) => { if (!tab.href) { e.preventDefault(); setActiveTab(tab.id as any); } }} className={`px-3 py-2 text-sm rounded-lg transition ${activeTab === tab.id || (tab.href && tab.href === '/calendar' && false) ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800'}`}>
                  {tab.label}
                </a>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-400 hidden sm:block">{user?.email}</span>
            <Button variant="secondary" size="sm" onClick={handleSignOut}>Sair</Button>
          </div>
        </div>
      </header>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 glass-dark border-t border-gray-800 z-50">
        <div className="flex justify-around py-2">
          {tabs.slice(0, 5).map((tab) => (
            <a key={tab.id} href={tab.href || '#'} onClick={(e) => { if (!tab.href) { e.preventDefault(); setActiveTab(tab.id as any); } }} className={`flex flex-col items-center gap-1 px-3 py-2 rounded transition ${(activeTab === tab.id && !tab.href) || tab.href === '/calendar' ? 'text-blue-400' : 'text-gray-500'}`}>
              <span className="text-lg">{tab.icon}</span>
              <span className="text-xs">{tab.label}</span>
            </a>
          ))}
        </div>
      </nav>

      <main className="container-main flex-1 animate-fade-in">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <section>
              <h2 className="text-2xl font-bold text-white mb-6">Visão Geral</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card hover>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white">Workspaces</h3>
                    <span className="text-3xl">📁</span>
                  </div>
                  <p className="text-3xl font-bold text-blue-400">{workspaces.length}</p>
                  <p className="text-sm text-gray-500 mt-2">Total de workspaces</p>
                </Card>
                <Card hover>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white">Projetos</h3>
                    <span className="text-3xl">📋</span>
                  </div>
                  <p className="text-3xl font-bold text-purple-400">{projects.length}</p>
                  <p className="text-sm text-gray-500 mt-2">Total de projetos</p>
                </Card>
                <Card hover>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white">Notas</h3>
                    <span className="text-3xl">📝</span>
                  </div>
                  <p className="text-3xl font-bold text-green-400">{notes.length}</p>
                  <p className="text-sm text-gray-500 mt-2">Total de notas</p>
                </Card>
              </div>
            </section>
            <section>
              <h3 className="text-xl font-bold text-white mb-4">Workspace Atual</h3>
              <Card>
                {defaultWorkspace ? (
                  <div>
                    <h4 className="text-lg font-semibold text-white mb-2">{defaultWorkspace.name}</h4>
                    {defaultWorkspace.description && <p className="text-gray-400 text-sm">{defaultWorkspace.description}</p>}
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" variant="primary">Ver Projetos</Button>
                      <Button size="sm" variant="secondary">Configurações</Button>
                    </div>
                  </div>
                ) : <p className="text-gray-500">Nenhum workspace disponível</p>}
              </Card>
            </section>
          </div>
        )}

        {activeTab === 'workspaces' && (
          <section>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white">Workspaces</h2>
                <p className="text-gray-400 text-sm mt-1">Organize seus projetos em espaços de trabalho</p>
              </div>
              <Button onClick={() => { setCreateModal('workspace'); setFormData({ name: '', description: '', title: '', content: '', tags: '' }); }}>+ Novo Workspace</Button>
            </div>
            {workspaces.length === 0 ? (
              <Card className="text-center py-20">
                <div className="text-6xl mb-6">📁</div>
                <h3 className="text-xl font-semibold text-white mb-3">Nenhum workspace</h3>
                <p className="text-gray-400 mb-6 max-w-md mx-auto">Crie seu primeiro workspace para organizar seus projetos e notas.</p>
                <Button onClick={() => setCreateModal('workspace')}>Criar workspace</Button>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {workspaces.map((ws) => (
                  <Card key={ws.id} hover className="group">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-900/50 flex items-center justify-center border border-blue-800"><span className="text-xl">📁</span></div>
                        <h3 className="text-lg font-semibold text-white group-hover:text-blue-400 transition">{ws.name}</h3>
                      </div>
                      {ws.is_default && <span className="px-2 py-1 bg-blue-900/50 text-blue-300 text-xs rounded border border-blue-800">Padrão</span>}
                    </div>
                    {ws.description && <p className="text-gray-400 text-sm mb-4">{ws.description}</p>}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">Criado em {new Date(ws.created_at).toLocaleDateString('pt-BR')}</span>
                      <Button size="sm" variant="secondary">Abrir</Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'projects' && (
          <section>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white">Projetos</h2>
                <p className="text-gray-400 text-sm mt-1">Gerencie seus projetos e tarefas</p>
              </div>
              <Button onClick={() => { setCreateModal('project'); setFormData({ name: '', description: '', title: '', content: '', tags: '' }); }}>+ Novo Projeto</Button>
            </div>
            {projects.length === 0 ? (
              <Card className="text-center py-20">
                <div className="text-6xl mb-6">📋</div>
                <h3 className="text-xl font-semibold text-white mb-3">Nenhum projeto criado</h3>
                <p className="text-gray-400 mb-6 max-w-md mx-auto">Crie seu primeiro projeto para organizar suas notas e aumentar sua produtividade.</p>
                <Button onClick={() => setCreateModal('project')}>Criar primeiro projeto</Button>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map((project) => (
                  <Card key={project.id} hover>
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-purple-900/50 flex items-center justify-center border border-purple-800"><span className="text-xl">📁</span></div>
                        <h3 className="text-lg font-semibold text-white group-hover:text-purple-400 transition">{project.name}</h3>
                      </div>
                    </div>
                    {project.description && <p className="text-gray-400 text-sm mb-4 line-clamp-2">{project.description}</p>}
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>Criado em {new Date(project.created_at).toLocaleDateString('pt-BR')}</span>
                      <Button size="sm" variant="secondary">Abrir →</Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'notes' && (
          <section>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white">Notas</h2>
                <p className="text-gray-400 text-sm mt-1">Capture e organize suas ideias</p>
              </div>
              <Button onClick={() => { setCreateModal('note'); setFormData({ name: '', description: '', title: '', content: '', tags: '' }); }}>+ Nova Nota</Button>
            </div>
            {notes.length === 0 ? (
              <Card className="text-center py-20">
                <div className="text-6xl mb-6">📝</div>
                <h3 className="text-xl font-semibold text-white mb-3">Nenhuma nota criada</h3>
                <p className="text-gray-400 mb-6 max-w-md mx-auto">Crie sua primeira nota para começar a organizar suas ideias e projetos.</p>
                <Button onClick={() => setCreateModal('note')}>Criar primeira nota</Button>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {notes.map((note) => (
                  <Card key={note.id} hover>
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="text-lg font-semibold text-white group-hover:text-green-400 transition">{note.title}</h3>
                      {note.is_pinned && <span className="text-yellow-400 text-lg" title="Fixada">📌</span>}
                    </div>
                    {note.content && <p className="text-gray-400 text-sm mb-4 line-clamp-3">{note.content}</p>}
                    {note.tags && note.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {note.tags.map((tag, idx) => (
                          <span key={idx} className="px-2 py-1 bg-purple-900/30 text-purple-300 text-xs rounded border border-purple-800">{tag}</span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>Atualizada em {new Date(note.updated_at).toLocaleDateString('pt-BR')}</span>
                      <Button size="sm" variant="secondary">Abrir →</Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Modal de Criação */}
      {createModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white">
                {createModal === 'workspace' && 'Novo Workspace'}
                {createModal === 'project' && 'Novo Projeto'}
                {createModal === 'note' && 'Nova Nota'}
              </h3>
              <button onClick={() => setCreateModal(null)} className="text-gray-400 hover:text-white text-2xl">×</button>
            </div>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {createModal === 'workspace' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Nome *</label>
                    <input type="text" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Nome do workspace" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Descrição</label>
                    <textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px]" />
                  </div>
                </>
              )}
              {createModal === 'project' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Nome *</label>
                    <input type="text" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Nome do projeto" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Descrição</label>
                    <textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px]" />
                  </div>
                </>
              )}
              {createModal === 'note' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Título *</label>
                    <input type="text" required value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Título da nota" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Conteúdo</label>
                    <textarea value={formData.content} onChange={e => setFormData({ ...formData, content: e.target.value })} className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[120px]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Tags (separadas por vírgula)</label>
                    <input type="text" value={formData.tags} onChange={e => setFormData({ ...formData, tags: e.target.value })} className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="ideias, trabalho, importante" />
                  </div>
                </>
              )}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
                <Button type="button" variant="secondary" onClick={() => setCreateModal(null)}>Cancelar</Button>
                <Button type="submit">Criar</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}