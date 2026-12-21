/** @type {import('jest').Config} */
const config = {
  testEnvironment: 'jest-fixed-jsdom',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.{ts,tsx}', '**/*.test.{ts,tsx}'],
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: {
          jsx: 'react-jsx',
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
          module: 'CommonJS',
          moduleResolution: 'node',
        },
      },
    ],
    '^.+\\.m?js$': [
      'ts-jest',
      {
        tsconfig: {
          allowJs: true,
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
          module: 'CommonJS',
          moduleResolution: 'node',
        },
      },
    ],
  },
  transformIgnorePatterns: [
    'node_modules/(?!(@rjsf/mui/lib|@x0k/json-schema-merge|msw|@mswjs|@open-draft|until-async|rettime|headers-polyfill|outvariant|is-node-process|strict-event-emitter)/)',
  ],
  moduleNameMapper: {
    '^@rjsf/mui$': '<rootDir>/node_modules/@rjsf/mui/lib/index.js',
    '^@app/(.*)$': '<rootDir>/src/app/$1',
    '^@features/(.*)$': '<rootDir>/src/features/$1',
    '^@shared/(.*)$': '<rootDir>/src/shared/$1',
    '^@mocks/(.*)$': '<rootDir>/src/mocks/$1',
    '^@styles/(.*)$': '<rootDir>/src/styles/$1',
    '^@test/(.*)$': '<rootDir>/src/test/$1',
    '\\.(scss|css|sass)$': '<rootDir>/src/test/__mocks__/styleMock.ts',
  },
  setupFilesAfterEnv: ['<rootDir>/src/test/setupTests.ts'],
  testTimeout: 15000,
  clearMocks: true,
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/main.tsx',
    '!src/vite-env.d.ts',
    '!src/test/**',
    '!src/mocks/browser.ts',
  ],
};

module.exports = config;
