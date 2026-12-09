'use client';
// Spec §17 — persistence of collected titles and Codex entries (local; Supabase in a later phase).
const KEY = 'provenance.codex.v1';

interface CodexData { titles: string[]; seen: string[]; unlockAll?: boolean }

function read(): CodexData {
  if (typeof window === 'undefined') return { titles: [], seen: [] };
  try { return JSON.parse(localStorage.getItem(KEY) ?? '') as CodexData; } catch { return { titles: [], seen: [] }; }
}
function write(d: CodexData) { if (typeof window !== 'undefined') localStorage.setItem(KEY, JSON.stringify(d)); }

export const codex = {
  titles: () => read().titles,
  earn: (t: string) => { const d = read(); if (!d.titles.includes(t)) d.titles.push(t); write(d); },
  see: (id: string) => { const d = read(); if (!d.seen.includes(id)) d.seen.push(id); write(d); },
  seen: () => read().seen,
  unlockedAll: () => !!read().unlockAll,
};
