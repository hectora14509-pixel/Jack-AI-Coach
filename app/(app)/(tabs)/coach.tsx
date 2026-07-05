import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/ui/Screen';
import { MessageBubble } from '@/features/coach/components/MessageBubble';
import { TypingIndicator } from '@/features/coach/components/TypingIndicator';
import { useConversationMessages } from '@/features/coach/hooks/useConversationMessages';
import { useCreateConversation } from '@/features/coach/hooks/useCreateConversation';
import { useOngoingConversation } from '@/features/coach/hooks/useOngoingConversation';
import { useSendMessage } from '@/features/coach/hooks/useSendMessage';

export default function Coach() {
  const { data: conversation, isLoading: isConversationLoading } = useOngoingConversation('text');
  const createConversation = useCreateConversation('text');
  const { data: messages } = useConversationMessages(conversation?.id);
  const sendMessage = useSendMessage(conversation?.id);
  const [input, setInput] = useState('');
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (!isConversationLoading && !conversation && !createConversation.isPending) {
      createConversation.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConversationLoading, conversation]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || !conversation || sendMessage.isPending) return;
    setInput('');
    sendMessage.mutate(trimmed);
  };

  return (
    <Screen scroll={false}>
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="font-bold text-2xl text-ink dark:text-ink-dark">Jack</Text>
        <View className="flex-row items-center gap-4">
          <Pressable onPress={() => router.push('/(app)/coach/voice')} hitSlop={8}>
            <Ionicons name="mic-outline" size={22} color="#4F46E5" />
          </Pressable>
          <Pressable onPress={() => router.push('/(app)/coach/memories')} hitSlop={8}>
            <Ionicons name="sparkles-outline" size={22} color="#4F46E5" />
          </Pressable>
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        className="flex-1"
        contentContainerClassName="pb-4"
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        showsVerticalScrollIndicator={false}
      >
        {(messages ?? []).map((message) => (
          <MessageBubble key={message.id} role={message.role} content={message.content} />
        ))}
        {sendMessage.isPending ? <TypingIndicator /> : null}
      </ScrollView>

      <View className="flex-row items-end gap-2 pt-2">
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Message Jack…"
          placeholderTextColor="#9CA3AF"
          multiline
          className="max-h-28 flex-1 rounded-2xl border border-border bg-surface px-4 py-3 font-sans text-base text-ink dark:border-border-dark dark:bg-surface-dark dark:text-ink-dark"
        />
        <Pressable
          onPress={handleSend}
          disabled={!input.trim() || sendMessage.isPending}
          className={`h-12 w-12 items-center justify-center rounded-full ${
            input.trim() && !sendMessage.isPending ? 'bg-brand-600' : 'bg-border dark:bg-border-dark'
          }`}
        >
          <Ionicons name="arrow-up" size={20} color="white" />
        </Pressable>
      </View>
    </Screen>
  );
}
