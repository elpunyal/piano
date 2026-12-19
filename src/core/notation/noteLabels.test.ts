import { describe, expect, it } from 'vitest';
import { annotateMusicXmlWithNoteNames, formatSpanishPitchLabel, formatSpanishNoteName } from './noteLabels';

describe('Spanish note labels', () => {
  it('formats MIDI pitches with sharp or flat spelling', () => {
    expect(formatSpanishPitchLabel(61)).toBe('Do♯');
    expect(formatSpanishPitchLabel(70)).toBe('Si♭');
    expect(formatSpanishNoteName('C', 0)).toBe('Do');
    expect(formatSpanishNoteName('F', 1)).toBe('Fa♯');
    expect(formatSpanishNoteName('B', -1)).toBe('Si♭');
    expect(formatSpanishNoteName('G', 2)).toBe('Sol𝄪');
    expect(formatSpanishNoteName('A', -2)).toBe('La𝄫');
  });

  it('emits one combined direction before a chord group', () => {
    const xml = '<measure><note><pitch><step>C</step><octave>4</octave></pitch></note> \n <note><chord/><pitch><step>E</step><octave>4</octave></pitch></note><note><chord/><pitch><step>G</step><alter>-1</alter><octave>4</octave></pitch></note></measure>';
    const annotated = annotateMusicXmlWithNoteNames(xml);
    expect(annotated.match(/<direction placement=/g)).toHaveLength(1);
    expect(annotated).toContain('<direction placement="above"><direction-type><words>Do·Mi·Sol♭</words></direction-type></direction><note>');
    expect(annotated).not.toMatch(/<\/note>\s*<direction/);
  });

  it('places note labels on the note\'s MusicXML staff', () => {
    const xml = '<measure><note><pitch><step>B</step><alter>-1</alter><octave>3</octave></pitch><duration>1</duration><staff>2</staff></note></measure>';
    const annotated = annotateMusicXmlWithNoteNames(xml);
    expect(annotated).toContain('<direction placement="above"><direction-type><words>Si♭</words></direction-type><staff>2</staff></direction>');
  });

  it('annotates pitched MusicXML notes and leaves rests alone', () => {
    const xml = '<measure><note><pitch><step>C</step><octave>4</octave></pitch></note><note><pitch><step>F</step><alter>1</alter><octave>4</octave></pitch></note><note><pitch><step>B</step><alter>-1</alter><octave>4</octave></pitch></note><note><rest/><duration>1</duration></note><note><pitch><step>E</step><octave>4</octave></pitch></note></measure>';
    const annotated = annotateMusicXmlWithNoteNames(xml);
    expect(annotated.match(/<words>Do<\/words>/g)).toHaveLength(1);
    expect(annotated.match(/<words>Fa♯<\/words>/g)).toHaveLength(1);
    expect(annotated.match(/<words>Si♭<\/words>/g)).toHaveLength(1);
    expect(annotated.match(/<words>Mi<\/words>/g)).toHaveLength(1);
    expect(annotated).not.toContain('<words>undefined</words>');
    expect((annotated.match(/<note>/g) ?? []).length).toBe(5);
  });
});
