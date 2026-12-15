import { useEffect, useMemo, useState } from 'react';
import { Compass } from 'lucide-react';
import { Button, LoadingState, PageHeader } from '@/src/components/ui';
import {
  BookingDialog,
  EmptyState,
  MarketplaceFilters,
  SkillCard,
} from '@/src/components/marketplace';
import { useApp } from '@/src/context/AppContext';
import { useMarketplace } from '@/src/hooks/useMarketplace';

export function MarketplacePage() {
  const { activeUser, isHydrating } = useApp();
  const {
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
    hasActiveFilters,
    resetFilters,
    totalOffersCount,
    availableOffersCount,
    fullyBookedCount,
  } = useMarketplace();

  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedOfferId(null);
  }, [activeUser.id]);

  const selectedItem = useMemo(
    () =>
      selectedOfferId
        ? (allItems.find((item) => item.offer.id === selectedOfferId) ?? null)
        : null,
    [allItems, selectedOfferId],
  );

  if (isHydrating) {
    return (
      <div className="space-y-6">
        <LoadingState rows={4} label="Loading marketplace catalog" />
      </div>
    );
  }

  return (
    <div className="space-y-6 ss-animate-page">
      <PageHeader
        title="Marketplace"
        description="Discover peer-taught 30 and 60 minute skill sessions across PW IOI (NOIDA) and book open slots using your time credits."
        meta={
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono tabular-nums">
            <span>{totalOffersCount} active offers</span>
            <span aria-hidden="true" className="text-zinc-300">
              ·
            </span>
            <span>{availableOffersCount} available now</span>
            <span aria-hidden="true" className="text-zinc-300">
              ·
            </span>
            <span>{fullyBookedCount} fully booked</span>
          </div>
        }
      />

      <MarketplaceFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        selectedLevel={selectedLevel}
        onLevelChange={setSelectedLevel}
        sortBy={sortBy}
        onSortChange={setSortBy}
        categoryCounts={categoryCounts}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
        resultCount={filteredItems.length}
        totalCount={totalOffersCount}
      />

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-4 w-4" />}
          title="No matching skill offers"
          description="No peer offers match your current search query and filter selection. Try broadening your criteria or resetting filters."
          action={
            hasActiveFilters ? (
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                Reset all filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <section aria-label="Skill offers catalog">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
            {filteredItems.map((item) => (
              <SkillCard
                key={item.offer.id}
                item={item}
                onInspect={(selected) => setSelectedOfferId(selected.offer.id)}
              />
            ))}
          </div>
        </section>
      )}

      <BookingDialog
        item={selectedItem}
        onClose={() => setSelectedOfferId(null)}
      />
    </div>
  );
}
