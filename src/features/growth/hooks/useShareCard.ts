import * as Sharing from 'expo-sharing';
import { useCallback, type RefObject } from 'react';
import { Platform } from 'react-native';
import type { ViewShotRef } from 'react-native-view-shot';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import type { Database } from '@/types/database.types';

type ShareType = Database['public']['Tables']['share_events']['Row']['share_type'];

export function useShareCard(ref: RefObject<ViewShotRef | null>, shareType: ShareType, referenceId?: string) {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useCallback(async () => {
    if (!ref.current || !userId) return;
    const uri = await ref.current.capture();

    const isAvailable = await Sharing.isAvailableAsync();
    if (isAvailable) {
      await Sharing.shareAsync(uri, { dialogTitle: 'Share with Jack' });
    }

    await supabase.from('share_events').insert({
      user_id: userId,
      share_type: shareType,
      reference_id: referenceId ?? null,
      platform: Platform.OS,
    });
  }, [ref, userId, shareType, referenceId]);
}
