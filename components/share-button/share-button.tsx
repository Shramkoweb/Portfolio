import type { PropsWithChildren } from 'react';

interface ShareButtonProps {
  onClick: () => void;
  ariaLabel: string;
}

export function ShareButton(props: PropsWithChildren<ShareButtonProps>) {
  const { children, onClick, ariaLabel } = props;

  const handleButtonClick = () => {
    onClick();
  };

  return (
    <button
      className="flex h-[44px] w-[44px] cursor-pointer items-center justify-center text-gray-600 transition-[color,transform] duration-200 ease-out-expo hover:scale-110 hover:text-gray-900 active:scale-[0.97] dark:text-gray-400 dark:hover:text-gray-100"
      onClick={handleButtonClick}
      type="button"
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}
