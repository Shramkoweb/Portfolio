export default function globalTeardown() {
  globalThis.stopDatabase();
}
