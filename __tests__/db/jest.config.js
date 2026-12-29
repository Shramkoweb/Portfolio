import baseConfig from '../../jest.config.js';

// The database suite: the real Prisma client against a throwaway Postgres
// container (global-setup.js). Separate from the default suite, which stays
// fast and needs no Docker.
/** @type {import('jest').Config} */
export default {
  clearMocks: true,
  rootDir: '../..',
  testMatch: ['<rootDir>/__tests__/db/*.test.ts'],
  testEnvironment: 'node',
  moduleNameMapper: baseConfig.moduleNameMapper,
  // Not babel-jest: the generated Prisma client reads import.meta.url, which
  // only SWC rewrites for CommonJS.
  transform: {
    '^.+\\.(js|mjs|ts|tsx)$': ['next/dist/build/swc/jest-transformer', {}],
  },
  // Prisma loads its query compiler as an ES module, which Jest cannot
  // require untransformed.
  transformIgnorePatterns: ['/node_modules/(?!.*/query_compiler_)'],
  globalSetup: '<rootDir>/__tests__/db/global-setup.js',
  globalTeardown: '<rootDir>/__tests__/db/global-teardown.js',
};
