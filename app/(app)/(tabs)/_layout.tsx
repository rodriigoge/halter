import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../../../src/design-system/Icon';
import { useColors } from '../../../src/design-system/theme';
import { fonts } from '../../../src/design-system/tokens';

const TABS: { name: string; label: string; icon: IconName }[] = [
  { name: 'index', label: 'Início', icon: 'grid' },
  { name: 'fichas', label: 'Fichas', icon: 'clipboard' },
  { name: 'exercicios', label: 'Exercícios', icon: 'dumbbell' },
  { name: 'evolucao', label: 'Evolução', icon: 'bars' },
  { name: 'perfil', label: 'Perfil', icon: 'user' },
];

type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0];

// Floating pill; the active tab is a lime pill with its label.
function FloatingTabBar({ state, navigation }: TabBarProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: insets.bottom + 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 7,
        borderRadius: 34,
        backgroundColor: colors.navBackground,
        borderWidth: 1,
        borderColor: colors.navBorder,
        shadowColor: '#000000',
        shadowOpacity: 0.35,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 10 },
        elevation: 12,
      }}
    >
      {state.routes.map((route, index) => {
        const tab = TABS.find((t) => t.name === route.name);
        if (!tab) return null;
        const focused = state.index === index;
        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented)
            navigation.navigate(route.name);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: focused }}
            onPress={onPress}
            style={{
              height: 52,
              minWidth: 48,
              paddingHorizontal: focused ? 16 : 0,
              borderRadius: 26,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              backgroundColor: focused ? colors.navActive : 'transparent',
            }}
          >
            <Icon
              name={tab.icon}
              size={22}
              color={focused ? colors.onNavActive : colors.navIdle}
              strokeWidth={focused ? 2.3 : 2}
            />
            {focused ? (
              <Text
                style={{
                  color: colors.onNavActive,
                  fontFamily: fonts.bold,
                  fontSize: 14,
                }}
              >
                {tab.label}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const colors = useColors();
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.canvas },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{ title: tab.label }}
        />
      ))}
    </Tabs>
  );
}
