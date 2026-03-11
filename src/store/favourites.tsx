import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';

const FAVOURITES_KEY = '@sda_hymnal_favourites';

interface FavouritesContextType {
  favourites: Set<number>;
  toggleFavourite: (hymnNumber: number) => void;
  isFavourite: (hymnNumber: number) => boolean;
}

const FavouritesContext = createContext<FavouritesContextType>({
  favourites: new Set(),
  toggleFavourite: () => {},
  isFavourite: () => false,
});

export function FavouritesProvider({ children }: { children: ReactNode }) {
  const [favourites, setFavourites] = useState<Set<number>>(new Set());

  // Load from storage on mount
  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(FAVOURITES_KEY);
        if (stored) {
          setFavourites(new Set(JSON.parse(stored)));
        }
      } catch (e) {
        console.warn('Failed to load favourites:', e);
      }
    })();
  }, []);

  // Persist whenever favourites change
  const persist = useCallback(async (newFavs: Set<number>) => {
    try {
      await AsyncStorage.setItem(FAVOURITES_KEY, JSON.stringify([...newFavs]));
    } catch (e) {
      console.warn('Failed to save favourites:', e);
    }
  }, []);

  const toggleFavourite = useCallback((hymnNumber: number) => {
    setFavourites(prev => {
      const next = new Set(prev);
      if (next.has(hymnNumber)) {
        next.delete(hymnNumber);
      } else {
        next.add(hymnNumber);
      }
      persist(next);
      return next;
    });
  }, [persist]);

  const isFavourite = useCallback((hymnNumber: number) => {
    return favourites.has(hymnNumber);
  }, [favourites]);

  return (
    <FavouritesContext.Provider value={{ favourites, toggleFavourite, isFavourite }}>
      {children}
    </FavouritesContext.Provider>
  );
}

export const useFavourites = () => useContext(FavouritesContext);
