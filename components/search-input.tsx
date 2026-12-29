import { Search } from 'lucide-react';

interface SearchInputProps {
  onChange: (value: string) => void;
  placeholder?: string;
  /** Omit to leave the input uncontrolled. */
  value?: string;
}

function SearchInput(props: SearchInputProps) {
  const { onChange, placeholder = 'Search articles', value } = props;
  return (
    <div className="relative mb-4 w-full">
      <input
        aria-label={placeholder}
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="block w-full rounded-lg border border-gray-200 bg-white px-4 py-2 pr-10 text-gray-900 transition-[border-color] duration-150 ease-out-expo dark:border-gray-800 dark:bg-gray-800 dark:text-gray-100"
      />
      <Search
        aria-hidden="true"
        className="absolute top-3 right-3 h-5 w-5 text-gray-400 dark:text-gray-300"
      />
    </div>
  );
}

export { SearchInput };
