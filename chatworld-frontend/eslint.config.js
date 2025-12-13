// eslint.config.js
import globals from "globals";
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import react from "eslint-plugin-react";
import reactNative from "eslint-plugin-react-native";
// import { FlatCompat } from '@eslint/eslintrc'; // Supprimé car 'compat' n'est plus utilisé
// import path from 'path'; // Supprimé car 'compat' n'est plus utilisé
// import { fileURLToPath } from 'url'; // Supprimé car 'compat' n'est plus utilisé

// const __filename = fileURLToPath(import.meta.url); // Supprimé car 'compat' n'est plus utilisé
// const __dirname = path.dirname(__filename); // Supprimé car 'compat' n'est plus utilisé
// const compat = new FlatCompat({ // Supprimé car 'compat' n'est plus utilisé
//   baseDirectory: __dirname,
// });

export default [
    // Configuration de base pour JavaScript
    js.configs.recommended,

    // Configuration TypeScript
    ...tseslint.configs.recommended,
    {
        languageOptions: {
            parserOptions: {
                project: './tsconfig.json', // Assurez-vous que ce chemin est correct
                // tsconfigRootDir: __dirname, // __dirname n'est plus nécessaire si compat est supprimé
            },
        },
    },

    // Configuration React
    {
        files: ["**/*.{js,jsx,ts,tsx}"], // Appliquer React uniquement aux fichiers JS/JSX/TS/TSX
        plugins: {
            react,
        },
        rules: {
            ...react.configs.recommended.rules,
            "react/react-in-jsx-scope": "off", // Désactiver pour React 17+
            "react/jsx-uses-react": "off",     // Désactiver pour React 17+
        },
        settings: {
            react: {
                version: "detect", // Détecte automatiquement la version de React
            },
        },
    },

    // Configuration React Native
    {
        files: ["**/*.{js,jsx,ts,tsx}"], // Appliquer React Native uniquement aux fichiers JS/JSX/TS/TSX
        plugins: {
            "react-native": reactNative,
        },
        rules: {
            ...reactNative.configs.all.rules, // Utiliser toutes les règles recommandées de react-native
            // Désactiver les règles qui peuvent être trop strictes ou conflictuelles
            "react-native/no-inline-styles": "warn", // Avertissement au lieu d'erreur
            "react-native/no-unused-styles": "warn",
            "react-native/split-platform-components": "warn",
            // ... ajoutez d'autres désactivations si nécessaire après le premier run
        },
    },

    // Règles globales ou overrides
    {
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
                // Ajoutez d'autres variables globales si nécessaire
            }
        },
        rules: {
            // Règles générales pour tout le projet
            "no-unused-vars": "warn", // Avertissement pour les variables non utilisées
            "@typescript-eslint/no-unused-vars": "warn",
            "no-console": "warn", // Avertissement pour les console.log
        },
    },

    // Ignorer les fichiers de build ou de distribution
    {
        ignores: ["dist/*", "build/*", "android/*", "ios/*"],
    }
];
