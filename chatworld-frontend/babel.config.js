// babel.config.js
// Ce fichier est maintenant au format ES Module (ESM)
// grâce à "type": "module" dans package.json

export default function(api) {
  api.cache(true); // Active la mise en cache de la configuration Babel
  return {
    presets: ['babel-preset-expo'], // Utilise le preset Babel pour Expo
    plugins: ['react-native-reanimated/plugin'], // Votre plugin Reanimated
  };
};
