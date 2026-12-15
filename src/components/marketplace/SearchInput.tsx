import { Search, X } from 'lucide-react';
import { Input } from '@/src/components/ui';

export interface SearchInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search by skill title or mentor name...',
  ariaLabel = 'Search marketplace offers',
  className,
}: SearchInputProps) {
  return (
    <Input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
      rightAdornment={
        value.length > 0 ? (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search query"
            className="inline-flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : undefined
      }
      className={className}
    />
  );
}
