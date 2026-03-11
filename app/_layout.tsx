import { Stack } from 'expo-router';
import { FavouritesProvider } from '../src/store/favourites';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '../src/constants/theme';

export default function RootLayout() {
  return (
    <FavouritesProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Colors.primary },
          headerTintColor: Colors.textLight,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: Colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="hymn/[id]"
          options={{
            title: 'Hymn',
            headerBackTitle: 'Back',
          }}
        />
      </Stack>
    </FavouritesProvider>
  );
}
