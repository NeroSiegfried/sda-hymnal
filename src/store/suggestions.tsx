import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { HymnSuggestion, SuggestionStatus, Hymn } from '../types';

const SUGGESTIONS_KEY = '@sda_hymnal_suggestions';

interface SuggestionsContextType {
  suggestions: HymnSuggestion[];
  isLoading: boolean;
  submitSuggestion: (
    hymn: Omit<Hymn, 'number'>,
    userId: string,
    userName: string,
  ) => Promise<string>;
  vote: (suggestionId: string, userId: string, direction: 'up' | 'down') => Promise<void>;
  removeVote: (suggestionId: string, userId: string) => Promise<void>;
  reviewSuggestion: (
    suggestionId: string,
    status: SuggestionStatus,
    reviewerId: string,
    note?: string,
  ) => Promise<void>;
  deleteSuggestion: (suggestionId: string) => Promise<void>;
  getUserVote: (suggestionId: string, userId: string) => 'up' | 'down' | null;
}

const SuggestionsContext = createContext<SuggestionsContextType>({
  suggestions: [],
  isLoading: true,
  submitSuggestion: async () => '',
  vote: async () => {},
  removeVote: async () => {},
  reviewSuggestion: async () => {},
  deleteSuggestion: async () => {},
  getUserVote: () => null,
});

export function SuggestionsProvider({ children }: { children: ReactNode }) {
  const [suggestions, setSuggestions] = useState<HymnSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(SUGGESTIONS_KEY);
        if (stored) setSuggestions(JSON.parse(stored));
      } catch (e) {
        console.warn('Failed to load suggestions:', e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const persist = useCallback(async (s: HymnSuggestion[]) => {
    await AsyncStorage.setItem(SUGGESTIONS_KEY, JSON.stringify(s));
  }, []);

  const submitSuggestion = useCallback(
    async (hymn: Omit<Hymn, 'number'>, userId: string, userName: string) => {
      const id = `suggestion_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const suggestion: HymnSuggestion = {
        id,
        hymn,
        submittedBy: userId,
        submittedByName: userName,
        submittedAt: Date.now(),
        status: 'pending',
        upvotes: [],
        downvotes: [],
        score: 0,
      };
      const updated = [suggestion, ...suggestions];
      setSuggestions(updated);
      await persist(updated);
      return id;
    },
    [suggestions, persist],
  );

  const vote = useCallback(
    async (suggestionId: string, userId: string, direction: 'up' | 'down') => {
      const updated = suggestions.map(s => {
        if (s.id !== suggestionId) return s;
        // Remove any existing vote first
        let upvotes = s.upvotes.filter(id => id !== userId);
        let downvotes = s.downvotes.filter(id => id !== userId);
        if (direction === 'up') upvotes.push(userId);
        else downvotes.push(userId);
        return {
          ...s,
          upvotes,
          downvotes,
          score: upvotes.length - downvotes.length,
        };
      });
      setSuggestions(updated);
      await persist(updated);
    },
    [suggestions, persist],
  );

  const removeVote = useCallback(
    async (suggestionId: string, userId: string) => {
      const updated = suggestions.map(s => {
        if (s.id !== suggestionId) return s;
        const upvotes = s.upvotes.filter(id => id !== userId);
        const downvotes = s.downvotes.filter(id => id !== userId);
        return { ...s, upvotes, downvotes, score: upvotes.length - downvotes.length };
      });
      setSuggestions(updated);
      await persist(updated);
    },
    [suggestions, persist],
  );

  const reviewSuggestion = useCallback(
    async (
      suggestionId: string,
      status: SuggestionStatus,
      reviewerId: string,
      note?: string,
    ) => {
      const updated = suggestions.map(s =>
        s.id === suggestionId
          ? { ...s, status, reviewedBy: reviewerId, reviewedAt: Date.now(), reviewNote: note }
          : s,
      );
      setSuggestions(updated);
      await persist(updated);
    },
    [suggestions, persist],
  );

  const deleteSuggestion = useCallback(
    async (suggestionId: string) => {
      const updated = suggestions.filter(s => s.id !== suggestionId);
      setSuggestions(updated);
      await persist(updated);
    },
    [suggestions, persist],
  );

  const getUserVote = useCallback(
    (suggestionId: string, userId: string): 'up' | 'down' | null => {
      const s = suggestions.find(s => s.id === suggestionId);
      if (!s) return null;
      if (s.upvotes.includes(userId)) return 'up';
      if (s.downvotes.includes(userId)) return 'down';
      return null;
    },
    [suggestions],
  );

  return (
    <SuggestionsContext.Provider
      value={{
        suggestions,
        isLoading,
        submitSuggestion,
        vote,
        removeVote,
        reviewSuggestion,
        deleteSuggestion,
        getUserVote,
      }}
    >
      {children}
    </SuggestionsContext.Provider>
  );
}

export const useSuggestions = () => useContext(SuggestionsContext);
