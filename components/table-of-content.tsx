'use client';

import { ChevronRight } from 'lucide-react';
import { useState } from 'react';

import type { Heading } from '@/lib/scripts/collect-headings';

interface TableOfContentProps {
  headings: Heading[];
}

export function TableOfContent(props: TableOfContentProps) {
  const { headings } = props;
  const [isOpen, setIsOpen] = useState(false);
  if (!headings.length) return null;

  return (
    <nav aria-label="Table of contents">
      <button
        type="button"
        className="flex items-center gap-2 text-base font-semibold text-gray-700 transition-colors duration-200 ease-out-expo hover:text-gray-900 dark:text-gray-200 dark:hover:text-white"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-controls="toc-list"
      >
        <span>Table of Contents</span>
        <ChevronRight
          aria-hidden="true"
          className={`h-4 w-4 transition-transform duration-200 ease-out-expo ${isOpen ? 'rotate-90' : ''}`}
        />
      </button>
      <ul
        id="toc-list"
        className={`pl-0 transition-[max-height,opacity] duration-200 ease-out-expo ${isOpen ? 'max-h-[60vh] overflow-y-auto' : 'max-h-0 overflow-hidden'}`}
        style={{ opacity: isOpen ? 1 : 0 }}
        inert={!isOpen}
      >
        {headings.map((heading) => (
          <li
            key={heading.id}
            style={{ paddingLeft: `${(heading.level - 1) * 1.25}rem` }}
          >
            <a
              href={`#${heading.id}`}
              className="block py-1 text-sm text-gray-700 underline decoration-gray-300 decoration-1 underline-offset-[3px] transition-[text-decoration-color] duration-150 ease-out-expo hover:decoration-gray-500 dark:text-gray-300 dark:decoration-gray-600 dark:hover:decoration-gray-400"
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
