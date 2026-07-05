import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/services/supabase/client';
import { useSessionStore } from '@/store/session.store';
import type { Database } from '@/types/database.types';

type Channel = Database['public']['Tables']['chat_conversations']['Row']['channel'];

export function useOngoingConversation(channel: Channel) {
  const userId = useSessionStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: ['ongoing-conversation', userId, channel],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('chat_conversations')
        .select('*')
        .eq('user_id', userId!)
        .eq('channel', channel)
        .is('ended_at', null)
        .order('started_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });
}
