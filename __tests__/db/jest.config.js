import baseConfig from '../../jest.config.js';

/** @type {import('jest').Config} */
export default {
  clearMocks: true,
  rootDir: '../..',
  testMatch: ['<rootDir>/__tests__/db/*.test.ts'],
  testEnvironment: 'node',
  moduleNameMapper: baseConfig.moduleNameMapper,
  transform: {
    '^.+\\.(js|mjs|ts|tsx)$': ['next/dist/build/swc/jest-transformer', {}],
  },
  transformIgnorePatterns: ['/node_modules/(?!.*/query_compiler_)'],
  globalSetup: '<rootDir>/__tests__/db/global-setup.js',
  globalTeardown: '<rootDir>/__tests__/db/global-teardown.js',
};
