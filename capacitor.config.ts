import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.abdelkabir.reflexchallenge',
  appName: '???? ???? ???????',
  webDir: 'www',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    // @capacitor-community/admob ???? App ID ?? meta-data ?? AndroidManifest.xml
    // (???? ????????? ????? ?? README-ANDROID.md)
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#0f172a',
      androidScaleType: 'CENTER_CROP',
    },
  },
};

export default config;
