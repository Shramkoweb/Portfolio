'use client';

import { MoonStar, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';

import { playSound } from '@/lib/sound';

enum Theme {
  light = 'light',
  dark = 'dark',
}
export function ThemeChanger() {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = mounted && resolvedTheme === Theme.dark;

  const handleClick = () => {
    const next = resolvedTheme === Theme.dark ? Theme.light : Theme.dark;
    playSound(next === Theme.dark ? 'lights-off' : 'lights-on');
    setTheme(next);
  };

  return (
    <button
      aria-label={`Switch to ${isDark ? Theme.light : Theme.dark} mode`}
      aria-pressed={isDark}
      type="button"
      className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:scale-105 text-gray-800 dark:text-gray-200 transition-transform duration-200 ease-out-expo active:scale-[0.97]"
      onClick={handleClick}
    >
      {mounted ? (
        resolvedTheme === Theme.dark ? (
          <MoonStar size={24} aria-hidden="true" />
        ) : (
          <Sun size={24} aria-hidden="true" />
        )
      ) : (
        <span className="inline-block h-6 w-6" />
      )}
    </button>
  );
}
