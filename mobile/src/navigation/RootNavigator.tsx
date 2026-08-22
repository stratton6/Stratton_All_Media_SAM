import React from 'react';
import { View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { COLORS } from '../constants/theme';
import { DownloaderScreen } from '../screens/DownloaderScreen';
import { DownloadsScreen } from '../screens/DownloadsScreen';
import { LocalMediaScreen } from '../screens/LocalMediaScreen';
import { ToolsScreen } from '../screens/ToolsScreen';
import { VideoPlayerScreen } from '../screens/VideoPlayerScreen';
import { AudioPlayerScreen } from '../screens/AudioPlayerScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { MiniPlayer } from '../components/MiniPlayer';
import { usePlayer } from '../context/PlayerContext';
import { useDownloads } from '../context/DownloadContext';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs({ navigation }: any) {
  const { currentTrack } = usePlayer();
  const { activeDownloads } = useDownloads();

  return (
    <View style={styles.tabWrapper}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: COLORS.primary,
          tabBarInactiveTintColor: COLORS.textMuted,
          tabBarLabelStyle: styles.tabBarLabel,
          tabBarIcon: ({ focused, color, size }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'cloud-download';

            if (route.name === 'Downloader') {
              iconName = focused ? 'cloud-download' : 'cloud-download-outline';
            } else if (route.name === 'Downloads') {
              iconName = focused ? 'folder' : 'folder-outline';
            } else if (route.name === 'LocalMedia') {
              iconName = focused ? 'film' : 'film-outline';
            } else if (route.name === 'Tools') {
              iconName = focused ? 'construct' : 'construct-outline';
            }

            return <Ionicons name={iconName} size={22} color={color} />;
          },
        })}
      >
        <Tab.Screen
          name="Downloader"
          component={DownloaderScreen}
          options={{ tabBarLabel: 'Download' }}
        />
        <Tab.Screen
          name="Downloads"
          component={DownloadsScreen}
          options={{
            tabBarLabel: 'Files',
            tabBarBadge: activeDownloads.length > 0 ? activeDownloads.length : undefined,
            tabBarBadgeStyle: { backgroundColor: COLORS.primary, fontSize: 10 },
          }}
        />
        <Tab.Screen
          name="LocalMedia"
          component={LocalMediaScreen}
          options={{ tabBarLabel: 'Phone Media' }}
        />
        <Tab.Screen
          name="Tools"
          component={ToolsScreen}
          options={{ tabBarLabel: 'Tools' }}
        />
      </Tab.Navigator>

      {/* Persistent Mini Player above the navigation bar */}
      {currentTrack && (
        <MiniPlayer onExpand={() => navigation.navigate('AudioPlayer')} />
      )}
    </View>
  );
}

export function RootNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen
          name="VideoPlayer"
          component={VideoPlayerScreen}
          options={{ orientation: 'default' }}
        />
        <Stack.Screen
          name="AudioPlayer"
          component={AudioPlayerScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ animation: 'slide_from_right' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabWrapper: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  tabBar: {
    backgroundColor: COLORS.cardBg,
    borderTopWidth: 1,
    borderTopColor: COLORS.glassBorder,
    height: 60,
    paddingBottom: 6,
    paddingTop: 6,
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});
