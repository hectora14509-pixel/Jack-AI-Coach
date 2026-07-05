import { Text, View } from 'react-native';

export interface AvatarProps {
  name: string;
  size?: number;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const initials = parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  return initials || '?';
}

export function Avatar({ name, size = 56 }: AvatarProps) {
  return (
    <View
      className="items-center justify-center rounded-full bg-brand-600"
      style={{ width: size, height: size }}
    >
      <Text className="font-bold text-white" style={{ fontSize: size * 0.38 }}>
        {getInitials(name)}
      </Text>
    </View>
  );
}
