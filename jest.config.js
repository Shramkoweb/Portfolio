/** @type {import('jest').Config} */
const config = {
  clearMocks: true,
  // Scope coverage to the logic layer. Without an explicit list Jest reports
  // only the files a test happens to import, so untested files vanish from
  // the report and the percentages read far higher than they are.
  // Presentational pages and components are deliberately out of scope: this
  // number is about logic, and folding untested JSX into it would say more
  // about rendering than about the code the tests actually exercise.
  collectCoverageFrom: [
    'lib/**/*.{ts,tsx}',
    'app/api/**/*.{ts,tsx}',
    'middleware.ts',
    '!**/*.d.ts',
    '!**/*.test.{ts,tsx}',
  ],
  coverageDirectory: 'coverage',
  coverageProvider: 'v8',
  // Just under what the suite reaches, so untested logic fails the run. Only
  // runs with --coverage (`pnpm test:ci`) check it: a single file never could.
  coverageThreshold: {
    global: {
      statements: 98,
      branches: 96,
      functions: 93,
      lines: 98,
    },
  },
  moduleNameMapper: {
    '^@/app/(.*)$': '<rootDir>/app/$1',
    '^@/components/(.*)$': '<rootDir>/components/$1',
    '^@/lib/(.*)$': '<rootDir>/lib/$1',
    '\\.(css)$': '<rootDir>/__mocks__/styleMock.js',
  },
  testPathIgnorePatterns: [
    '/node_modules/',
    '/.next/',
    '/.next-visual/',
    // Needs Docker: `pnpm test:db`.
    '/__tests__/db/',
    '/__tests__/helpers/',
    '/tests/',
  ],
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': [
      'babel-jest',
      {
        presets: [
          [
            'next/babel',
            {
              'preset-react': {
                runtime: 'automatic',
              },
            },
          ],
        ],
      },
    ],
  },
  transformIgnorePatterns: [
    '/node_modules/',
    '^.+\\.module\\.(css|sass|scss)$',
  ],
};

export default config;
