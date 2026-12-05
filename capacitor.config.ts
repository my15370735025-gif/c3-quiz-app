import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.c3quiz.app',
  appName: 'C3刷题宝典',
  webDir: 'dist',
  ios: {
    contentInset: 'always'
  }
};

export default config;
