import { ArrowUpDown, ChevronDown, RotateCcw } from 'lucide-react';
import { Button } from '@/src/components/ui';
import { SearchInput } from './SearchInput';
import {
  MARKETPLACE_CATEGORIES,
  MARKETPLACE_LEVELS,
  MARKETPLACE_SORT_OPTIONS,
  type MarketplaceCategoryFilter,
  type MarketplaceLevelFilter,
  type MarketplaceSortOption,
} from '@/src/services/marketplaceService';
import { cn } from '@/src/utils/cn';
import { designTokens } from '@/src/styles/tokens';

export interface MarketplaceFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: MarketplaceCategoryFilter;
  onCategoryChange: (category: MarketplaceCategoryFilter) => void;
  selectedLevel: MarketplaceLevelFilter;
  onLevelChange: (level: MarketplaceLevelFilter) => void;
  sortBy: MarketplaceSortOption;
  onSortChange: (sort: MarketplaceSortOption) => void;
  categoryCounts: Map<MarketplaceCategoryFilter, number>;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  resultCount: number;
  totalCount: number;
}

export function MarketplaceFilters({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedLevel,
  onLevelChange,
  sortBy,
  onSortChange,
  categoryCounts,
  hasActiveFilters,
  onResetFilters,
  resultCount,
  totalCount,
}: MarketplaceFiltersProps) {
  return (
    <section
      aria-label="Search and filter marketplace offers"
      className="space-y-3 rounded-lg border border-zinc-200/90 bg-white p-3.5 sm:p-4"
    >
      {/* Row 1: Search, Level Filter, Sort Control */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 sm:gap-3">
        <div className="flex-1 min-w-0">
          <SearchInput value={searchQuery} onChange={onSearchChange} />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
          {/* Skill-level segmented filter */}
          <div
            role="group"
            aria-label="Filter by skill level"
            className="inline-flex items-center rounded-md border border-zinc-200/90 bg-zinc-100/75 p-0.5 overflow-x-auto max-w-full"
          >
            {MARKETPLACE_LEVELS.map((level) => {
              const isActive = selectedLevel === level;
              return (
                <button
                  key={level}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onLevelChange(level)}
                  className={cn(
                    'h-8 px-2.5 rounded-[5px] text-xs font-medium whitespace-nowrap shrink-0 transition-[background-color,color,box-shadow] duration-150 cursor-pointer',
                    designTokens.focus.ringClass,
                    isActive
                      ? 'bg-white text-zinc-950 shadow-[var(--ss-shadow-xs)]'
                      : 'text-zinc-600 hover:text-zinc-950',
                  )}
                >
                  {level === 'All' ? 'All Levels' : level}
                </button>
              );
            })}
          </div>

          {/* Sort selector with custom chevron */}
          <div className="relative inline-flex items-center w-full sm:w-auto">
            <ArrowUpDown
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-400"
              aria-hidden="true"
            />
            <select
              aria-label="Sort skill offers"
              value={sortBy}
              onChange={(event) => onSortChange(event.target.value as MarketplaceSortOption)}
              className={cn(
                'appearance-none h-9 w-full sm:w-auto rounded-md border border-zinc-200/95 bg-white pl-8 pr-8 text-xs font-medium text-zinc-800',
                'hover:border-zinc-300 transition-[border-color,box-shadow] duration-150 cursor-pointer',
                'focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15',
              )}
            >
              {MARKETPLACE_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  Sort: {option.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-zinc-400"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Row 2: Category filter bar + live count & reset */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-zinc-100">
        <div
          role="tablist"
          aria-label="Filter by skill category"
          className="flex items-center gap-1 overflow-x-auto pb-0.5"
        >
          {MARKETPLACE_CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;
            const count = categoryCounts.get(category) ?? 0;

            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onCategoryChange(category)}
                className={cn(
                  'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-[background-color,color,box-shadow] duration-150 cursor-pointer',
                  designTokens.focus.ringClass,
                  isActive
                    ? 'bg-zinc-900 text-white shadow-[var(--ss-shadow-xs)]'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950',
                )}
              >
                <span>{category}</span>
                <span
                  className={cn(
                    'font-mono text-[11px] tabular-nums',
                    isActive ? 'text-zinc-300' : 'text-zinc-400',
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
          <span className="font-mono text-[11px] text-zinc-500 tabular-nums whitespace-nowrap">
            Showing {resultCount} of {totalCount}
          </span>
          {hasActiveFilters ? (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw className="h-3 w-3" />}
              onClick={onResetFilters}
              className="h-7 px-2 text-xs text-zinc-600"
            >
              Reset
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
