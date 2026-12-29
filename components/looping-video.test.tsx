import { act, render, screen } from '@testing-library/react';

import { LoopingVideo } from '@/components/looping-video';

const play = jest.fn();
const disconnect = jest.fn();
let scrollTo: (isIntersecting: boolean) => void;

function renderVideo({ reducedMotion }: { reducedMotion: boolean }) {
  window.matchMedia = jest.fn().mockReturnValue({ matches: reducedMotion });
  render(
    <LoopingVideo
      src="/demo.mp4"
      poster="/demo.webp"
      width={16}
      height={9}
      aria-label="Demo"
    />,
  );
  return screen.getByLabelText<HTMLVideoElement>('Demo');
}

describe('LoopingVideo', () => {
  beforeEach(() => {
    play.mockResolvedValue(undefined);
    window.HTMLMediaElement.prototype.play = play;
    scrollTo = () => {};
    window.IntersectionObserver = class {
      constructor(callback: IntersectionObserverCallback) {
        scrollTo = (isIntersecting) =>
          act(() =>
            callback(
              [{ isIntersecting } as IntersectionObserverEntry],
              this as unknown as IntersectionObserver,
            ),
          );
      }
      observe() {}
      disconnect = disconnect;
    } as unknown as typeof IntersectionObserver;
  });

  it('downloads and plays nothing until it is in view', () => {
    const video = renderVideo({ reducedMotion: false });

    expect(video).toHaveAttribute('preload', 'none');
    expect(video).not.toHaveAttribute('autoplay');
    scrollTo(false);
    expect(play).not.toHaveBeenCalled();

    scrollTo(true);
    expect(play).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalled();
  });

  it('stays on the poster for reduced motion', () => {
    const video = renderVideo({ reducedMotion: true });

    scrollTo(true);

    expect(play).not.toHaveBeenCalled();
    expect(video).toHaveAttribute('poster', '/demo.webp');
  });

  it('can be paused', () => {
    expect(renderVideo({ reducedMotion: false })).toHaveAttribute('controls');
  });
});
