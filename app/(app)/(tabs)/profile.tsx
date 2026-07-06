import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { useSignOut } from '@/features/auth/hooks/useAuth';
import { MembershipCard } from '@/features/premium/components/MembershipCard';
import { useActiveGoal } from '@/features/profile/hooks/useActiveGoal';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { useUpdatePreferences } from '@/features/profile/hooks/useUpdatePreferences';
import { equipmentLabels } from '@/constants/equipment';
import {
  activityLevelLabels,
  coachToneLabels,
  experienceLevelLabels,
  goalTypeLabels,
  preferredWorkoutTimeLabels,
  unitsLabels,
} from '@/lib/schemas/profile.schema';
import { useSessionStore } from '@/store/session.store';

export default function Profile() {
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const email = useSessionStore((state) => state.session?.user.email);
  const { data: profile } = useProfile();
  const { data: goal } = useActiveGoal();
  const { data: preferences } = usePreferences();
  const updatePreferences = useUpdatePreferences();
  const signOut = useSignOut();

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : undefined;

  return (
    <Screen>
      <View className="mb-6 items-center">
        <Avatar name={profile?.full_name ?? 'You'} size={72} />
        <Text className="mt-3 font-bold text-2xl text-ink dark:text-ink-dark">{profile?.full_name}</Text>
        <Text className="text-ink-muted dark:text-ink-muted-dark">{email}</Text>
        {memberSince ? (
          <Text className="mt-1 text-ink-muted text-xs dark:text-ink-muted-dark">
            Member since {memberSince}
          </Text>
        ) : null}
      </View>

      <MembershipCard />

      <Card className="mb-4">
        <Text className="mb-1 font-semibold text-lg text-ink dark:text-ink-dark">Growth</Text>
        <NavRow
          icon="people-outline"
          label="Invite friends"
          onPress={() => router.push('/(app)/growth/referrals')}
        />
        <NavRow
          icon="trophy-outline"
          label="Achievements"
          onPress={() => router.push('/(app)/growth/achievements')}
        />
        <NavRow
          icon="flag-outline"
          label="Challenges"
          onPress={() => router.push('/(app)/growth/challenges')}
          last
        />
      </Card>

      {goal ? (
        <Card className="mb-4">
          <Text className="mb-3 font-semibold text-lg text-ink dark:text-ink-dark">Your goal</Text>
          <ProfileRow label="Goal" value={goalTypeLabels[goal.goal_type as keyof typeof goalTypeLabels]} />
          {goal.target_weight_kg ? (
            <ProfileRow label="Target weight" value={`${goal.target_weight_kg} kg`} />
          ) : null}
          <ProfileRow
            label="Activity level"
            value={activityLevelLabels[goal.activity_level as keyof typeof activityLevelLabels]}
          />
          <ProfileRow label="Workouts / week" value={String(goal.workouts_per_week)} last />
        </Card>
      ) : null}

      {profile && preferences ? (
        <Card className="mb-4">
          <Text className="mb-3 font-semibold text-lg text-ink dark:text-ink-dark">Preferences</Text>
          <ProfileRow
            label="Experience"
            value={experienceLevelLabels[profile.experience_level as keyof typeof experienceLevelLabels]}
          />
          <ProfileRow label="Units" value={unitsLabels[preferences.units as keyof typeof unitsLabels]} />
          <ProfileRow
            label="Equipment"
            value={preferences.equipment_access.map((item) => equipmentLabels[item] ?? item).join(', ')}
          />
          <ProfileRow
            label="Preferred time"
            value={
              preferredWorkoutTimeLabels[
                preferences.preferred_workout_time as keyof typeof preferredWorkoutTimeLabels
              ]
            }
          />
          <ProfileRow
            label="Coach tone"
            value={coachToneLabels[preferences.coach_tone as keyof typeof coachToneLabels]}
          />
          <View className="flex-row items-center justify-between py-2">
            <Text className="text-ink-muted dark:text-ink-muted-dark">Reminders &amp; nudges</Text>
            <Switch
              value={preferences.notification_opt_in}
              onValueChange={(value) => updatePreferences.mutate({ notification_opt_in: value })}
              disabled={updatePreferences.isPending}
            />
          </View>
        </Card>
      ) : null}

      <Button
        label="Sign out"
        variant="secondary"
        onPress={() => setConfirmSignOut(true)}
        disabled={signOut.isPending}
      />

      <Sheet visible={confirmSignOut} onClose={() => setConfirmSignOut(false)}>
        <Text className="mb-1 font-bold text-xl text-ink dark:text-ink-dark">Sign out?</Text>
        <Text className="mb-6 text-base text-ink-muted dark:text-ink-muted-dark">
          You&apos;ll need to sign in again to continue with Jack.
        </Text>
        <Button
          label="Sign out"
          onPress={() => {
            setConfirmSignOut(false);
            signOut.mutate();
          }}
        />
        <View className="mt-3">
          <Button label="Cancel" variant="ghost" onPress={() => setConfirmSignOut(false)} />
        </View>
      </Sheet>
    </Screen>
  );
}

function ProfileRow({ label, value, last = false }: { label: string; value?: string; last?: boolean }) {
  return (
    <View
      className={`flex-row justify-between py-2 ${last ? '' : 'border-b border-border dark:border-border-dark'}`}
    >
      <Text className="text-ink-muted dark:text-ink-muted-dark">{label}</Text>
      <Text className="font-medium text-ink dark:text-ink-dark">{value}</Text>
    </View>
  );
}

function NavRow({
  icon,
  label,
  onPress,
  last = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center justify-between py-3 ${
        last ? '' : 'border-b border-border dark:border-border-dark'
      }`}
    >
      <View className="flex-row items-center gap-3">
        <Ionicons name={icon} size={20} color="#4F46E5" />
        <Text className="font-medium text-base text-ink dark:text-ink-dark">{label}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
    </Pressable>
  );
}
