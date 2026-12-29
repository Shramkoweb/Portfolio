import { format } from 'node:util';

import '@testing-library/jest-dom';

global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ total: 100 }),
  }),
);

beforeEach(() => {
  jest.resetAllMocks();
});

// React reports act() mistakes, bad props and hydration mismatches only on the
// console. A test that expects a message mocks the method itself.
let consoleMessages = [];
for (const method of ['error', 'warn']) {
  console[method] = (...args) => {
    consoleMessages.push(`console.${method}: ${format(...args)}`);
  };
}

// Testing Library unmounts in an afterEach of its own, registered on import.
// Loaded first, so that what an unmount logs belongs to its test.
if (typeof window !== 'undefined') require('@testing-library/react');

afterEach(() => {
  const messages = consoleMessages;
  consoleMessages = [];
  if (messages.length) throw new Error(messages.join('\n\n'));
});
