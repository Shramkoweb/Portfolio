'use client';

import { type ComponentProps, useEffect, useRef } from 'react';

type LoopingVideoProps = Pick<
  ComponentProps<'video'>,
  'aria-label' | 'children' | 'className'
> & {
  src: string;
  poster: string;
  width: number;
  height: number;
};

/**
 * A silent clip that plays like an animated image. It starts, and is
 * downloaded, only once it scrolls into view, and stays on its poster for
 * visitors who ask for reduced motion. `controls` lets everyone pause it.
 */
export function LoopingVideo({ src, children, ...props }: LoopingVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  // `autoPlay` would ignore both the viewport and the motion preference.
  useEffect(() => {
    const video = ref.current;
    if (
      !video ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      // Once: scrolling back must not restart what the visitor paused.
      observer.disconnect();
      // Refused in some power-saving modes; the poster and controls remain.
      video.play().catch(() => {});
    });
    observer.observe(video);

    return () => observer.disconnect();
  }, []);

  return (
    <video ref={ref} controls loop muted playsInline preload="none" {...props}>
      <source src={src} type="video/mp4" />
      {children}
    </video>
  );
}
