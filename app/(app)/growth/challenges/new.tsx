import { zodResolver } from '@hookform/resolvers/zod';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { DateField } from '@/components/ui/DateField';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useCreateChallenge } from '@/features/growth/hooks/useCreateChallenge';
import {
  challengeTypeLabels,
  challengeTypeOptions,
  createChallengeSchema,
  type CreateChallengeFormInput,
} from '@/features/growth/growth.schemas';

const TYPE_CHOICES = challengeTypeOptions.map((value) => ({ value, label: challengeTypeLabels[value] }));

const VISIBILITY_CHOICES = [
  { value: 'public', label: 'Public — anyone can discover and join' },
  { value: 'private', label: 'Private — invite only, via share link' },
];

export default function NewChallenge() {
  const createChallenge = useCreateChallenge();
  const { control, handleSubmit } = useForm<CreateChallengeFormInput>({
    resolver: zodResolver(createChallengeSchema),
    defaultValues: {
      name: '',
      description: '',
      challengeType: 'workout_count',
      startDate: new Date().toISOString().split('T')[0],
      endDate: (() => {
        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);
        return nextWeek.toISOString().split('T')[0];
      })(),
      visibility: 'public',
    },
  });

  const onSubmit = (values: CreateChallengeFormInput) => {
    createChallenge.mutate(
      {
        name: values.name,
        description: values.description,
        challengeType: values.challengeType,
        startDate: values.startDate,
        endDate: values.endDate,
        isPublic: values.visibility === 'public',
      },
      { onSuccess: (challenge) => router.replace(`/(app)/growth/challenges/${challenge.id}`) }
    );
  };

  return (
    <Screen>
      <View className="mb-6 flex-row items-center gap-3">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color="#4F46E5" />
        </Pressable>
        <Text className="font-bold text-2xl text-ink dark:text-ink-dark">New challenge</Text>
      </View>

      <TextField control={control} name="name" label="Name" placeholder="e.g. July Streak Challenge" />
      <TextField control={control} name="description" label="Description (optional)" multiline />
      <ChoiceGroup control={control} name="challengeType" label="Type" options={TYPE_CHOICES} />
      <DateField control={control} name="startDate" label="Start date" />
      <DateField control={control} name="endDate" label="End date" />
      <ChoiceGroup control={control} name="visibility" label="Visibility" options={VISIBILITY_CHOICES} />

      {createChallenge.isError ? (
        <Text className="mb-3 text-danger-500 text-sm">{createChallenge.error.message}</Text>
      ) : null}

      <View className="mt-2">
        <Button
          label="Create challenge"
          size="lg"
          onPress={handleSubmit(onSubmit)}
          disabled={createChallenge.isPending}
        />
      </View>
    </Screen>
  );
}
