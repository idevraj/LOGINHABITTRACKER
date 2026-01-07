import { useState, useEffect, useMemo, useCallback } from 'react';
import { Habit, HABIT_COLORS } from '@/types/habit';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export function useHabits(selectedMonth: Date) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  const monthKey = useMemo(() => 
    `${selectedMonth.getFullYear()}-${String(selectedMonth.getMonth() + 1).padStart(2, '0')}`,
    [selectedMonth]
  );

  // Fetch habits from Supabase
  useEffect(() => {
    if (!user) {
      setHabits([]);
      setIsLoading(false);
      return;
    }

    const fetchHabits = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('habits')
          .select('*')
          .eq('user_id', user.id)
          .order('order_index', { ascending: true });

        if (error) throw error;

        // Transform database habits to UI format
        const transformedHabits: Habit[] = (data || []).map((h: any, index: number) => {
          const completedDays = h.completed_days?.[monthKey] || [];
          return {
            id: h.id,
            name: h.name,
            color: h.color || HABIT_COLORS[index % HABIT_COLORS.length].value,
            completedDays,
            createdAt: h.created_at,
          };
        });

        setHabits(transformedHabits);
      } catch (error) {
        console.error('Error fetching habits:', error);
        toast.error('Failed to load habits');
      } finally {
        setIsLoading(false);
      }
    };

    fetchHabits();
  }, [user, monthKey]);

  const addHabit = useCallback(async (name: string, color: string) => {
    if (!user) return;

    const newHabit: Habit = {
      id: crypto.randomUUID(),
      name,
      color,
      completedDays: [],
      createdAt: new Date().toISOString(),
    };

    // Optimistic update
    setHabits(prev => [...prev, newHabit]);

    try {
      const { error } = await supabase
        .from('habits')
        .insert({
          id: newHabit.id,
          user_id: user.id,
          name,
          color,
          order_index: habits.length,
          completed_days: {},
        });

      if (error) throw error;
    } catch (error) {
      console.error('Error adding habit:', error);
      toast.error('Failed to add habit');
      // Revert optimistic update
      setHabits(prev => prev.filter(h => h.id !== newHabit.id));
    }
  }, [user, habits.length]);

  const deleteHabit = useCallback(async (id: string) => {
    if (!user) return;

    const prevHabits = habits;
    setHabits(prev => prev.filter(h => h.id !== id));

    try {
      const { error } = await supabase
        .from('habits')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting habit:', error);
      toast.error('Failed to delete habit');
      setHabits(prevHabits);
    }
  }, [user, habits]);

  const updateHabit = useCallback(async (id: string, name: string, color?: string) => {
    if (!user) return;

    const prevHabits = habits;
    setHabits(prev => prev.map(h => {
      if (h.id !== id) return h;
      return { ...h, name, color: color ?? h.color };
    }));

    try {
      const updates: any = { name };
      if (color) updates.color = color;

      const { error } = await supabase
        .from('habits')
        .update(updates)
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
    } catch (error) {
      console.error('Error updating habit:', error);
      toast.error('Failed to update habit');
      setHabits(prevHabits);
    }
  }, [user, habits]);

  const reorderHabits = useCallback(async (newHabits: Habit[]) => {
    if (!user) return;

    setHabits(newHabits);

    try {
      const updates = newHabits.map((h, index) => 
        supabase
          .from('habits')
          .update({ order_index: index })
          .eq('id', h.id)
          .eq('user_id', user.id)
      );

      await Promise.all(updates);
    } catch (error) {
      console.error('Error reordering habits:', error);
    }
  }, [user]);

  const toggleDay = useCallback(async (habitId: string, day: number) => {
    if (!user) return;

    const now = new Date();
    const isCurrentMonth = 
      selectedMonth.getFullYear() === now.getFullYear() && 
      selectedMonth.getMonth() === now.getMonth();
    
    if (!isCurrentMonth) return;
    
    const today = now.getDate();
    if (day < today - 2 || day > today) return;

    const habit = habits.find(h => h.id === habitId);
    if (!habit) return;

    const isCompleted = habit.completedDays.includes(day);
    const newCompletedDays = isCompleted
      ? habit.completedDays.filter(d => d !== day)
      : [...habit.completedDays, day];

    // Optimistic update
    setHabits(prev => prev.map(h => {
      if (h.id !== habitId) return h;
      return { ...h, completedDays: newCompletedDays };
    }));

    try {
      // First get current completed_days from DB
      const { data: currentHabit, error: fetchError } = await supabase
        .from('habits')
        .select('completed_days')
        .eq('id', habitId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (fetchError) throw fetchError;

      const completedDays = currentHabit?.completed_days || {};
      completedDays[monthKey] = newCompletedDays;

      const { error: updateError } = await supabase
        .from('habits')
        .update({ completed_days: completedDays })
        .eq('id', habitId)
        .eq('user_id', user.id);

      if (updateError) throw updateError;
    } catch (error) {
      console.error('Error toggling day:', error);
      // Revert optimistic update
      setHabits(prev => prev.map(h => {
        if (h.id !== habitId) return h;
        return { ...h, completedDays: habit.completedDays };
      }));
    }
  }, [user, habits, selectedMonth, monthKey]);

  const getDaysInMonth = useCallback(() => {
    return new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0).getDate();
  }, [selectedMonth]);

  const getCompletionStats = useCallback(() => {
    const daysInMonth = getDaysInMonth();
    let totalPossible = habits.length * daysInMonth;
    let totalCompleted = habits.reduce((sum, h) => sum + h.completedDays.length, 0);

    return {
      completed: totalCompleted,
      total: totalPossible,
      percentage: totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0,
    };
  }, [habits, getDaysInMonth]);

  const getHeatmapData = useCallback(() => {
    const daysInMonth = getDaysInMonth();
    const heatmap: number[] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const completedCount = habits.filter(h => h.completedDays.includes(day)).length;
      heatmap.push(completedCount);
    }

    return heatmap;
  }, [habits, getDaysInMonth]);

  const importHabits = useCallback(async (importedHabits: Habit[]) => {
    if (!user) return;

    const existingNames = new Set(habits.map(h => h.name.toLowerCase()));
    const newHabits = importedHabits.filter(h => !existingNames.has(h.name.toLowerCase()));
    
    if (newHabits.length === 0) return;

    setHabits(prev => [...prev, ...newHabits]);

    try {
      const inserts = newHabits.map((h, index) => ({
        id: h.id,
        user_id: user.id,
        name: h.name,
        color: h.color,
        order_index: habits.length + index,
        completed_days: { [monthKey]: h.completedDays },
      }));

      const { error } = await supabase.from('habits').insert(inserts);
      if (error) throw error;
    } catch (error) {
      console.error('Error importing habits:', error);
      toast.error('Failed to import habits');
    }
  }, [user, habits, monthKey]);

  return {
    habits,
    isLoading,
    addHabit,
    deleteHabit,
    updateHabit,
    reorderHabits,
    toggleDay,
    getDaysInMonth,
    getCompletionStats,
    getHeatmapData,
    importHabits,
  };
}
