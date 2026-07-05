import { View } from 'react-native';

export interface ProgressDotsProps {
  total: number;
  currentIndex: number;
}

export function ProgressDots({ total, currentIndex }: ProgressDotsProps) {
  return (
    <View className="mb-6 flex-row gap-1.5">
      {Array.from({ length: total }).map((_, index) => (
        <View
          key={index}
          className={`h-1.5 flex-1 rounded-full ${index <= currentIndex ? 'bg-brand-600' : 'bg-border dark:bg-border-dark'}`}
        />
      ))}
    </View>
  );
}
