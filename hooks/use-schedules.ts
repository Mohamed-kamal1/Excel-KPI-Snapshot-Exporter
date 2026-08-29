'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { ReportSchedule, ScheduleRun } from '@/lib/types';
import { toast } from 'sonner';

export function useSchedules() {
  const [schedules, setSchedules] = useState<ReportSchedule[]>([]);
  const [runs, setRuns] = useState<ScheduleRun[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSchedules = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('report_schedules')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      toast.error('Failed to load schedules');
      setSchedules([]);
    } else {
      setSchedules((data || []) as ReportSchedule[]);
    }
    setLoading(false);
  }, []);

  const loadRuns = useCallback(async () => {
    const { data, error } = await supabase
      .from('schedule_runs')
      .select('*')
      .order('run_at', { ascending: false })
      .limit(50);
    if (error) {
      setRuns([]);
    } else {
      setRuns((data || []) as ScheduleRun[]);
    }
  }, []);

  useEffect(() => {
    loadSchedules();
    loadRuns();
  }, [loadSchedules, loadRuns]);

  const createSchedule = useCallback(
    async (schedule: Omit<ReportSchedule, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('report_schedules')
        .insert(schedule)
        .select()
        .single();
      if (error) {
        toast.error('Failed to create schedule');
        return null;
      }
      toast.success(`Schedule "${schedule.name}" created`);
      await loadSchedules();
      return data as ReportSchedule;
    },
    [loadSchedules]
  );

  const updateSchedule = useCallback(
    async (id: string, updates: Partial<ReportSchedule>) => {
      const { data, error } = await supabase
        .from('report_schedules')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) {
        toast.error('Failed to update schedule');
        return null;
      }
      await loadSchedules();
      return data as ReportSchedule;
    },
    [loadSchedules]
  );

  const deleteSchedule = useCallback(
    async (id: string) => {
      const { error } = await supabase.from('report_schedules').delete().eq('id', id);
      if (error) {
        toast.error('Failed to delete schedule');
        return false;
      }
      toast.success('Schedule deleted');
      await loadSchedules();
      await loadRuns();
      return true;
    },
    [loadSchedules, loadRuns]
  );

  const toggleSchedule = useCallback(
    async (id: string, isActive: boolean) => {
      return updateSchedule(id, { is_active: isActive });
    },
    [updateSchedule]
  );

  const logRun = useCallback(
    async (scheduleId: string, status: ScheduleRun['status'], message?: string) => {
      const { error } = await supabase.from('schedule_runs').insert({
        schedule_id: scheduleId,
        status,
        run_at: new Date().toISOString(),
        message: message || null,
      });
      if (error) return;
      await loadRuns();
    },
    [loadRuns]
  );

  return {
    schedules,
    runs,
    loading,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    toggleSchedule,
    logRun,
    loadSchedules,
    loadRuns,
  };
}
