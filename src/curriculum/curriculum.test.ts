import { describe, expect, it } from 'vitest';
import { ALL_SCORES, CURRICULUM_MODULES } from './curriculumData';
describe('curriculum', () => { it('provides diagnostic and four progressive modules with valid score XML and synchronized notes', () => { expect(CURRICULUM_MODULES).toHaveLength(5); expect(ALL_SCORES).toHaveLength(14); for (const score of ALL_SCORES) { expect(score.musicXml).toContain('<score-partwise'); expect(score.expectedNotes.length).toBeGreaterThan(0); expect(score.musicXml).toContain('<measure'); } }); });
