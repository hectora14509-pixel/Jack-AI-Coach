import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import { StyleSheet, useColorScheme } from 'react-native';

const PALETTE = {
  light: { active: '#4F46E5', inactive: '#6B7280', border: '#E5E7EB' },
  dark: { active: '#818CF8', inactive: '#9CA3AF', border: '#262B36' },
} as const;

type IconName = keyof typeof Ionicons.glyphMap;

function tabIcon(focused: boolean, active: IconName, inactive: IconName) {
  return focused ? active : inactive;
}

export default function TabsLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const palette = PALETTE[scheme];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.active,
        tabBarInactiveTintColor: palette.inactive,
        tabBarStyle: {
          borderTopColor: palette.border,
          borderTopWidth: StyleSheet.hairlineWidth,
        },
        tabBarBackground: () => <BlurView intensity={80} tint={scheme} style={StyleSheet.absoluteFill} />,
        tabBarLabelStyle: { fontFamily: 'Inter_500Medium', fontSize: 11 },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={tabIcon(focused, 'home', 'home-outline')} size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="workouts"
        options={{
          title: 'Workouts',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={tabIcon(focused, 'barbell', 'barbell-outline')} size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="nutrition"
        options={{
          title: 'Nutrition',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={tabIcon(focused, 'nutrition', 'nutrition-outline')} size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="coach"
        options={{
          title: 'Coach',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={tabIcon(focused, 'chatbubble-ellipses', 'chatbubble-ellipses-outline')}
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Progress',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={tabIcon(focused, 'trending-up', 'trending-up-outline')}
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={tabIcon(focused, 'person', 'person-outline')} size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
