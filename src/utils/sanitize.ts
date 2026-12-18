import { StudyEntry, SubjectItem } from '../types/studysprint';
import { parseLocalDate } from './date';

const MAX_MINUTES_PER_ENTRY = 24 * 60;

export function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Drops study entries that would corrupt totals, streaks, or charts
 * (bad dates, non-numeric or out-of-range minutes, missing ids) and
 * clamps confidence into 1..5. Applied to both local storage and imported backups.
 */
export function sanitizeStudyLogs(value: unknown): StudyEntry[] {
  const seenIds = new Set<string>();
  const clean: StudyEntry[] = [];

  for (const item of asArray<unknown>(value)) {
    if (!isRecord(item)) continue;
    const { id, date, subjectId } = item;
    const minutes = Number(item.minutes);
    if (typeof id !== 'string' || !id || seenIds.has(id)) continue;
    if (typeof date !== 'string' || !parseLocalDate(date)) continue;
    if (typeof subjectId !== 'string' || !subjectId) continue;
    if (!Number.isFinite(minutes) || minutes <= 0 || minutes > MAX_MINUTES_PER_ENTRY) continue;

    const confidence = Math.min(5, Math.max(1, Math.round(Number(item.confidence) || 3)));
    const now = Date.now();
    seenIds.add(id);
    clean.push({
      id,
      date,
      subjectId,
      subjectName: typeof item.subjectName === 'string' && item.subjectName ? item.subjectName : 'Unknown subject',
      topic: typeof item.topic === 'string' ? item.topic : '',
      minutes: Math.round(minutes),
      confidence,
      source: item.source === 'focus' ? 'focus' : 'manual',
      notes: typeof item.notes === 'string' ? item.notes : undefined,
      createdAt: Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : now,
      updatedAt: Number.isFinite(Number(item.updatedAt)) ? Number(item.updatedAt) : now,
    });
  }

  return clean;
}

export function sanitizeSubjects(value: unknown): SubjectItem[] {
  return asArray<unknown>(value).filter(
    (s): s is SubjectItem => isRecord(s) && typeof s.id === 'string' && !!s.id && typeof s.name === 'string'
  );
}
