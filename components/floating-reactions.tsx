import { Beer, Heart, Trophy } from 'lucide-react';
import { useState } from 'react';
import useSWR, { mutate } from 'swr';

import { fetcher } from '@/lib/fetcher';
import { playSound } from '@/lib/sound';
import type { ReactionsResponse, ReactionType } from '@/lib/types';

const REACTIONS = [
  {
    type: 'heart' as const,
    icon: Heart,
    label: 'Love it',
    color: 'text-rose-500',
    bgColor: 'bg-rose-500',
  },
  {
    type: 'beer' as const,
    icon: Beer,
    label: 'Cheers',
    color: 'text-amber-500',
    bgColor: 'bg-amber-500',
  },
  {
    type: 'trophy' as const,
    icon: Trophy,
    label: 'Champion',
    color: 'text-yellow-500',
    bgColor: 'bg-yellow-500',
  },
];

interface FloatingReactionsProps {
  slug: string;
}

export function FloatingReactions(props: FloatingReactionsProps) {
  const { slug } = props;
  const cacheKey = `/api/reactions/${slug}`;
  const { data } = useSWR<ReactionsResponse>(cacheKey, fetcher);
  const [animating, setAnimating] = useState<ReactionType | null>(null);

  const handleReaction = async (type: ReactionType) => {
    playSound('pop');
    setAnimating(type);
    setTimeout(() => setAnimating(null), 400);

    void mutate(
      cacheKey,
      (current: ReactionsResponse | undefined) => {
        if (!current) return current;
        return {
          reactions: {
            ...current.reactions,
            [type]: (current.reactions[type] ?? 0) + 1,
          },
        };
      },
      false,
    );

    try {
      const response = await fetch(cacheKey, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });

      if (response.ok) {
        const newData = await response.json();
        void mutate(cacheKey, newData, false);
      } else {
        void mutate(cacheKey);
      }
    } catch {
      void mutate(cacheKey);
    }
  };

  return (
    <>
      {REACTIONS.map(({ type, icon: Icon, label, color, bgColor }) => {
        const count = data?.reactions?.[type] ?? 0;
        const shownCount = count > 99 ? '99+' : count;
        const isAnimating = animating === type;

        return (
          <li key={type}>
            <button
              type="button"
              onClick={() => handleReaction(type)}
              className="group relative flex h-[44px] w-[44px] cursor-pointer items-center justify-center transition-transform duration-200 ease-out-expo hover:scale-110 active:scale-[0.97]"
              aria-label={`${label}${count > 0 ? `, ${shownCount} reaction${count !== 1 ? 's' : ''}` : ''}`}
            >
              {isAnimating && (
                <>
                  <span
                    className={`absolute h-2 w-2 rounded-full ${bgColor} animate-burst-1`}
                  />
                  <span
                    className={`absolute h-2 w-2 rounded-full ${bgColor} animate-burst-2`}
                  />
                  <span
                    className={`absolute h-1.5 w-1.5 rounded-full ${bgColor} animate-burst-3`}
                  />
                  <span
                    className={`absolute h-1.5 w-1.5 rounded-full ${bgColor} animate-burst-4`}
                  />
                  <span
                    className={`absolute h-1 w-1 rounded-full ${bgColor} animate-burst-5`}
                  />
                  <span
                    className={`absolute h-1 w-1 rounded-full ${bgColor} animate-burst-6`}
                  />
                </>
              )}
              {isAnimating && (
                <span
                  className={`absolute h-8 w-8 rounded-full border-2 ${color.replace('text-', 'border-')} animate-ring-burst`}
                />
              )}
              <Icon
                aria-hidden="true"
                size={24}
                strokeWidth={2}
                className={`transition-colors duration-200 ease-out-expo ${isAnimating ? `${color} scale-125` : 'text-gray-600 dark:text-gray-400'} group-hover:text-gray-900 dark:group-hover:text-gray-100`}
              />
              {count > 0 && (
                <span
                  aria-live="polite"
                  className={`absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gray-200 px-1 text-[10px] font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300 ${isAnimating ? 'animate-bounce-pop' : ''} `}
                >
                  {shownCount}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </>
  );
}
