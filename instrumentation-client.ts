const earlyEvents: (ErrorEvent | PromiseRejectionEvent)[] = [];

function queueEarlyEvent(event: ErrorEvent | PromiseRejectionEvent) {
  earlyEvents.push(event);
  startSentry();
}

function replayEarlyEvents() {
  window.removeEventListener('error', queueEarlyEvent);
  window.removeEventListener('unhandledrejection', queueEarlyEvent);

  // Sentry hooks these two handlers, so replayed events get its usual filtering and grouping.
  for (const event of earlyEvents.splice(0)) {
    if ('reason' in event) {
      window.onunhandledrejection?.(event);
    } else {
      const { message, filename, lineno, colno, error } = event;
      window.onerror?.(message, filename, lineno, colno, error);
    }
  }
}

function startSentry() {
  // An unhandled failure here would be queued as an early event and retried forever.
  import('@/lib/sentry-client').then(replayEarlyEvents, () => {});
}

window.addEventListener('error', queueEarlyEvent);
window.addEventListener('unhandledrejection', queueEarlyEvent);

if (document.readyState === 'complete') {
  startSentry();
} else {
  window.addEventListener('load', startSentry, { once: true });
}

export {};
