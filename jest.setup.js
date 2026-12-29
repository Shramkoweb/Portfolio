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

let consoleMessages = [];
for (const method of ['error', 'warn']) {
  console[method] = (...args) => {
    consoleMessages.push(`console.${method}: ${format(...args)}`);
  };
}

function registerUnmountBeforeConsoleCheck() {
  if (typeof window !== 'undefined') require('@testing-library/react');
}
registerUnmountBeforeConsoleCheck();

afterEach(() => {
  const messages = consoleMessages;
  consoleMessages = [];
  if (messages.length) throw new Error(messages.join('\n\n'));
});
