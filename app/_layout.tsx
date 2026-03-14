import { Stack } from 'expo-router';
import { FavouritesProvider } from '../src/store/favourites';
import { CustomHymnsProvider } from '../src/store/customHymns';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '../src/constants/theme';

export default function RootLayout() {
  return (
    <FavouritesProvider>
      <CustomHymnsProvider>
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
          <Stack.Screen
            name="hymn/create"
            options={{
              title: 'Create Hymn',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="hymn/scan"
            options={{
              title: 'Scan Sheet Music',
              headerBackTitle: 'Back',
            }}
          />
        </Stack>
      </CustomHymnsProvider>
    </FavouritesProvider>
  );
}
