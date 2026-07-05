import Ionicons from '@expo/vector-icons/Ionicons';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
} from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Screen } from '@/components/ui/Screen';
import { useConversationMessages } from '@/features/coach/hooks/useConversationMessages';
import { useCreateConversation } from '@/features/coach/hooks/useCreateConversation';
import { useOngoingConversation } from '@/features/coach/hooks/useOngoingConversation';
import { PaywallPrompt } from '@/features/premium/components/PaywallPrompt';
import { useSubscription } from '@/features/premium/hooks/useSubscription';
import { VoiceOrb, type VoiceOrbState } from '@/features/voice/components/VoiceOrb';
import { useSendVoiceMessage } from '@/features/voice/hooks/useSendVoiceMessage';
import { useVoiceSession } from '@/features/voice/hooks/useVoiceSession';

const STATUS_LABELS: Record<VoiceOrbState, string> = {
  idle: 'Tap to talk',
  listening: 'Listening…',
  thinking: 'Jack is thinking…',
  speaking: 'Jack is speaking…',
};

export default function Voice() {
  const { isPremium, isLoading: isSubscriptionLoading } = useSubscription();
  const { data: conversation, isLoading: isConversationLoading } = useOngoingConversation('voice');
  const createConversation = useCreateConversation('voice');
  const { data: messages } = useConversationMessages(conversation?.id);
  const sendVoiceMessage = useSendVoiceMessage(conversation?.id);
  const voiceSession = useVoiceSession(conversation?.id);

  const [voiceState, setVoiceState] = useState<VoiceOrbState>('idle');
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const player = useAudioPlayer(audioUri ?? undefined);
  const playerStatus = useAudioPlayerStatus(player);
  const lastPlayedUriRef = useRef<string | null>(null);
  const hasPlaybackStartedRef = useRef(false);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
  }, []);

  useEffect(() => {
    if (!isPremium || isConversationLoading || conversation || createConversation.isPending) return;
    createConversation.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPremium, isConversationLoading, conversation]);

  useEffect(() => {
    if (!isPremium || !conversation?.id) return undefined;
    voiceSession.start();
    return () => {
      voiceSession.finish();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPremium, conversation?.id]);

  useEffect(() => {
    if (audioUri && playerStatus.isLoaded && lastPlayedUriRef.current !== audioUri) {
      lastPlayedUriRef.current = audioUri;
      player.play();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioUri, playerStatus.isLoaded]);

  useEffect(() => {
    if (playerStatus.playing) {
      hasPlaybackStartedRef.current = true;
    } else if (hasPlaybackStartedRef.current) {
      hasPlaybackStartedRef.current = false;
      setAudioUri(null);
      setVoiceState('idle');
    }
  }, [playerStatus.playing]);

  if (isSubscriptionLoading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      </Screen>
    );
  }

  if (!isPremium) {
    return (
      <Screen>
        <View className="mb-3 flex-row items-center">
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color="#4F46E5" />
          </Pressable>
        </View>
        <PaywallPrompt
          title="Unlock Jack Voice"
          description="Talk to Jack hands-free — upgrade to start speaking with your coach."
        />
      </Screen>
    );
  }

  const lastUserMessage = [...(messages ?? [])].reverse().find((message) => message.role === 'user');
  const lastAssistantMessage = [...(messages ?? [])]
    .reverse()
    .find((message) => message.role === 'assistant');

  const handleStartRecording = async () => {
    setErrorMessage(null);
    const permission = await AudioModule.requestRecordingPermissionsAsync();
    if (!permission.granted) {
      setErrorMessage('Jack needs microphone access to hear you.');
      return;
    }
    await recorder.prepareToRecordAsync();
    recorder.record();
    setVoiceState('listening');
  };

  const handleStopRecording = async () => {
    await recorder.stop();
    const uri = recorder.uri;
    setVoiceState('thinking');

    if (!uri || !conversation) {
      setVoiceState('idle');
      return;
    }

    sendVoiceMessage.mutate(uri, {
      onSuccess: (result) => {
        if (result.audioBase64) {
          const file = new File(Paths.cache, `jack-reply-${Date.now()}.mp3`);
          file.create();
          file.write(result.audioBase64, { encoding: 'base64' });
          setAudioUri(file.uri);
          setVoiceState('speaking');
        } else {
          setVoiceState('idle');
        }
      },
      onError: (error) => {
        setErrorMessage(error instanceof Error ? error.message : 'Something went wrong. Try again.');
        setVoiceState('idle');
      },
    });
  };

  const handleOrbPress = () => {
    if (voiceState === 'idle') {
      handleStartRecording();
    } else if (voiceState === 'listening') {
      handleStopRecording();
    }
  };

  const isDisabled = voiceState === 'thinking' || voiceState === 'speaking';

  return (
    <Screen scroll={false}>
      <View className="mb-3 flex-row items-center">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color="#4F46E5" />
        </Pressable>
      </View>

      <View className="flex-1 items-center justify-center px-6">
        <Pressable onPress={handleOrbPress} disabled={isDisabled}>
          <VoiceOrb state={voiceState} />
        </Pressable>

        <Text className="mt-8 font-semibold text-lg text-ink dark:text-ink-dark">
          {STATUS_LABELS[voiceState]}
        </Text>

        {errorMessage ? <Text className="mt-3 text-center text-danger-500">{errorMessage}</Text> : null}

        {lastUserMessage ? (
          <View className="mt-10 w-full">
            <Text className="text-ink-muted text-sm dark:text-ink-muted-dark">You said</Text>
            <Text className="mb-4 text-ink dark:text-ink-dark">{lastUserMessage.content}</Text>
            {lastAssistantMessage ? (
              <>
                <Text className="text-ink-muted text-sm dark:text-ink-muted-dark">Jack replied</Text>
                <Text className="text-ink dark:text-ink-dark">{lastAssistantMessage.content}</Text>
              </>
            ) : null}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
