'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { CalendarEvent, Tab } from '@/lib/types';
import { CalendarView } from '@/components/features/CalendarView';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spinner, LoadingScreen } from '@/components/ui/Spinner';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function CalendarPage() {
  const [user, setUser] = useState<any>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start_date: '',
    end_date: '',
    all_day: false,
    reminder: '',
    recurring_rule: '',
  });
  const router = useRouter();

  const loadEvents = useCallback(async (userId: string) => {
    const { data } = await supabase
      .from('calendar_events')
      .select('*')
      .eq('user_id', userId)
      .order('start_date', { ascending: true });
    if (data) setEvents(data);
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          router.push('/login');
          return;
        }
        setUser(session.user);
        await loadEvents(session.user.id);
      } catch (error: any) {
        console.error('Calendar auth error:', error);
        alert('Erro de autenticação: ' + error.message);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session) {
          setUser(session.user);
          try {
            await loadEvents(session.user.id);
          } catch (error) {
            console.error('Calendar data load error:', error);
          }
        } else {
          router.push('/login');
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [router, loadEvents]);

  const handleDayClick = (date: Date) => {
    setEditingEvent(null);
    setFormData({
      title: '',
      description: '',
      start_date: format(date, "yyyy-MM-dd'T'HH:mm"),
      end_date: '',
      all_day: false,
      reminder: '',
      recurring_rule: '',
    });
    setShowModal(true);
  };

  const handleEventClick = (event: CalendarEvent) => {
    setEditingEvent(event);
    setFormData({
      title: event.title,
      description: event.description || '',
      start_date: event.start_date,
      end_date: event.end_date || '',
      all_day: event.all_day || false,
      reminder: event.reminder || '',
      recurring_rule: event.recurring_rule || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const eventData = {
      user_id: user.id,
      ...formData,
      updated_at: new Date().toISOString(),
    };

    if (editingEvent) {
      const { error } = await supabase
        .from('calendar_events')
        .update(eventData)
        .eq('id', editingEvent.id);
      if (error) {
        alert('Erro ao atualizar evento: ' + error.message);
        return;
      }
    } else {
      const { error } = await supabase
        .from('calendar_events')
        .insert([{ ...eventData, created_at: new Date().toISOString() }]);
      if (error) {
        alert('Erro ao criar evento: ' + error.message);
        return;
      }
    }

    await loadEvents(user.id);
    setShowModal(false);
    setEditingEvent(null);
    setFormData({
      title: '',
      description: '',
      start_date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
      end_date: '',
      all_day: false,
      reminder: '',
      recurring_rule: '',
    });
  };

  const handleDelete = async () => {
    if (!editingEvent) return;
    if (!confirm('Tem certeza que deseja excluir este evento?')) return;

    const { error } = await supabase
      .from('calendar_events')
      .delete()
      .eq('id', editingEvent.id);

    if (error) {
      alert('Erro ao excluir evento: ' + error.message);
      return;
    }

    await loadEvents(user.id);
    setShowModal(false);
    setEditingEvent(null);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (loading) {
    return <LoadingScreen />;
  }

  const tabs: Tab[] = [
    { id: 'dashboard', label: 'Dashboard', icon: '🏠', href: '/dashboard' },
    { id: 'calendar', label: 'Calendário', icon: '📅', href: '/calendar' },
    { id: 'workspaces', label: 'Workspaces', icon: '📁', href: '/dashboard?tab=workspaces' },
    { id: 'projects', label: 'Projetos', icon: '📋', href: '/dashboard?tab=projects' },
    { id: 'notes', label: 'Notas', icon: '📝', href: '/dashboard?tab=notes' },
  ];

  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Header */}
      <header className="glass-dark border-b border-gray-800 sticky top-0 z-50">
        <div className="container-main flex justify-between items-center">
          <div className="flex items-center gap-6">
            <h1 className="logo-lx text-2xl text-white">LX Notes</h1>
            <nav className="hidden md:flex items-center gap-2">
              {tabs.map((tab) => (
                <a
                  key={tab.id}
                  href={tab.href}
                  className={`px-3 py-2 text-sm rounded-lg transition ${
                    tab.href === '/calendar'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  {tab.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-400 hidden sm:block">{user?.email}</span>
            <Button variant="secondary" size="sm" onClick={handleSignOut}>
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Navegação Mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 glass-dark border-t border-gray-800 z-50">
        <div className="flex justify-around py-2">
          {tabs.slice(0, 5).map((tab) => (
            <a
              key={tab.id}
              href={tab.href}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded transition ${
                tab.href === '/calendar'
                  ? 'text-blue-400'
                  : 'text-gray-500'
              }`}
            >
              <span className="text-lg">{tab.icon}</span>
              <span className="text-xs">{tab.label}</span>
            </a>
          ))}
        </div>
      </nav>

      {/* Conteúdo Principal */}
      <main className="container-main flex-1 animate-fade-in pb-24 md:pb-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Calendário</h2>
            <p className="text-gray-400 text-sm mt-1">Gerencie suas tarefas e compromissos</p>
          </div>
          <Button onClick={() => handleDayClick(new Date())}>
            + Novo Evento
          </Button>
        </div>

        <Card className="h-[calc(100vh-280px)]">
          <CalendarView
            events={events}
            onDayClick={handleDayClick}
            onEventClick={handleEventClick}
          />
        </Card>
      </main>

      {/* Modal Criar/Editar Evento */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white">
                {editingEvent ? 'Editar Evento' : 'Novo Evento'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-white text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Título *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Digite o título do evento"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px]"
                  placeholder="Descreva o evento (opcional)"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Data e Hora Início *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Data e Hora Fim
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="all_day"
                  checked={formData.all_day}
                  onChange={(e) => setFormData({ ...formData, all_day: e.target.checked })}
                  className="w-4 h-4 rounded border-gray-700 bg-gray-900 text-blue-600 focus:ring-2 focus:ring-blue-500"
                />
                <label htmlFor="all_day" className="text-sm text-gray-400">
                  Evento de dia inteiro
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Lembrete (data/hora)
                </label>
                <input
                  type="datetime-local"
                  value={formData.reminder}
                  onChange={(e) => setFormData({ ...formData, reminder: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Recorrência
                </label>
                <select
                  value={formData.recurring_rule}
                  onChange={(e) => setFormData({ ...formData, recurring_rule: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Sem recorrência</option>
                  <option value="daily">Diariamente</option>
                  <option value="weekly">Semanalmente</option>
                  <option value="monthly">Mensalmente</option>
                  <option value="yearly">Anualmente</option>
                </select>
              </div>

              <div className="flex justify-between pt-4 border-t border-gray-800">
                {editingEvent && (
                  <Button type="button" variant="danger" onClick={handleDelete}>
                    Excluir
                  </Button>
                )}
                <div className="flex gap-3 ml-auto">
                  <Button type="button" variant="secondary" onClick={() => setShowModal(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">
                    {editingEvent ? 'Salvar' : 'Criar Evento'}
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}