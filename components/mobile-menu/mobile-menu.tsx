'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

import { CrossIcon, MenuIcon } from '@/components/mobile-menu/icons';
import { Routes } from '@/lib/routes';

import styles from '../../styles/mobile-menu.module.css';

const MENU_LINKS = [
  { href: Routes.Home(), text: 'Home' },
  { href: Routes.About(), text: 'About' },
  { href: Routes.Blog(), text: 'Blog' },
  { href: Routes.Dashboard(), text: 'Dashboard' },
  { href: Routes.Snippets(), text: 'Snippets' },
  { href: Routes.Bookmarks(), text: 'Bookmarks' },
];

const ITEM_CLASS =
  'border-b border-gray-200 text-sm font-semibold text-gray-900 dark:border-gray-800 dark:text-gray-100';

export function MobileMenu() {
  const pathname = usePathname();
  // The menu belongs to the page it was opened on, so a navigation closes it.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  // Forgotten as soon as that page is left, or coming back would reopen it.
  if (openedOn !== null && openedOn !== pathname) setOpenedOn(null);
  const isMenuOpen = openedOn === pathname;

  useEffect(() => {
    if (!isMenuOpen) return;

    document.body.style.overflow = 'hidden';

    return function cleanup() {
      document.body.style.overflow = '';
    };
  }, [isMenuOpen]);

  function handleMenuClick() {
    setOpenedOn(isMenuOpen ? null : pathname);
  }

  function handleLinkClick(href: string) {
    // A link to the current page leaves the pathname as it is.
    if (href === pathname) setOpenedOn(null);
  }

  return (
    <>
      <button
        className={clsx(styles.burger, 'visible md:hidden')}
        aria-label="Toggle menu"
        type="button"
        onClick={handleMenuClick}
      >
        <MenuIcon dataHide={isMenuOpen} />
        <CrossIcon dataHide={!isMenuOpen} />
      </button>
      {isMenuOpen && (
        <ul
          className={clsx(
            styles.menu,
            styles.menuRendered,
            'flex flex-col absolute bg-gray-100 dark:bg-gray-900',
          )}
        >
          {MENU_LINKS.map(({ href, text }) => (
            <li key={href} className={ITEM_CLASS}>
              <Link
                href={href}
                className="flex w-auto pb-4"
                onClick={() => handleLinkClick(href)}
              >
                {text}
              </Link>
            </li>
          ))}
          <li className={ITEM_CLASS}>
            <Link
              href={Routes.Resume()}
              // A Link in view is prefetched as a page, and this one is a file.
              prefetch={false}
              download
              className="flex w-auto pb-4"
              title="PDF document. Serhii Shramko - Resume. 105 KB"
            >
              Resume
            </Link>
          </li>
        </ul>
      )}
    </>
  );
}
