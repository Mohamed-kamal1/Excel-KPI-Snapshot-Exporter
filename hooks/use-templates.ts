'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { SavedTemplate, DashboardConfig } from '@/lib/types';
import { toast } from 'sonner';

export function useTemplates() {
  const [templates, setTemplates] = useState<SavedTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('dashboard_templates')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      toast.error('Failed to load templates');
      setTemplates([]);
    } else {
      setTemplates((data || []) as SavedTemplate[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const saveTemplate = useCallback(
    async (name: string, config: DashboardConfig, description?: string) => {
      const { data, error } = await supabase
        .from('dashboard_templates')
        .insert({ name, description, config })
        .select()
        .single();
      if (error) {
        toast.error('Failed to save template');
        return null;
      }
      toast.success(`Template "${name}" saved`);
      await loadTemplates();
      return data as SavedTemplate;
    },
    [loadTemplates]
  );

  const updateTemplate = useCallback(
    async (id: string, updates: Partial<Pick<SavedTemplate, 'name' | 'description' | 'config' | 'is_favorite'>>) => {
      const { data, error } = await supabase
        .from('dashboard_templates')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) {
        toast.error('Failed to update template');
        return null;
      }
      await loadTemplates();
      return data as SavedTemplate;
    },
    [loadTemplates]
  );

  const deleteTemplate = useCallback(
    async (id: string) => {
      const { error } = await supabase.from('dashboard_templates').delete().eq('id', id);
      if (error) {
        toast.error('Failed to delete template');
        return false;
      }
      toast.success('Template deleted');
      await loadTemplates();
      return true;
    },
    [loadTemplates]
  );

  return { templates, loading, saveTemplate, updateTemplate, deleteTemplate, loadTemplates };
}
