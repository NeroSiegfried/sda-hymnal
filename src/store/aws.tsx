/**
 * AWS Credentials Store
 *
 * Securely stores AWS credentials in AsyncStorage at runtime.
 * Credentials are entered by the user in the app settings screen,
 * NEVER baked into the JS bundle (no EXPO_PUBLIC_ env vars).
 *
 * This follows the same secure pattern used for OCR API keys.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';

/* ═══════════════════════════════════════════════════════════════
   STORAGE KEYS
   ═══════════════════════════════════════════════════════════════ */

const AWS_REGION_KEY = '@sda_hymnal_aws_region';
const AWS_ACCESS_KEY_KEY = '@sda_hymnal_aws_access_key_id';
const AWS_SECRET_KEY_KEY = '@sda_hymnal_aws_secret_access_key';

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

export interface AwsCredentials {
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
}

interface AwsContextType {
  credentials: AwsCredentials | null;
  isConfigured: boolean;
  isLoading: boolean;
  saveCredentials: (creds: AwsCredentials) => Promise<void>;
  clearCredentials: () => Promise<void>;
}

const AwsContext = createContext<AwsContextType>({
  credentials: null,
  isConfigured: false,
  isLoading: true,
  saveCredentials: async () => {},
  clearCredentials: async () => {},
});

/* ═══════════════════════════════════════════════════════════════
   STANDALONE HELPERS (for services that don't have React context)
   ═══════════════════════════════════════════════════════════════ */

/** Read AWS credentials from AsyncStorage (non-React context) */
export async function getAwsCredentials(): Promise<AwsCredentials | null> {
  try {
    const [region, accessKeyId, secretAccessKey] = await Promise.all([
      AsyncStorage.getItem(AWS_REGION_KEY),
      AsyncStorage.getItem(AWS_ACCESS_KEY_KEY),
      AsyncStorage.getItem(AWS_SECRET_KEY_KEY),
    ]);

    if (!accessKeyId && !secretAccessKey) return null;

    return {
      region: region || 'us-east-1',
      accessKeyId: accessKeyId || '',
      secretAccessKey: secretAccessKey || '',
    };
  } catch (e) {
    console.warn('Failed to read AWS credentials:', e);
    return null;
  }
}

/** Check if AWS credentials are stored (non-React context) */
export async function isAwsConfigured(): Promise<boolean> {
  const creds = await getAwsCredentials();
  return creds !== null;
}

/** Save AWS credentials to AsyncStorage (non-React context) */
export async function saveAwsCredentials(creds: AwsCredentials): Promise<void> {
  await Promise.all([
    AsyncStorage.setItem(AWS_REGION_KEY, creds.region || 'us-east-1'),
    AsyncStorage.setItem(AWS_ACCESS_KEY_KEY, creds.accessKeyId),
    AsyncStorage.setItem(AWS_SECRET_KEY_KEY, creds.secretAccessKey),
  ]);
}

/** Clear AWS credentials from AsyncStorage (non-React context) */
export async function clearAwsCredentials(): Promise<void> {
  await Promise.all([
    AsyncStorage.removeItem(AWS_REGION_KEY),
    AsyncStorage.removeItem(AWS_ACCESS_KEY_KEY),
    AsyncStorage.removeItem(AWS_SECRET_KEY_KEY),
  ]);
}

/* ═══════════════════════════════════════════════════════════════
   PROVIDER
   ═══════════════════════════════════════════════════════════════ */

export function AwsProvider({ children }: { children: ReactNode }) {
  const [credentials, setCredentials] = useState<AwsCredentials | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const creds = await getAwsCredentials();
        setCredentials(creds);
      } catch (e) {
        console.warn('Failed to load AWS credentials:', e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const handleSave = useCallback(async (creds: AwsCredentials) => {
    if (!creds.accessKeyId.trim() && !creds.secretAccessKey.trim()) {
      throw new Error('At least one of Access Key ID or Secret Access Key is required.');
    }
    await saveAwsCredentials(creds);
    setCredentials(creds);
  }, []);

  const handleClear = useCallback(async () => {
    await clearAwsCredentials();
    setCredentials(null);
  }, []);

  return (
    <AwsContext.Provider
      value={{
        credentials,
        isConfigured: credentials !== null,
        isLoading,
        saveCredentials: handleSave,
        clearCredentials: handleClear,
      }}
    >
      {children}
    </AwsContext.Provider>
  );
}

export function useAws() {
  return useContext(AwsContext);
}
