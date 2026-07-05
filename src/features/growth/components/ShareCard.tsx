import { forwardRef } from 'react';
import { Text, View } from 'react-native';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';

export interface ShareCardProps {
  title: string;
  value: string;
  subtitle?: string;
}

export const ShareCard = forwardRef<ViewShotRef, ShareCardProps>(({ title, value, subtitle }, ref) => {
  return (
    <ViewShot ref={ref} options={{ format: 'png', quality: 0.92 }}>
      <View className="w-80 items-center justify-center gap-3 rounded-3xl bg-brand-600 px-10 py-14">
        <Text className="font-semibold text-base text-white/80">Jack AI Coach</Text>
        <Text className="text-center font-bold text-5xl text-white">{value}</Text>
        <Text className="text-center font-semibold text-xl text-white">{title}</Text>
        {subtitle ? <Text className="text-center text-sm text-white/80">{subtitle}</Text> : null}
      </View>
    </ViewShot>
  );
});
ShareCard.displayName = 'ShareCard';
