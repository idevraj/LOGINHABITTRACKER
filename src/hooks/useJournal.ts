import { useState, useEffect, useCallback } from 'react';
import { JournalEntry, JournalHeadingKey } from '@/types/journal';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format, parseISO, eachDayOfInterval, isWithinInterval } from 'date-fns';
import { toast } from 'sonner';

export function useJournal() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  // Fetch entries from Supabase
  useEffect(() => {
    if (!user) {
      setEntries([]);
      setIsLoading(false);
      return;
    }

    const fetchEntries = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('journal_entries')
          .select('*')
          .eq('user_id', user.id)
          .order('date', { ascending: false });

        if (error) throw error;

        // Transform database entries to UI format
        const transformedEntries: JournalEntry[] = (data || []).map((e: any) => ({
          id: e.id,
          date: e.date,
          howWasYourDay: e.grateful || '',
          productiveThing: e.piority || '',
          learnedToday: e.learned || '',
          missedToday: e.highlight || '',
          tomorrowPlan: e.goal || '',
          screenTime: e.screen_time || '',
          dayRating: e.day_rating || 0,
          socialMediaTime: e.social_media_time || '',
          firstPickupTime: '',
          createdAt: e.created_at,
          updatedAt: e.updated_at,
        }));

        setEntries(transformedEntries);
        window.dispatchEvent(new CustomEvent('journal-updated'));
      } catch (error) {
        console.error('Error fetching journal entries:', error);
        toast.error('Failed to load journal entries');
      } finally {
        setIsLoading(false);
      }
    };

    fetchEntries();
  }, [user]);

  const getEntryByDate = useCallback((date: Date): JournalEntry | undefined => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return entries.find(e => e.date === dateStr);
  }, [entries]);

  const createOrUpdateEntry = useCallback(async (
    date: Date, 
    updates: Partial<Omit<JournalEntry, 'id' | 'date' | 'createdAt' | 'updatedAt'>>
  ) => {
    if (!user) return;

    const dateStr = format(date, 'yyyy-MM-dd');
    const existing = entries.find(e => e.date === dateStr);
    
    if (existing) {
      // Update existing entry
      const updatedEntry = { ...existing, ...updates, updatedAt: new Date().toISOString() };
      setEntries(prev => prev.map(e => e.date === dateStr ? updatedEntry : e));

      try {
        const dbUpdates: any = {};
        if (updates.howWasYourDay !== undefined) dbUpdates.grateful = updates.howWasYourDay;
        if (updates.productiveThing !== undefined) dbUpdates.piority = updates.productiveThing;
        if (updates.learnedToday !== undefined) dbUpdates.learned = updates.learnedToday;
        if (updates.missedToday !== undefined) dbUpdates.highlight = updates.missedToday;
        if (updates.tomorrowPlan !== undefined) dbUpdates.goal = updates.tomorrowPlan;
        if (updates.screenTime !== undefined) dbUpdates.screen_time = updates.screenTime;
        if (updates.dayRating !== undefined) dbUpdates.day_rating = updates.dayRating;
        if (updates.socialMediaTime !== undefined) dbUpdates.social_media_time = updates.socialMediaTime;

        const { error } = await supabase
          .from('journal_entries')
          .update(dbUpdates)
          .eq('id', existing.id)
          .eq('user_id', user.id);

        if (error) throw error;
        window.dispatchEvent(new CustomEvent('journal-updated'));
      } catch (error) {
        console.error('Error updating journal entry:', error);
      }
    } else {
      // Create new entry
      const newEntry: JournalEntry = {
        id: crypto.randomUUID(),
        date: dateStr,
        howWasYourDay: '',
        productiveThing: '',
        learnedToday: '',
        missedToday: '',
        tomorrowPlan: '',
        screenTime: '',
        dayRating: 0,
        socialMediaTime: '',
        firstPickupTime: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...updates,
      };

      setEntries(prev => [newEntry, ...prev]);

      try {
        const { error } = await supabase
          .from('journal_entries')
          .insert({
            id: newEntry.id,
            user_id: user.id,
            date: dateStr,
            grateful: updates.howWasYourDay || '',
            piority: updates.productiveThing || '',
            learned: updates.learnedToday || '',
            highlight: updates.missedToday || '',
            goal: updates.tomorrowPlan || '',
            screen_time: updates.screenTime || '',
            day_rating: updates.dayRating || 0,
            social_media_time: updates.socialMediaTime || '',
          });

        if (error) throw error;
        window.dispatchEvent(new CustomEvent('journal-updated'));
      } catch (error) {
        console.error('Error creating journal entry:', error);
        setEntries(prev => prev.filter(e => e.id !== newEntry.id));
      }
    }
  }, [user, entries]);

  const updateField = useCallback((
    date: Date, 
    field: JournalHeadingKey | 'screenTime' | 'dayRating' | 'socialMediaTime' | 'firstPickupTime', 
    value: string | number
  ) => {
    createOrUpdateEntry(date, { [field]: value });
  }, [createOrUpdateEntry]);

  const getWordCount = useCallback((text: string): number => {
    if (!text || text.trim() === '') return 0;
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }, []);

  const getEntriesInRange = useCallback((startDate: Date, endDate: Date): JournalEntry[] => {
    return entries.filter(entry => {
      const entryDate = parseISO(entry.date);
      return isWithinInterval(entryDate, { start: startDate, end: endDate });
    });
  }, [entries]);

  const getAnalytics = useCallback((startDate: Date, endDate: Date) => {
    const rangeEntries = getEntriesInRange(startDate, endDate);
    const allDays = eachDayOfInterval({ start: startDate, end: endDate });
    
    const headingWordCounts = {
      howWasYourDay: 0,
      productiveThing: 0,
      learnedToday: 0,
      missedToday: 0,
      tomorrowPlan: 0,
    };

    let totalRating = 0;
    let ratedDays = 0;
    const screenTimeData: Record<string, number> = {};
    const dailyWordCounts: { date: string; words: number }[] = [];
    const ratingDistribution = [0, 0, 0, 0, 0, 0];

    rangeEntries.forEach(entry => {
      headingWordCounts.howWasYourDay += getWordCount(entry.howWasYourDay);
      headingWordCounts.productiveThing += getWordCount(entry.productiveThing);
      headingWordCounts.learnedToday += getWordCount(entry.learnedToday);
      headingWordCounts.missedToday += getWordCount(entry.missedToday);
      headingWordCounts.tomorrowPlan += getWordCount(entry.tomorrowPlan);

      const dayWords = getWordCount(entry.howWasYourDay) + 
                       getWordCount(entry.productiveThing) + 
                       getWordCount(entry.learnedToday) + 
                       getWordCount(entry.missedToday) + 
                       getWordCount(entry.tomorrowPlan);
      dailyWordCounts.push({ date: entry.date, words: dayWords });

      if (entry.dayRating > 0) {
        totalRating += entry.dayRating;
        ratedDays++;
        ratingDistribution[entry.dayRating]++;
      }

      if (entry.screenTime) {
        screenTimeData[entry.screenTime] = (screenTimeData[entry.screenTime] || 0) + 1;
      }
    });

    const totalWords = Object.values(headingWordCounts).reduce((a, b) => a + b, 0);
    const avgRating = ratedDays > 0 ? totalRating / ratedDays : 0;
    const completionRate = allDays.length > 0 ? (rangeEntries.length / allDays.length) * 100 : 0;

    const headingRanks = Object.entries(headingWordCounts)
      .map(([key, count]) => ({ key, count, percentage: totalWords > 0 ? (count / totalWords) * 100 : 0 }))
      .sort((a, b) => b.count - a.count);

    return {
      totalEntries: rangeEntries.length,
      totalWords,
      avgWordsPerEntry: rangeEntries.length > 0 ? Math.round(totalWords / rangeEntries.length) : 0,
      avgRating: Math.round(avgRating * 10) / 10,
      completionRate: Math.round(completionRate),
      headingWordCounts,
      headingRanks,
      screenTimeData,
      dailyWordCounts,
      ratingDistribution,
    };
  }, [getEntriesInRange, getWordCount]);

  const importEntries = useCallback(async (importedEntries: JournalEntry[]) => {
    if (!user) return;

    const existingDates = new Set(entries.map(e => e.date));
    const newEntries = importedEntries.filter(e => !existingDates.has(e.date));
    
    if (newEntries.length === 0) return;

    setEntries(prev => [...newEntries, ...prev]);

    try {
      const inserts = newEntries.map(e => ({
        id: e.id,
        user_id: user.id,
        date: e.date,
        grateful: e.howWasYourDay || '',
        piority: e.productiveThing || '',
        learned: e.learnedToday || '',
        highlight: e.missedToday || '',
        goal: e.tomorrowPlan || '',
        screen_time: e.screenTime || '',
        day_rating: e.dayRating || 0,
        social_media_time: e.socialMediaTime || '',
      }));

      const { error } = await supabase.from('journal_entries').insert(inserts);
      if (error) throw error;
      window.dispatchEvent(new CustomEvent('journal-updated'));
    } catch (error) {
      console.error('Error importing journal entries:', error);
      toast.error('Failed to import journal entries');
    }
  }, [user, entries]);

  return {
    entries,
    isLoading,
    getEntryByDate,
    createOrUpdateEntry,
    updateField,
    getWordCount,
    getEntriesInRange,
    getAnalytics,
    importEntries,
  };
}
