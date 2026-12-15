import type { NavigationRouteId, PersistedAppState } from '@/src/types';
import { createSeedData } from '@/src/data/seedData';
import {
  isValidNavigationRoute,
  isValidPersistedState,
  validateSkillOffers,
} from '@/src/utils/validators';

export const STORAGE_KEY = 'skillswap_app_state_v1';
export const STORAGE_SCHEMA_VERSION = 4;

export interface StorageLoadResult {
  state: PersistedAppState;
  wasRecoveredFromMalformedData: boolean;
  wasSeededOnFirstLaunch: boolean;
  wasMigrated: boolean;
}

function buildFreshSeedState(): PersistedAppState {
  const nowIso = new Date().toISOString();
  const data = createSeedData();
  const defaultUserId = data.users[0]?.id ?? 'usr_vansh';

  return {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    seededAt: nowIso,
    lastUpdatedAt: nowIso,
    activeUserId: defaultUserId,
    activeRoute: 'overview',
    data: {
      ...data,
      skillOffers: validateSkillOffers(data.skillOffers),
    },
  };
}

function tryMigrateFromPreviousVersion(rawParsed: unknown): PersistedAppState | null {
  if (typeof rawParsed !== 'object' || rawParsed === null || Array.isArray(rawParsed)) {
    return null;
  }
  const record = rawParsed as Record<string, unknown>;
  if (
    record.schemaVersion !== 1 &&
    record.schemaVersion !== 2 &&
    record.schemaVersion !== 3
  ) {
    return null;
  }

  const fresh = buildFreshSeedState();
  const prevUserId =
    typeof record.activeUserId === 'string' &&
    fresh.data.users.some((u) => u.id === record.activeUserId)
      ? record.activeUserId
      : fresh.activeUserId;

  const prevRoute: NavigationRouteId = isValidNavigationRoute(record.activeRoute)
    ? record.activeRoute
    : fresh.activeRoute;

  // Preserve notification read flags from v1 if present
  let notifications = fresh.data.notifications;
  const prevData = record.data;
  if (typeof prevData === 'object' && prevData !== null && !Array.isArray(prevData)) {
    const prevNotifications = (prevData as Record<string, unknown>).notifications;
    if (Array.isArray(prevNotifications)) {
      const readById = new Map<string, boolean>();
      for (const item of prevNotifications) {
        if (
          typeof item === 'object' &&
          item !== null &&
          typeof (item as Record<string, unknown>).id === 'string' &&
          typeof (item as Record<string, unknown>).isRead === 'boolean'
        ) {
          readById.set(
            (item as Record<string, unknown>).id as string,
            (item as Record<string, unknown>).isRead as boolean,
          );
        }
      }
      notifications = notifications.map((n) =>
        readById.has(n.id) ? { ...n, isRead: readById.get(n.id) ?? n.isRead } : n,
      );
    }
  }

  return {
    ...fresh,
    seededAt: typeof record.seededAt === 'string' ? record.seededAt : fresh.seededAt,
    activeUserId: prevUserId,
    activeRoute: prevRoute,
    data: {
      ...fresh.data,
      notifications,
    },
  };
}

let lastWriteSucceeded = true;

function safeWrite(state: PersistedAppState): boolean {
  try {
    const validatedState: PersistedAppState = {
      ...state,
      data: {
        ...state.data,
        skillOffers: validateSkillOffers(state.data.skillOffers),
      },
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(validatedState));
    lastWriteSucceeded = true;
    return true;
  } catch {
    lastWriteSucceeded = false;
    return false;
  }
}

export const storageService = {
  getLastWriteSucceeded(): boolean {
    return lastWriteSucceeded;
  },

  loadOrSeed(): StorageLoadResult {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);

      if (raw === null) {
        const seeded = buildFreshSeedState();
        safeWrite(seeded);
        return {
          state: seeded,
          wasRecoveredFromMalformedData: false,
          wasSeededOnFirstLaunch: true,
          wasMigrated: false,
        };
      }

      const parsed: unknown = JSON.parse(raw);

      if (isValidPersistedState(parsed, STORAGE_SCHEMA_VERSION)) {
        return {
          state: parsed,
          wasRecoveredFromMalformedData: false,
          wasSeededOnFirstLaunch: false,
          wasMigrated: false,
        };
      }

      const migrated = tryMigrateFromPreviousVersion(parsed);
      if (migrated) {
        safeWrite(migrated);
        return {
          state: migrated,
          wasRecoveredFromMalformedData: false,
          wasSeededOnFirstLaunch: false,
          wasMigrated: true,
        };
      }

      const recovered = buildFreshSeedState();
      safeWrite(recovered);
      return {
        state: recovered,
        wasRecoveredFromMalformedData: true,
        wasSeededOnFirstLaunch: false,
        wasMigrated: false,
      };
    } catch {
      const recovered = buildFreshSeedState();
      safeWrite(recovered);
      return {
        state: recovered,
        wasRecoveredFromMalformedData: true,
        wasSeededOnFirstLaunch: false,
        wasMigrated: false,
      };
    }
  },

  saveState(state: PersistedAppState): PersistedAppState {
    const nextState: PersistedAppState = {
      ...state,
      schemaVersion: STORAGE_SCHEMA_VERSION,
      lastUpdatedAt: new Date().toISOString(),
      data: {
        ...state.data,
        skillOffers: validateSkillOffers(state.data.skillOffers),
      },
    };
    safeWrite(nextState);
    return nextState;
  },

  updateActiveUser(state: PersistedAppState, userId: string): PersistedAppState {
    const exists = state.data.users.some((u) => u.id === userId);
    if (!exists) return state;
    return this.saveState({
      ...state,
      activeUserId: userId,
    });
  },

  updateActiveRoute(state: PersistedAppState, route: NavigationRouteId): PersistedAppState {
    return this.saveState({
      ...state,
      activeRoute: route,
    });
  },

  markNotificationRead(state: PersistedAppState, notificationId: string): PersistedAppState {
    const updatedNotifications = state.data.notifications.map((item) =>
      item.id === notificationId ? { ...item, isRead: true } : item,
    );
    return this.saveState({
      ...state,
      data: {
        ...state.data,
        notifications: updatedNotifications,
      },
    });
  },

  markAllNotificationsReadForUser(state: PersistedAppState, userId: string): PersistedAppState {
    const updatedNotifications = state.data.notifications.map((item) =>
      item.userId === userId ? { ...item, isRead: true } : item,
    );
    return this.saveState({
      ...state,
      data: {
        ...state.data,
        notifications: updatedNotifications,
      },
    });
  },

  resetToSeed(): PersistedAppState {
    const fresh = buildFreshSeedState();
    safeWrite(fresh);
    return fresh;
  },
};
