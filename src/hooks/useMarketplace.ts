import { useCallback, useMemo, useState } from 'react';
import { useApp } from '@/src/context/AppContext';
import {
  buildMarketplaceCatalog,
  filterAndSortMarketplaceItems,
  MARKETPLACE_CATEGORIES,
  type MarketplaceCategoryFilter,
  type MarketplaceLevelFilter,
  type MarketplaceSortOption,
} from '@/src/services/marketplaceService';

export function useMarketplace() {
  const { state, activeUser } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<MarketplaceCategoryFilter>('All');
  const [selectedLevel, setSelectedLevel] = useState<MarketplaceLevelFilter>('All');
  const [sortBy, setSortBy] = useState<MarketplaceSortOption>('default');

  const allItems = useMemo(
    () => buildMarketplaceCatalog(state.data, activeUser.id),
    [activeUser.id, state.data],
  );

  const filteredItems = useMemo(
    () =>
      filterAndSortMarketplaceItems(allItems, {
        searchQuery,
        category: selectedCategory,
        level: selectedLevel,
        sortBy,
      }),
    [allItems, searchQuery, selectedCategory, selectedLevel, sortBy],
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<MarketplaceCategoryFilter, number>();
    counts.set('All', allItems.length);
    for (const category of MARKETPLACE_CATEGORIES) {
      if (category !== 'All') {
        counts.set(
          category,
          allItems.filter((item) => item.offer.category === category).length,
        );
      }
    }
    return counts;
  }, [allItems]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchQuery.trim().length > 0) count += 1;
    if (selectedCategory !== 'All') count += 1;
    if (selectedLevel !== 'All') count += 1;
    if (sortBy !== 'default') count += 1;
    return count;
  }, [searchQuery, selectedCategory, selectedLevel, sortBy]);

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedLevel('All');
    setSortBy('default');
  }, []);

  const availableOffersCount = useMemo(
    () => allItems.filter((item) => !item.isFullyBooked).length,
    [allItems],
  );

  const fullyBookedCount = useMemo(
    () => allItems.filter((item) => item.isFullyBooked).length,
    [allItems],
  );

  return {
    activeUser,
    allItems,
    filteredItems,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    selectedLevel,
    setSelectedLevel,
    sortBy,
    setSortBy,
    categoryCounts,
    activeFilterCount,
    hasActiveFilters: activeFilterCount > 0,
    resetFilters,
    totalOffersCount: allItems.length,
    availableOffersCount,
    fullyBookedCount,
  };
}
