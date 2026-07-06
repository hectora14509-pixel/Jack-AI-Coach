import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

const ROUTE_BY_NOTIFICATION_TYPE: Record<string, string> = {
  daily_coaching: '/(app)/(tabs)/coach',
  workout_reminder: '/(app)/(tabs)/workouts',
  habit_reminder: '/(app)/(tabs)/progress',
  streak_risk: '/(app)/(tabs)/progress',
  achievement_unlocked: '/(app)/growth/achievements',
  re_engagement: '/(app)/(tabs)/coach',
};

/** Routes the user to the relevant screen when they tap a push notification. */
export function useNotificationResponseRouter(): void {
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const type = response.notification.request.content.data?.type;
      const route = typeof type === 'string' ? ROUTE_BY_NOTIFICATION_TYPE[type] : undefined;
      if (route) {
        router.push(route);
      }
    });
    return () => subscription.remove();
  }, []);
}
