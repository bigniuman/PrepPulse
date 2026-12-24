import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { colors } from '../../src/theme/tokens';

const TAB_CONFIG: Record<
  string,
  {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
  }
> = {
  index: { label: 'Practice', icon: 'mic-outline', activeIcon: 'mic' },
  'peer-hub': { label: 'Peer Hub', icon: 'headset-outline', activeIcon: 'headset' },
  profile: { label: 'Profile', icon: 'bar-chart-outline', activeIcon: 'bar-chart' },
};

function StudioTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, idx) => {
        const focused = state.index === idx;
        const cfg = TAB_CONFIG[route.name] || {
          label: route.name,
          icon: 'ellipse-outline' as const,
          activeIcon: 'ellipse' as const,
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            onPress={() => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
            style={styles.tabItem}
          >
            <Ionicons
              name={focused ? cfg.activeIcon : cfg.icon}
              size={21}
              color={focused ? colors.ink : colors.inkSubtle}
            />
            <Text style={[styles.tabLabel, focused && styles.tabLabelFocused]}>
              {cfg.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <StudioTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="peer-hub" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.canvas,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    paddingTop: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.inkSubtle,
  },
  tabLabelFocused: {
    color: colors.ink,
    fontWeight: '700',
  },
});
