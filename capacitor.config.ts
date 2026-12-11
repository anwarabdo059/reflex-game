import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.anwarabdo.reflexgame',
  appName: 'تحدي سرعة البديهة',
  webDir: 'www',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    // @capacitor-community/admob يقرأ App ID من meta-data في AndroidManifest.xml
    // (انظر التعليمات أدناه في README-ANDROID.md)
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
