import { DarkTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#04121A',
    card: 'rgba(4,18,26,0.9)',
    text: '#F4FBFA',
    border: 'rgba(255,255,255,0.12)',
    primary: '#5EEAD4',
  },
};

export default function RootLayout() {
  return (
    <ThemeProvider value={theme}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#04121A' } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" options={{ title: 'غير موجود' }} />
      </Stack>
      <StatusBar style="light" />
    </ThemeProvider>
  );
}
