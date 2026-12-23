const mockSentryLoaded = jest.fn();

jest.mock('@/lib/sentry-client', () => {
  mockSentryLoaded();
  return {};
});

const flush = () => new Promise((resolve) => setTimeout(resolve));

const rejection = (reason: unknown) =>
  Object.assign(new Event('unhandledrejection'), { reason });

const errorEvent = (message: string) =>
  new ErrorEvent('error', {
    message,
    filename: 'https://shramko.dev/app.js',
    lineno: 1,
    colno: 2,
    error: new Error(message),
  });

describe('instrumentation-client', () => {
  let readyState: DocumentReadyState;
  let listeners: [string, EventListenerOrEventListenerObject][];

  beforeEach(() => {
    jest.resetModules();
    readyState = 'loading';
    listeners = [];
    jest
      .spyOn(document, 'readyState', 'get')
      .mockImplementation(() => readyState);
    const addEventListener = window.addEventListener.bind(window);
    jest
      .spyOn(window, 'addEventListener')
      .mockImplementation((type: string, listener, options) => {
        if (listener) listeners.push([type, listener]);
        addEventListener(type, listener, options);
      });
    window.onerror = jest.fn(() => true);
    window.onunhandledrejection = jest.fn();
  });

  afterEach(() => {
    for (const [type, listener] of listeners) {
      window.removeEventListener(type, listener);
    }
    window.onerror = null;
    window.onunhandledrejection = null;
    jest.restoreAllMocks();
  });

  const start = () => import('../instrumentation-client');

  it('waits for the page to load before fetching Sentry', async () => {
    await start();
    await flush();
    expect(mockSentryLoaded).not.toHaveBeenCalled();

    window.dispatchEvent(new Event('load'));
    await flush();
    expect(mockSentryLoaded).toHaveBeenCalledTimes(1);
  });

  it('fetches Sentry immediately when the page has already loaded', async () => {
    readyState = 'complete';
    await start();
    await flush();

    expect(mockSentryLoaded).toHaveBeenCalledTimes(1);
  });

  it('fetches Sentry on an early error and replays it once', async () => {
    await start();
    const event = errorEvent('early');
    window.dispatchEvent(event);
    jest.mocked(window.onerror!).mockClear();
    await flush();

    expect(mockSentryLoaded).toHaveBeenCalledTimes(1);
    expect(window.onerror).toHaveBeenCalledTimes(1);
    expect(window.onerror).toHaveBeenCalledWith(
      'early',
      'https://shramko.dev/app.js',
      1,
      2,
      event.error,
    );

    window.dispatchEvent(new Event('load'));
    await flush();
    expect(window.onerror).toHaveBeenCalledTimes(1);
  });

  it('replays early promise rejections', async () => {
    await start();
    const event = rejection(new Error('rejected'));
    window.dispatchEvent(event);
    jest.mocked(window.onunhandledrejection!).mockClear();
    await flush();

    expect(window.onunhandledrejection).toHaveBeenCalledTimes(1);
    expect(window.onunhandledrejection).toHaveBeenCalledWith(event);
  });

  it('stops queueing once Sentry handles events itself', async () => {
    readyState = 'complete';
    await start();
    await flush();

    window.dispatchEvent(errorEvent('late'));
    await flush();

    expect(window.onerror).toHaveBeenCalledTimes(1);
  });
});
