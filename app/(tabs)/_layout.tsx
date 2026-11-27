import { router, Tabs } from 'expo-router';

import { HeaderButton, Icon, type IconName } from '@/components/ui';
import { colors } from '@/theme';

/**
 * Bottom tab navigator. The folder name "(tabs)" is a ROUTE GROUP: the
 * parentheses mean it organizes files without adding "/tabs" to the URL.
 * Each file in this folder becomes one tab; `name` matches the file name.
 */

// Helper: outline icon normally, filled icon when the tab is selected (iOS convention).
// We pick the color from `focused` ourselves (matching the tint colors below)
// rather than using the navigator's `color` arg, whose ColorValue type is
// wider than what the icon library accepts.
function tabIcon(outline: IconName, filled: IconName) {
  // A named function (not an anonymous arrow) so React DevTools and error
  // stack traces show "TabIcon" instead of "Anonymous".
  return function TabIcon({ size, focused }: { size: number; focused: boolean }) {
    return <Icon name={focused ? filled : outline} size={size} color={focused ? colors.primary : colors.textMuted} />;
  };
}

const dataButton = () => (
  <HeaderButton icon="settings-outline" accessibilityLabel="Account and data" onPress={() => router.push('/settings')} />
);

const addTransactionButton = () => (
  <HeaderButton icon="add" accessibilityLabel="Add transaction" onPress={() => router.push('/transaction/new')} />
);

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { fontSize: 17, fontWeight: '600', color: colors.textPrimary },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: tabIcon('home-outline', 'home'),
          headerLeft: dataButton,
          headerRight: addTransactionButton,
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: 'Transactions',
          tabBarIcon: tabIcon('list-outline', 'list'),
          headerRight: addTransactionButton,
        }}
      />
      <Tabs.Screen name="budgets" options={{ title: 'Budgets', tabBarIcon: tabIcon('wallet-outline', 'wallet') }} />
      <Tabs.Screen
        name="reports"
        options={{ title: 'Reports', tabBarIcon: tabIcon('bar-chart-outline', 'bar-chart') }}
      />
    </Tabs>
  );
}
