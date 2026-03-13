import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { Hymn } from '../types';

const CUSTOM_HYMNS_KEY = '@sda_hymnal_custom_hymns';
const NEXT_NUMBER_KEY = '@sda_hymnal_next_custom_number';

// Custom hymns start from 1000 to avoid collision with standard hymnal numbers
const FIRST_CUSTOM_NUMBER = 1000;

interface CustomHymnsContextType {
  customHymns: Hymn[];
  addHymn: (hymn: Omit<Hymn, 'number'>) => Promise<number>;
  updateHymn: (number: number, hymn: Partial<Hymn>) => Promise<void>;
  deleteHymn: (number: number) => Promise<void>;
  getHymn: (number: number) => Hymn | undefined;
  isLoading: boolean;
}

const CustomHymnsContext = createContext<CustomHymnsContextType>({
  customHymns: [],
  addHymn: async () => 0,
  updateHymn: async () => {},
  deleteHymn: async () => {},
  getHymn: () => undefined,
  isLoading: true,
});

export function CustomHymnsProvider({ children }: { children: ReactNode }) {
  const [customHymns, setCustomHymns] = useState<Hymn[]>([]);
  const [nextNumber, setNextNumber] = useState(FIRST_CUSTOM_NUMBER);
  const [isLoading, setIsLoading] = useState(true);

  // Load from storage on mount
  useEffect(() => {
    (async () => {
      try {
        const [storedHymns, storedNext] = await Promise.all([
          AsyncStorage.getItem(CUSTOM_HYMNS_KEY),
          AsyncStorage.getItem(NEXT_NUMBER_KEY),
        ]);
        if (storedHymns) {
          setCustomHymns(JSON.parse(storedHymns));
        }
        if (storedNext) {
          setNextNumber(JSON.parse(storedNext));
        }
      } catch (e) {
        console.warn('Failed to load custom hymns:', e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const persist = useCallback(async (hymns: Hymn[], num: number) => {
    try {
      await Promise.all([
        AsyncStorage.setItem(CUSTOM_HYMNS_KEY, JSON.stringify(hymns)),
        AsyncStorage.setItem(NEXT_NUMBER_KEY, JSON.stringify(num)),
      ]);
    } catch (e) {
      console.warn('Failed to save custom hymns:', e);
    }
  }, []);

  const addHymn = useCallback(
    async (hymnData: Omit<Hymn, 'number'>) => {
      const number = nextNumber;
      const newHymn: Hymn = { ...hymnData, number };
      const updated = [...customHymns, newHymn];
      const newNext = nextNumber + 1;
      setCustomHymns(updated);
      setNextNumber(newNext);
      await persist(updated, newNext);
      return number;
    },
    [customHymns, nextNumber, persist]
  );

  const updateHymn = useCallback(
    async (number: number, updates: Partial<Hymn>) => {
      const updated = customHymns.map((h) =>
        h.number === number ? { ...h, ...updates, number } : h
      );
      setCustomHymns(updated);
      await persist(updated, nextNumber);
    },
    [customHymns, nextNumber, persist]
  );

  const deleteHymn = useCallback(
    async (number: number) => {
      const updated = customHymns.filter((h) => h.number !== number);
      setCustomHymns(updated);
      await persist(updated, nextNumber);
    },
    [customHymns, nextNumber, persist]
  );

  const getHymn = useCallback(
    (number: number) => customHymns.find((h) => h.number === number),
    [customHymns]
  );

  return (
    <CustomHymnsContext.Provider
      value={{ customHymns, addHymn, updateHymn, deleteHymn, getHymn, isLoading }}
    >
      {children}
    </CustomHymnsContext.Provider>
  );
}

export const useCustomHymns = () => useContext(CustomHymnsContext);
