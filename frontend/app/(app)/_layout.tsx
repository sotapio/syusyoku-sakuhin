import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AppLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: [
          styles.tabBar,
          {
            height: 84 + insets.bottom,
            paddingTop: 8,
            paddingBottom: insets.bottom + 4,
          },
        ],
        tabBarActiveTintColor: '#0EA5E9',
        tabBarInactiveTintColor: '#94A3B8',
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          marginBottom: 4,
        },
        tabBarBackground: () => (
          Platform.OS === 'ios' ? (
            <>
              <BlurView intensity={100} style={StyleSheet.absoluteFill} tint="light" />
              <View style={[StyleSheet.absoluteFill, styles.tabBarOverlay]} />
            </>
          ) : undefined
        ),
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: '名刺管理',
          tabBarIcon: ({ color, size }) => <Ionicons name="card-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="exchange"
        options={{
          title: '交換',
          tabBarIcon: ({ color, size }) => <Ionicons name="qr-code-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'マイページ',
          tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="cards/create"
        options={{
          title: 'カード作成',
          tabBarIcon: ({ color, size }) => <Ionicons name="add-circle-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="terms"
        options={{
          href: null,
          title: '利用規約',
        }}
      />
      <Tabs.Screen
        name="privacy"
        options={{
          href: null,
          title: 'プライバシーポリシー',
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    borderTopWidth: 0,
    elevation: 0,
    backgroundColor: Platform.OS === 'ios' ? 'transparent' : '#FFFFFF',
    borderTopColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  tabBarOverlay: {
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
  },
});
