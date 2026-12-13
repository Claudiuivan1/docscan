import '../../global.css';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ScanProvider } from '../lib/scan-context';
import { colors } from '../lib/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ScanProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.paper },
            headerTintColor: colors.ink,
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: colors.paper },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="scan" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="review" options={{ title: 'Pagine' }} />
          <Stack.Screen name="crop" options={{ headerShown: false, animation: 'fade' }} />
        </Stack>
      </ScanProvider>
    </SafeAreaProvider>
  );
}
