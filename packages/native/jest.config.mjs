import { createRequire } from 'node:module';
import preset from '@react-native/jest-preset';

const require = createRequire(import.meta.url);
const fromPreset = createRequire(require.resolve('@react-native/jest-preset'));

export default {
  ...preset,
  testMatch: ['<rootDir>/tests/**/*.test.jsx'],
  transform: {
    '^.+\\.(?:js|jsx|ts|tsx)$': [
      fromPreset.resolve('babel-jest'),
      { presets: [require.resolve('@react-native/babel-preset')], babelrc: false, configFile: false },
    ],
    ...preset.transform,
  },
  transformIgnorePatterns: ['node_modules/(?!\\.pnpm/|react-native/|@react-native/|@testing-library/react-native/)'],
};
