import { useSyncExternalStore } from 'react';
import type { Spring } from './spring';

// Motion tokens: every animation in the app names one of these instead of
// hard-coding numbers, so tuning a token retunes the whole product.

export type TokenName = 'snappy' | 'settle' | 'gentle' | 'exact' | 'alert';

export const TOKEN_INFO: Record<TokenName, string> = {
  snappy: 'Presses, toggles, highlights following the cursor',
  settle: 'Things arriving: menus, tooltips, cards',
  gentle: 'Large surfaces: pages, sheets, drawers',
  exact: 'Indicators and numbers. Critically damped: lands exactly, never overshoots',
  alert: 'Errors. Low damping so it reads as a shake',
};

const DEFAULTS: Record<TokenName, Spring> = {
  snappy: { stiffness: 520, damping: 34, mass: 1 },
  settle: { stiffness: 260, damping: 22, mass: 1 },
  gentle: { stiffness: 120, damping: 18, mass: 1 },
  exact: { stiffness: 180, damping: 27, mass: 1 },
  alert: { stiffness: 900, damping: 12, mass: 1 },
};

let current: Record<TokenName, Spring> = structuredClone(DEFAULTS);
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const tokens = {
  get: (name: TokenName) => current[name],
  set(name: TokenName, patch: Partial<Spring>) {
    current = { ...current, [name]: { ...current[name], ...patch } };
    emit();
  },
  reset(name: TokenName) {
    current = { ...current, [name]: { ...DEFAULTS[name] } };
    emit();
  },
  isDefault: (name: TokenName) =>
    JSON.stringify(current[name]) === JSON.stringify(DEFAULTS[name]),
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export const useTokens = () =>
  useSyncExternalStore(tokens.subscribe, () => current);

// Reduced motion: follows the OS setting unless the demo toggle overrides it.
let forced: boolean | null = null;
const mq =
  typeof window !== 'undefined'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
const motionListeners = new Set<() => void>();
mq?.addEventListener('change', () => motionListeners.forEach((l) => l()));

export const reducedMotion = {
  get: () => forced ?? mq?.matches ?? false,
  set(v: boolean | null) {
    forced = v;
    motionListeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    motionListeners.add(l);
    return () => motionListeners.delete(l);
  },
};

export const useReducedMotion = () =>
  useSyncExternalStore(reducedMotion.subscribe, reducedMotion.get);
