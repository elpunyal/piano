const SPANISH_NAMES: Record<string, string> = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
const SHARP_NAMES = ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'Si♭', 'Si'];
const FLAT_NAMES = ['Do', 'Re♭', 'Re', 'Mi♭', 'Mi', 'Fa', 'Sol♭', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];

export function formatSpanishNoteName(step: string, alter = 0): string {
  const name = SPANISH_NAMES[step.toUpperCase()];
  if (!name || !Number.isFinite(alter)) return '';
  const accidental = alter === 0 ? '' : alter === 1 ? '♯' : alter === -1 ? '♭' : alter === 2 ? '𝄪' : alter === -2 ? '𝄫' : alter > 0 ? '♯'.repeat(Math.min(4, Math.round(alter))) : '♭'.repeat(Math.min(4, Math.abs(Math.round(alter))));
  return `${name}${accidental}`;
}

export function formatSpanishPitchLabel(midi: number, preferFlats = false): string {
  if (!Number.isInteger(midi) || midi < 0 || midi > 127) throw new RangeError('MIDI pitch must be an integer from 0 to 127');
  const names = preferFlats ? FLAT_NAMES : SHARP_NAMES;
  return names[midi % 12];
}

const escapeXml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Adds one staff-aware MusicXML direction per pitched note or chord group. */
export function annotateMusicXmlWithNoteNames(musicXml: string): string {
  const notePattern = /<note\b[^>]*>[\s\S]*?<\/note>/g;
  const notes = [...musicXml.matchAll(notePattern)];
  let output = '';
  let cursor = 0;
  let index = 0;

  while (index < notes.length) {
    const root = notes[index];
    const rootXml = root[0];
    const rootStart = root.index ?? 0;
    if (/<chord\b/.test(rootXml)) {
      output += musicXml.slice(cursor, rootStart + rootXml.length);
      cursor = rootStart + rootXml.length;
      index++;
      continue;
    }

    const group = [root];
    let next = index + 1;
    while (next < notes.length) {
      const previous = group[group.length - 1];
      const previousEnd = (previous.index ?? 0) + previous[0].length;
      const followingStart = notes[next].index ?? 0;
      const between = musicXml.slice(previousEnd, followingStart);
      if (!/^\s*$/.test(between) || !/<chord\b/.test(notes[next][0])) break;
      group.push(notes[next]);
      next++;
    }

    const labels = group.map((note) => getMusicXmlNoteLabel(note[0])).filter((label): label is string => Boolean(label));
    output += musicXml.slice(cursor, rootStart);
    if (labels.length) {
      const staff = rootXml.match(/<staff\b[^>]*>(\d+)<\/staff>/)?.[1];
      const staffTag = staff ? `<staff>${staff}</staff>` : '';
      output += `<direction placement="above"><direction-type><words>${escapeXml(labels.join('·'))}</words></direction-type>${staffTag}</direction>`;
    }
    const last = group[group.length - 1];
    const groupEnd = (last.index ?? 0) + last[0].length;
    output += musicXml.slice(rootStart, groupEnd);
    cursor = groupEnd;
    index = next;
  }
  return output + musicXml.slice(cursor);
}

function getMusicXmlNoteLabel(noteXml: string): string | undefined {
  if (/<rest\b/.test(noteXml)) return undefined;
  const pitch = noteXml.match(/<pitch\b[^>]*>([\s\S]*?)<\/pitch>/);
  if (!pitch) return undefined;
  const step = pitch[1].match(/<step\b[^>]*>([A-G])<\/step>/)?.[1];
  const alterText = pitch[1].match(/<alter\b[^>]*>([-+\d.]+)<\/alter>/)?.[1];
  if (!step) return undefined;
  return formatSpanishNoteName(step, alterText === undefined ? 0 : Number(alterText)) || undefined;
}
