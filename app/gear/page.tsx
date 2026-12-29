import Image from 'next/image';

import { MEDIA_QUERIES } from '@/lib/breakpoints';
import { buildMetadata } from '@/lib/seo';

import gear from '../../public/static/images/gear.jpeg';

export const metadata = buildMetadata({
  title: 'Gear | Serhii Shramko',
  description:
    'Explore my coding setup: MacBook Pro M3, PhpStorm IDE, headphones, and essential apps. Hardware and software I use daily for development and productivity.',
  path: '/gear',
  keywords: `
          gear for coding,
          software for coding,
          IDE,
          PhpStorm`,
});

export default function GearPage() {
  return (
    <section className="mx-auto mb-8 flex w-full max-w-3xl flex-col items-start justify-center">
      <h1 className="mb-4 text-3xl font-bold tracking-tight text-black md:text-5xl dark:text-white">
        My Gear
      </h1>
      <p className="mt-2 mb-8 text-gray-700 dark:text-gray-300">
        Here is what gear I am currently using for coding and life.
      </p>

      <div className="mb-8 flex w-full">
        <Image
          className="rounded-lg"
          alt="Serhii Shramko is sitting at a table in front of a computer and coding"
          src={gear}
          width={1000}
          height={667}
          sizes={`${MEDIA_QUERIES.md} 768px, 100vw`}
          preload
          fetchPriority="high"
        />
      </div>
      <div className="prose w-full dark:prose-dark">
        <h2 id="computer-office">Computer</h2>
        <ul>
          <li>14&quot; MacBook Pro M3 Max</li>
          <li>27&quot; Apple Studio Display</li>
          <li>Keychron K3 Max</li>
          <li>SteelSeries Rival Wireless 3</li>
        </ul>
        <h2 id="coding">Coding</h2>
        <ul>
          <li>
            Editor:&ensp;
            <a
              href="https://www.jetbrains.com/ru-ru/phpstorm/"
              rel="noopener"
              target="_blank"
            >
              PhpStorm
            </a>
          </li>
          <li>Theme: Darcula</li>
          <li>
            Terminal: MacOS Terminal +&ensp;
            <a href="https://ohmyz.sh/" rel="noopener" target="_blank">
              Oh My Zsh
            </a>
          </li>
        </ul>
        <h2 id="audio-video">Audio</h2>
        <ul>
          <li>Sony WH-1000XM4 🎧</li>
          <li>AirPods Pro 2</li>
        </ul>
        <h2 id="software">Software</h2>
        <ul>
          <li>
            <a
              href="https://preply.com/en/invite/OTc2NzkwOQ==?id=1733275008.074286"
              target="_blank"
              rel="noopener"
            >
              Preply
            </a>
          </li>
          <li>Raycast</li>
          <li>1Password</li>
          <li>Claude AI</li>
          <li>ChatGPT</li>
          <li>Perplexity.AI</li>
          <li>Spotify</li>
          <li>CleanShot X</li>
          <li>Grammarly</li>
          <li>Magnet</li>
        </ul>
        <h2 id="other">Other</h2>
        <ul>
          <li>
            <s>Golf GTI</s>
          </li>
          <li>BMW 428 XDrive&ensp;🚗💨</li>
          <li>Apple iPhone 13 Pro</li>
          <li>Apple Watch 8th</li>
          <li>Kindle 2022</li>
        </ul>
      </div>
    </section>
  );
}
