import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

export interface CardProps extends PropsWithChildren {
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <View
      className={`rounded-3xl border border-border bg-surface p-5 dark:border-border-dark dark:bg-surface-dark ${className}`}
    >
      {children}
    </View>
  );
}
