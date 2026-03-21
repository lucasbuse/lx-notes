'use client';

import { useState, useEffect, useCallback } from 'react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, subMonths, isSameMonth, isSameDay, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarEvent } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';

interface CalendarProps {
  events: CalendarEvent[];
  onDayClick: (date: Date) => void;
  onEventClick: (event: CalendarEvent) => void;
}

export function CalendarView({ events, onDayClick, onEventClick }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const startDate = startOfWeek(monthStart, { locale: ptBR });
  const endDate = endOfWeek(monthEnd, { locale: ptBR });

  const rows = [];
  let days = [];
  let day = startDate;

  while (day <= endDate) {
    for (let i = 0; i < 7; i++) {
      const dayEvents = events.filter(ev => {
        const evDate = parseISO(ev.start_date);
        return isSameDay(evDate, day);
      });

      days.push(
        <div
          key={day.toISOString()}
          className={`calendar-day min-h-[100px] p-2 border-b border-r border-gray-800 cursor-pointer hover:bg-gray-900 transition ${
            !isSameMonth(day, monthStart) ? 'bg-gray-900/30' : ''
          }`}
          onClick={() => onDayClick(day)}
        >
          <div className="flex items-center justify-between">
            <span className={`text-sm font-medium ${isSameDay(day, new Date()) ? 'bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center' : 'text-gray-400'}`}>
              {format(day, 'd')}
            </span>
          </div>
          <div className="mt-1 space-y-1 overflow-hidden">
            {dayEvents.slice(0, 3).map(ev => (
              <div
                key={ev.id}
                className={`text-xs px-2 py-1 rounded truncate ${
                  ev.all_day ? 'bg-green-900/50 text-green-300' : 'bg-blue-900/50 text-blue-300'
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  onEventClick(ev);
                }}
              >
                {ev.title}
              </div>
            ))}
            {dayEvents.length > 3 && (
              <div className="text-xs text-gray-500 pl-2">
                +{dayEvents.length - 3} mais
              </div>
            )}
          </div>
        </div>
      );
      day = addDays(day, 1);
    }
    rows.push(
      <div key={day.toISOString()} className="grid grid-cols-7">
        {days}
      </div>
    );
    days = [];
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
        >
          ← Anterior
        </Button>
        <h2 className="text-xl font-bold text-white">
          {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
        </h2>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
        >
          Próximo →
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        <div className="grid grid-cols-7 text-center mb-2">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => (
            <div key={day} className="text-sm font-medium text-gray-400 py-2">
              {day}
            </div>
          ))}
        </div>
        <div className="border border-gray-800 rounded-lg overflow-hidden bg-gray-900/50">
          {rows}
        </div>
      </div>
    </div>
  );
}