const earlyEvents: (ErrorEvent | PromiseRejectionEvent)[] = [];

function queueEarlyEvent(event: ErrorEvent | PromiseRejectionEvent) {
  earlyEvents.push(event);
  startSentry();
}

function replayEarlyEvents() {
  window.removeEventListener('error', queueEarlyEvent);
  window.removeEventListener('unhandledrejection', queueEarlyEvent);

  for (const event of earlyEvents.splice(0)) {
    if ('reason' in event) {
      window.onunhandledrejection?.(event);
    } else {
      const { message, filename, lineno, colno, error } = event;
      window.onerror?.(message, filename, lineno, colno, error);
    }
  }
}

function preventFailedImportFromRequeueingItself() {}

function startSentry() {
  import('@/lib/sentry-client').then(
    replayEarlyEvents,
    preventFailedImportFromRequeueingItself,
  );
}

window.addEventListener('error', queueEarlyEvent);
window.addEventListener('unhandledrejection', queueEarlyEvent);

if (document.readyState === 'complete') {
  startSentry();
} else {
  window.addEventListener('load', startSentry, { once: true });
}
