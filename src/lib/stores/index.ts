import { writable, derived, get } from 'svelte/store';
import type { FullProfile, InfoType, Locale, HistoryEntry, Stats } from '$lib/types';

// ─── Session ──────────────────────────────────────────────────────────────
function generateSessionId(): string {
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return rand;
}

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return generateSessionId();
  const stored = sessionStorage.getItem('fake-info-session');
  if (stored) return stored;
  const newId = generateSessionId();
  sessionStorage.setItem('fake-info-session', newId);
  return newId;
}

export const sessionId = writable<string>('');

// ─── Generation Config ────────────────────────────────────────────────────
export interface GenerationConfig {
  types: InfoType[];
  locale: Locale;
  count: number;
  includeRealIp: boolean;
  includeQuote: boolean;
  includeRandomUser: boolean;
  autoRefresh: boolean;
  refreshInterval: number; // seconds
}

export const generationConfig = writable<GenerationConfig>({
  types: ['full_profile'],
  locale: 'en_US',
  count: 1,
  includeRealIp: true,
  includeQuote: true,
  includeRandomUser: true,
  autoRefresh: false,
  refreshInterval: 30
});

// ─── Active Profile ────────────────────────────────────────────────────────
export const activeProfile = writable<FullProfile | null>(null);
export const activeProfiles = writable<FullProfile[]>([]);
export const isGenerating = writable(false);
export const generationProgress = writable(0);
export const generationError = writable<string | null>(null);

// ─── History ─────────────────────────────────────────────────────────────
export const history = writable<HistoryEntry[]>([]);
export const historyLoading = writable(false);

// ─── Stats ────────────────────────────────────────────────────────────────
export const stats = writable<Stats | null>(null);
export const statsLoading = writable(false);

// ─── UI State ─────────────────────────────────────────────────────────────
export const activeTab = writable<InfoType | 'all'>('all');
export const sidebarOpen = writable(true);
export const historyPanelOpen = writable(false);
export const settingsPanelOpen = writable(false);
export const copyNotification = writable<{ text: string; field: string } | null>(null);

// ─── Derived ─────────────────────────────────────────────────────────────
export const hasProfile = derived(activeProfile, $p => $p !== null);
export const favoritedHistory = derived(history, $h => $h.filter(e => e.isFavorited));
export const historyByType = derived(history, $h => {
  const byType: Partial<Record<InfoType, HistoryEntry[]>> = {};
  for (const entry of $h) {
    const type = entry.infoType;
    if (!byType[type]) byType[type] = [];
    byType[type]!.push(entry);
  }
  return byType;
});

// ─── Actions ─────────────────────────────────────────────────────────────
export function setProfile(profile: FullProfile): void {
  activeProfile.set(profile);
  activeProfiles.update(profiles => {
    const exists = profiles.findIndex(p => p.id === profile.id);
    if (exists === -1) return [profile, ...profiles].slice(0, 10);
    return profiles;
  });
}

export function clearProfile(): void {
  activeProfile.set(null);
}

export function removeFromHistory(id: string): void {
  history.update(h => h.filter(e => e.id !== id));
}

export function toggleFavorite(id: string): void {
  history.update(h =>
    h.map(e => e.id === id ? { ...e, isFavorited: !e.isFavorited } : e)
  );
}

export function showCopyNotification(field: string, text: string): void {
  copyNotification.set({ text, field });
  setTimeout(() => copyNotification.set(null), 2000);
}

export async function copyToClipboard(text: string, field: string = 'value'): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    showCopyNotification(field, text);
  } catch {
    // Fallback
    const el = document.createElement('textarea');
    el.value = text;
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    showCopyNotification(field, text);
  }
}

// Initialize session on client
if (typeof window !== 'undefined') {
  sessionId.set(getOrCreateSessionId());
}
