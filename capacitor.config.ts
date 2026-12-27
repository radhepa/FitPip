import type { CapacitorConfig } from '@capacitor/cli'

// The iOS app is the same web build (dist/) inside a native shell. `npm run ios:sync` rebuilds and copies it.
const config: CapacitorConfig = {
  // Permanent once the app is registered with Apple: change it before the first upload, never after.
  appId: 'com.radhepa.fitpip',
  appName: 'FitPip',
  webDir: 'dist',
  // Shown behind the page while it loads, so there is no white flash between the launch screen and the app.
  backgroundColor: '#080f1e',
  ios: {
    // The page already pads itself with env(safe-area-inset-*) (viewport-fit=cover).
    contentInset: 'never',
    // Pip's speech and the workout screens are not meant to be pinch-zoomed or link-previewed.
    allowsLinkPreview: false,
  },
  plugins: {
    // The app buzzes by itself while it is open, so the rest alert shows only when it isn't.
    LocalNotifications: { presentationOptions: [] },
  },
}

export default config
