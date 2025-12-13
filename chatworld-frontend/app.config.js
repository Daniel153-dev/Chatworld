const { config } = require('dotenv');
config();

module.exports = {
  expo: {
    name: "ChatWorld",
    slug: "chatworld",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/chatworld_icon.png",
    userInterfaceStyle: "automatic",
    jsEngine: "hermes",
    splash: {
      image: "./assets/chatworld_splash.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    assetBundlePatterns: ["**/*"],
    ios: {
      supportsTablet: true,
      jsEngine: "hermes",
      bundleIdentifier: "com.nithadiene.chatworld",
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
        NSPhotoLibraryUsageDescription: "Permet à l'app d'accéder à votre galerie pour sélectionner des photos et vidéos.",
        NSCameraUsageDescription: "Permet à l'app d'utiliser la caméra pour prendre des photos ou vidéos.",
        NSMicrophoneUsageDescription: "Permet à l'app d'enregistrer de l'audio pour les vidéos.",
        UIBackgroundModes: ["background-processing", "background-fetch", "remote-notification"]
      }
    },
    android: {
      icon: "./assets/chatworld_icon.png",
      adaptiveIcon: {
        foregroundImage: "./assets/chatworld_adaptive.png",
        backgroundColor: "#ffffff"
      },
      edgeToEdgeEnabled: true,
      jsEngine: "hermes",
      package: "com.nithadiene.chatworld",
      permissions: [
        "android.permission.RECORD_AUDIO",
        "android.permission.MODIFY_AUDIO_SETTINGS",
        "android.permission.READ_EXTERNAL_STORAGE",
        "android.permission.WRITE_EXTERNAL_STORAGE",
        "android.permission.CAMERA",
        "android.permission.POST_NOTIFICATIONS",
        "RECEIVE_BOOT_COMPLETED",
        "VIBRATE",
        "WAKE_LOCK"
      ],
      useNextNotificationsApi: true
    },
    notification: {
      icon: "./assets/chatworld_icon.png",
      color: "#7209b7",
      androidMode: "default",
      androidCollapsedTitle: "ChatWorld"
    },
    web: {
      favicon: "./assets/chatworld_icon.png"
    },
    extra: {
      eas: {
        projectId: "b7990005-671f-44a9-9496-3131da345a83"
      },
      EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
      EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
    },
    plugins: [
      "expo-router",
      [
        "expo-build-properties",
        {
          android: {
            compileSdkVersion: 35,
            targetSdkVersion: 34,
            minSdkVersion: 24
          },
          ios: {
            deploymentTarget: "15.1"
          }
        }
      ],
      [
        "expo-notifications",
        {
          icon: "./assets/chatworld_icon.png",
          color: "#7209b7",
          defaultChannel: "default",
          sounds: ["./assets/notification.wav"]
        }
      ],
      "expo-av",
      "expo-sensors",
      "expo-image-picker",
      "expo-font"
    ]
  }
};
