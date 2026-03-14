import { Stack } from 'expo-router';
import { Platform, View } from 'react-native';
import { FavouritesProvider } from '../src/store/favourites';
import { CustomHymnsProvider } from '../src/store/customHymns';
import { AuthProvider } from '../src/store/auth';
import { SuggestionsProvider } from '../src/store/suggestions';
import { AwsProvider } from '../src/store/aws';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '../src/constants/theme';
import HeaderUserButton from '../src/components/HeaderUserButton';
import WebStyleInjector from '../src/components/WebStyleInjector';

function HeaderRight() {
  return (
    <View style={{ paddingRight: 8 }}>
      <HeaderUserButton />
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <AwsProvider>
        <FavouritesProvider>
          <CustomHymnsProvider>
            <SuggestionsProvider>
              <WebStyleInjector />
              <StatusBar style="light" />
              <Stack
                screenOptions={{
                  headerStyle: { backgroundColor: Colors.primary },
                  headerTintColor: Colors.textLight,
                  headerTitleStyle: { fontWeight: '700', fontSize: 17 },
                  headerTitleAlign: 'center',
                  headerRight: () => <HeaderRight />,
                  contentStyle: { backgroundColor: Colors.background },
                  ...(Platform.OS === 'web' ? { headerBackVisible: true } : {}),
                }}
              >
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen
                  name="hymn/[id]"
                  options={{ title: 'Hymn', headerBackTitle: 'Back' }}
                />
                <Stack.Screen
                  name="hymn/create"
                  options={{ title: 'Create Hymn', headerBackTitle: 'Back' }}
                />
                <Stack.Screen
                  name="hymn/scan"
                  options={{ title: 'Scan Sheet Music', headerBackTitle: 'Back' }}
                />
                <Stack.Screen
                  name="hymn/edit"
                  options={{ title: 'Edit Hymn', headerBackTitle: 'Back' }}
                />
                <Stack.Screen
                  name="hymn/harmonize"
                  options={{ title: 'Nova Harmonizer', headerBackTitle: 'Back' }}
                />
                <Stack.Screen
                  name="hymn/aws-settings"
                  options={{ title: 'AWS Settings', headerBackTitle: 'Back', presentation: 'modal' }}
                />
                <Stack.Screen
                  name="hymn/section"
                  options={{ title: 'Section', headerBackTitle: 'Back' }}
                />
                <Stack.Screen
                  name="auth"
                  options={{ title: 'Account', headerBackTitle: 'Back' }}
                />
              </Stack>
            </SuggestionsProvider>
          </CustomHymnsProvider>
        </FavouritesProvider>
      </AwsProvider>
    </AuthProvider>
  );
}
