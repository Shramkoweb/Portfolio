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

function keepPosterWhenPlaybackIsRefused() {}

export function LoopingVideo({ src, children, ...props }: LoopingVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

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
      observer.disconnect();
      video.play().catch(keepPosterWhenPlaybackIsRefused);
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
