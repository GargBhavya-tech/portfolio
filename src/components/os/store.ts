"use client";

import { useSyncExternalStore } from "react";

// BhavyaOS window manager: which app windows are open, and their stacking order.
// A tiny external store so anything (command bar, city districts, buttons) can open a window.

export type AppId = "chronos" | "causal" | "help";

export type Win = { id: AppId; z: number };

let wins: Win[] = [];
let top = 10;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function openWindow(id: AppId) {
  const existing = wins.find((w) => w.id === id);
  top++;
  wins = existing ? wins.map((w) => (w.id === id ? { ...w, z: top } : w)) : [...wins, { id, z: top }];
  emit();
}

export function closeWindow(id: AppId) {
  wins = wins.filter((w) => w.id !== id);
  emit();
}

export function focusWindow(id: AppId) {
  if (wins.find((w) => w.id === id)?.z === top) return;
  openWindow(id);
}

const empty: Win[] = [];

export function useWindows() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => wins,
    () => empty,
  );
}
