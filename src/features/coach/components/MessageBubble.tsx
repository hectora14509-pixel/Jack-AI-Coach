import { Text, View } from 'react-native';

export interface MessageBubbleProps {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export function MessageBubble({ role, content }: MessageBubbleProps) {
  const isUser = role === 'user';

  return (
    <View className={`mb-3 max-w-[85%] ${isUser ? 'self-end' : 'self-start'}`}>
      <View
        className={`rounded-2xl px-4 py-3 ${isUser ? 'bg-brand-600' : 'bg-surface dark:bg-surface-dark'}`}
      >
        <Text className={isUser ? 'text-white' : 'text-ink dark:text-ink-dark'}>{content}</Text>
      </View>
    </View>
  );
}
