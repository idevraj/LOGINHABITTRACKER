import { useState, useEffect, useCallback } from 'react';
import { Goal, GoalStatus, GoalDays, GoalValue } from '@/types/goal';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export function useGoals() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  // Fetch goals from Supabase
  useEffect(() => {
    if (!user) {
      setGoals([]);
      setIsLoading(false);
      return;
    }

    const fetchGoals = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('goals')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true });

        if (error) throw error;

        // Transform database goals to UI format
        const transformedGoals: Goal[] = (data || []).map((g: any) => ({
          id: g.id,
          name: g.title,
          status: g.status as GoalStatus,
          days: g.progress as GoalDays,
          value: g.priority as GoalValue,
          createdAt: g.created_at,
          completedAt: g.end_date,
        }));

        setGoals(transformedGoals);
      } catch (error) {
        console.error('Error fetching goals:', error);
        toast.error('Failed to load goals');
      } finally {
        setIsLoading(false);
      }
    };

    fetchGoals();
  }, [user]);

  const addGoal = useCallback(async (name: string, status: GoalStatus, days: GoalDays, value: GoalValue) => {
    if (!user) return;

    const newGoal: Goal = {
      id: crypto.randomUUID(),
      name,
      status,
      days,
      value,
      createdAt: new Date().toISOString(),
    };

    setGoals(prev => [...prev, newGoal]);

    try {
      const { error } = await supabase
        .from('goals')
        .insert({
          id: newGoal.id,
          user_id: user.id,
          title: name,
          status,
          progress: days,
          priority: value,
        });

      if (error) throw error;
    } catch (error) {
      console.error('Error adding goal:', error);
      toast.error('Failed to add goal');
      setGoals(prev => prev.filter(g => g.id !== newGoal.id));
    }
  }, [user]);

  const deleteGoal = useCallback(async (id: string) => {
    if (!user) return;

    const prevGoals = goals;
    setGoals(prev => prev.filter(g => g.id !== id));

    try {
      const { error } = await supabase
        .from('goals')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting goal:', error);
      toast.error('Failed to delete goal');
      setGoals(prevGoals);
    }
  }, [user, goals]);

  const updateGoal = useCallback(async (id: string, updates: Partial<Omit<Goal, 'id' | 'createdAt'>>) => {
    if (!user) return;

    const prevGoals = goals;
    setGoals(prev => prev.map(g => {
      if (g.id !== id) return g;
      const updatedGoal = { ...g, ...updates };
      if (updates.status === 'done' && g.status !== 'done') {
        updatedGoal.completedAt = new Date().toISOString();
      } else if (updates.status !== 'done' && g.status === 'done') {
        updatedGoal.completedAt = undefined;
      }
      return updatedGoal;
    }));

    try {
      const dbUpdates: any = {};
      if (updates.name !== undefined) dbUpdates.title = updates.name;
      if (updates.status !== undefined) dbUpdates.status = updates.status;
      if (updates.days !== undefined) dbUpdates.progress = updates.days;
      if (updates.value !== undefined) dbUpdates.priority = updates.value;
      if (updates.status === 'done') dbUpdates.end_date = new Date().toISOString().split('T')[0];

      const { error } = await supabase
        .from('goals')
        .update(dbUpdates)
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
    } catch (error) {
      console.error('Error updating goal:', error);
      toast.error('Failed to update goal');
      setGoals(prevGoals);
    }
  }, [user, goals]);

  const reorderGoals = useCallback((newGoals: Goal[]) => {
    setGoals(newGoals);
  }, []);

  const getGoalStats = useCallback(() => {
    const total = goals.length;
    const done = goals.filter(g => g.status === 'done').length;
    const ongoing = goals.filter(g => g.status === 'on-going').length;
    const notYet = goals.filter(g => g.status === 'not-yet').length;
    
    return { total, done, ongoing, notYet };
  }, [goals]);

  const getGoalsByValue = useCallback(() => {
    return {
      vvimp: goals.filter(g => g.value === 'VVIMP'),
      vimp: goals.filter(g => g.value === 'VIMP'),
      imp: goals.filter(g => g.value === 'IMP'),
      nimp: goals.filter(g => g.value === 'NIMP'),
    };
  }, [goals]);

  const getSuggestions = useCallback((): string[] => {
    const suggestions: string[] = [];
    const now = new Date();

    const urgentGoals = goals.filter(g => 
      g.status === 'not-yet' && 
      (g.value === 'VVIMP' || g.value === 'VIMP')
    );
    if (urgentGoals.length > 0) {
      suggestions.push(`🔥 You have ${urgentGoals.length} high-priority goal(s) not started yet. Consider beginning with "${urgentGoals[0].name}".`);
    }

    const shortDeadlineGoals = goals.filter(g => 
      g.status === 'on-going' && g.days <= 7
    );
    if (shortDeadlineGoals.length > 0) {
      suggestions.push(`⏰ ${shortDeadlineGoals.length} goal(s) with short deadlines (≤7 days) are still in progress. Focus on completing them!`);
    }

    const longTermOngoing = goals.filter(g => 
      g.status === 'on-going' && g.days >= 180
    );
    if (longTermOngoing.length > 0) {
      suggestions.push(`📅 You have ${longTermOngoing.length} long-term goal(s) in progress. Break them into smaller milestones for better tracking.`);
    }

    const recentlyCompleted = goals.filter(g => {
      if (g.status !== 'done' || !g.completedAt) return false;
      const completedDate = new Date(g.completedAt);
      const daysDiff = Math.floor((now.getTime() - completedDate.getTime()) / (1000 * 60 * 60 * 24));
      return daysDiff <= 7;
    });
    if (recentlyCompleted.length > 0) {
      suggestions.push(`🎉 Great job! You completed ${recentlyCompleted.length} goal(s) in the last week. Keep the momentum going!`);
    }

    const byValue = getGoalsByValue();
    if (byValue.nimp.length > byValue.vvimp.length + byValue.vimp.length) {
      suggestions.push(`💡 Consider focusing more on important goals. You have more low-priority than high-priority goals.`);
    }

    if (suggestions.length === 0) {
      suggestions.push(`✨ You're doing great! Keep tracking your goals consistently.`);
    }

    return suggestions.slice(0, 4);
  }, [goals, getGoalsByValue]);

  const importGoals = useCallback(async (importedGoals: Goal[]) => {
    if (!user) return;

    const existingNames = new Set(goals.map(g => g.name.toLowerCase()));
    const newGoals = importedGoals.filter(g => !existingNames.has(g.name.toLowerCase()));
    
    if (newGoals.length === 0) return;

    setGoals(prev => [...prev, ...newGoals]);

    try {
      const inserts = newGoals.map(g => ({
        id: g.id,
        user_id: user.id,
        title: g.name,
        status: g.status,
        progress: g.days,
        priority: g.value,
      }));

      const { error } = await supabase.from('goals').insert(inserts);
      if (error) throw error;
    } catch (error) {
      console.error('Error importing goals:', error);
      toast.error('Failed to import goals');
    }
  }, [user, goals]);

  return {
    goals,
    isLoading,
    addGoal,
    deleteGoal,
    updateGoal,
    reorderGoals,
    getGoalStats,
    getGoalsByValue,
    getSuggestions,
    importGoals,
  };
}
