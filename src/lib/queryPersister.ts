import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';

/**
 * Persists the React Query cache to AsyncStorage so screens that only read
 * data (dashboard, workouts, nutrition, progress) still render from cache
 * when the device is offline. Mutations aren't queued for retry — they're
 * expected to fail offline and surface their existing error UI.
 */
export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'jack-ai-coach-query-cache',
});

export const QUERY_PERSISTER_MAX_AGE = 24 * 60 * 60 * 1000;
