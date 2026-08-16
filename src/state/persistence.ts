import type { Project } from '../types';
import { STORAGE_KEY } from '../data/constants';

interface StoredData {
  project: Project;
}

/**
 * Saves the current project to localStorage.
 * Images are stored inside project.images as base64 data URIs.
 */
export function saveProject(project: Project): void {
  try {
    const data: StoredData = { project };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    // Most likely QuotaExceededError
    console.warn('Failed to save project to localStorage:', err);
  }
}

/**
 * Loads a saved project from localStorage.
 */
export function loadProject(): Project | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data: StoredData = JSON.parse(raw);
    return data.project ?? null;
  } catch (err) {
    console.warn('Failed to load project from localStorage:', err);
    return null;
  }
}

/**
 * Clears the saved project from localStorage.
 */
export function clearProject(): void {
  localStorage.removeItem(STORAGE_KEY);
}
