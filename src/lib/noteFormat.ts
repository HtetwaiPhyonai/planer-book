export const SHORT_NOTE_MAX = 260;
export const DEEP_NOTE_MAX = 2200;

export const DEEP_NOTE_PROMPTS = [
  'What mattered most today?',
  'One quiet moment worth keeping',
  'A lesson to carry into tomorrow',
] as const;

const SHORT_HEADER = '[Short Note]\n';
const DEEP_HEADER = '[Deep Note]\n';
const SPLIT_MARKER = '\n\n[Deep Note]\n';

/**
 * Parses a planner entry's `note` string into structured `shortNote` and `deepNote`.
 * Fully backward-compatible: existing plain-text entries map cleanly to `deepNote`.
 */
export function parseDailyNote(raw: string): { shortNote: string; deepNote: string } {
  if (!raw) {
    return { shortNote: '', deepNote: '' };
  }

  if (raw.startsWith(SHORT_HEADER)) {
    const rest = raw.slice(SHORT_HEADER.length);
    const splitIdx = rest.indexOf(SPLIT_MARKER);
    if (splitIdx !== -1) {
      return {
        shortNote: rest.slice(0, splitIdx).slice(0, SHORT_NOTE_MAX),
        deepNote: rest.slice(splitIdx + SPLIT_MARKER.length).slice(0, DEEP_NOTE_MAX),
      };
    }
    return {
      shortNote: rest.slice(0, SHORT_NOTE_MAX),
      deepNote: '',
    };
  }

  if (raw.startsWith(DEEP_HEADER)) {
    return {
      shortNote: '',
      deepNote: raw.slice(DEEP_HEADER.length).slice(0, DEEP_NOTE_MAX),
    };
  }

  return {
    shortNote: '',
    deepNote: raw.slice(0, DEEP_NOTE_MAX),
  };
}

/**
 * Serializes `shortNote` and `deepNote` into a single human-readable `note` string
 * that fits safely inside the 2,500-char Firestore validation limit.
 */
export function composeDailyNote(shortNote: string, deepNote: string): string {
  const s = shortNote.slice(0, SHORT_NOTE_MAX);
  const d = deepNote.slice(0, DEEP_NOTE_MAX);

  if (!s.trim() && !d.trim()) return '';
  if (!s.trim()) return d;
  if (!d.trim()) return `${SHORT_HEADER}${s}`;
  return `${SHORT_HEADER}${s}${SPLIT_MARKER}${d}`;
}

/**
 * Returns clean plain-text preview copy for list cards without raw section markers.
 */
export function formatNotePreview(raw: string): string {
  const { shortNote, deepNote } = parseDailyNote(raw);
  const s = shortNote.trim();
  const d = deepNote.trim();
  if (s && d) return `${s} — ${d}`;
  return s || d;
}

