export function formatCredits(amount: number, includeUnit = true): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = Number.isInteger(safe) ? safe.toString() : safe.toFixed(1);
  return includeUnit ? `${formatted} cr` : formatted;
}

export function formatSignedCredits(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const prefix = safe > 0 ? '+' : safe < 0 ? '−' : '';
  const absVal = Math.abs(safe);
  const formatted = Number.isInteger(absVal) ? absVal.toString() : absVal.toFixed(1);
  return `${prefix}${formatted} cr`;
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startIso} – ${endIso}`;
  }
  const timeFmt = new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${formatShortDate(startIso)} · ${timeFmt.format(start)} – ${timeFmt.format(end)}`;
}

export function formatRelativeTime(isoDate: string, referenceNowIso?: string): string {
  const target = new Date(isoDate).getTime();
  const ref = referenceNowIso ? new Date(referenceNowIso).getTime() : Date.now();
  if (Number.isNaN(target) || Number.isNaN(ref)) {
    return isoDate;
  }
  const diffMs = ref - target;
  const diffMins = Math.round(diffMs / 60000);

  if (diffMins < 0) {
    const aheadMins = Math.abs(diffMins);
    if (aheadMins < 60) return `In ${aheadMins}m`;
    const aheadHours = Math.round(aheadMins / 60);
    if (aheadHours < 24) return `In ${aheadHours}h`;
    return formatShortDate(isoDate);
  }

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.round(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.round(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  return formatShortDate(isoDate);
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SS';
  if (parts.length === 1) return (parts[0] ?? '').slice(0, 2).toUpperCase();
  const first = parts[0]?.[0] ?? '';
  const last = parts[parts.length - 1]?.[0] ?? '';
  return `${first}${last}`.toUpperCase();
}
