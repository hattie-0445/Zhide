import type { Workspace } from '../types';
import { emptyInput } from '../data/example';

const KEY = 'zhide.workspace.v1';
export const createWorkspace = (): Workspace => ({ input: { ...emptyInput }, result: null, step: 0, answers: {}, bullets: {}, style: 'original' });

export function loadWorkspace(): Workspace {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return createWorkspace();
    const data = JSON.parse(raw);
    if (data.version !== 1 || !data.workspace || typeof data.workspace.input?.role !== 'string') return createWorkspace();
    const w = data.workspace;
    if (!Object.values(w.input).every(v => typeof v === 'string')) return createWorkspace();
    if (w.result && (!Array.isArray(w.result.questions) || !Array.isArray(w.result.resume?.sections) || !Array.isArray(w.result.matches) || !w.result.source || !w.result.interview)) return createWorkspace();
    return { ...createWorkspace(), ...w, input: { ...emptyInput, ...w.input }, step: Number.isInteger(w.step) && w.step >= 0 && w.step < 8 ? w.step : 0 };
  } catch { return createWorkspace(); }
}

export function saveWorkspace(workspace: Workspace): boolean {
  try { localStorage.setItem(KEY, JSON.stringify({ version: 1, workspace })); return true; }
  catch { return false; }
}

export function clearWorkspace() {
  try { localStorage.removeItem(KEY); } catch { /* The UI remains usable if storage is disabled. */ }
}
