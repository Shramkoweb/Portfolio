/** @jest-environment node */
const mockAdapter = jest.fn();
const mockClient = jest.fn();

jest.mock('@prisma/adapter-pg', () => ({
  PrismaPg: function PrismaPg(config: unknown) {
    mockAdapter(config);
  },
}));
jest.mock('../generated/client', () => ({
  PrismaClient: function PrismaClient() {
    mockClient();
  },
}));

function load() {
  let client: unknown;
  jest.isolateModules(() => {
    client = require('@/lib/prisma').default;
  });
  return client;
}

afterEach(() => {
  delete (globalThis as { prisma?: unknown }).prisma;
});

it('bounds connecting and querying', () => {
  load();

  const config = mockAdapter.mock.calls[0][0];
  expect(config.connectionTimeoutMillis).toBeGreaterThan(0);
  expect(config.query_timeout).toBeGreaterThan(0);
});

it('keeps one client, and so one pool, across hot reloads', () => {
  expect(load()).toBe(load());
  expect(mockClient).toHaveBeenCalledTimes(1);
});
