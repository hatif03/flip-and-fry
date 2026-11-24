import { z } from 'zod';

/**
 * Chef skills (plan v5, K1): the owner's own hands at the pass, earned in the Test Kitchen. Each kitchen star is one point; a point buys
 * one rank (up to three) in one of four small perks. Ranks sit in the saved restaurant, so they are a replay input like the furniture:
 * the server replays a night with the same ranks the client played it with. They are set only by a server route that checks the points
 * against the stored kitchen save. Rank 0 everywhere is exactly the game without skills, so old saves and the goldens are unchanged.
 */
export const SKILL_IDS = ['knife', 'fire', 'rhythm', 'charm'] as const;
export type SkillId = typeof SKILL_IDS[number];
export const SKILL_MAX = 3;
export const skillsSchema = z.object(Object.fromEntries(SKILL_IDS.map(id => [id, z.number().int().min(0).max(SKILL_MAX).optional()])) as Record<SkillId, z.ZodOptional<z.ZodNumber>>).strict();
export type Skills = Partial<Record<SkillId, number>>;

/** What each rank does. Index 0 is the game's own value. */
export const SKILLS: Record<SkillId, { name: string; text: string; values: readonly number[] }> = {
  knife: { name: 'Knife', text: 'A hand prep counts as perfect further from the ideal time.', values: [.2, .22, .24, .25] },
  fire: { name: 'Fire', text: 'A wider box for a perfect flip, stir or toss.', values: [.15, .16, .17, .18] },
  rhythm: { name: 'Rhythm', text: 'Your combo waits longer before it lapses.', values: [8, 9, 9.5, 10] },
  charm: { name: 'Charm', text: 'A party you seat at a ✦ table tips a little more.', values: [1.1, 1.12, 1.14, 1.15] },
};

/** The perk's value for this restaurant (rank 0 when it has none). */
export const skill = (s: { skills?: Skills }, id: SkillId): number => SKILLS[id].values[s.skills?.[id] ?? 0];
export const spent = (skills: Skills | undefined): number => SKILL_IDS.reduce((n, id) => n + (skills?.[id] ?? 0), 0);
/** What each rank reads as on the screen, for example "+5%" or "+2 s". */
export function rankLabel(id: SkillId, rank: number): string {
  const v = SKILLS[id].values[rank];
  if (id === 'rhythm') return `${v} s`;
  if (id === 'charm') return `+${Math.round((v - 1) * 100)}%`;
  return `±${Math.round(v * 100)}%`;
}
/** Drop zero ranks, so a restaurant with no skills saves exactly as before. Undefined when nothing is left. */
export function cleanSkills(skills: Skills): Skills | undefined {
  const out: Skills = {}; for (const id of SKILL_IDS) if (skills[id]) out[id] = skills[id];
  return Object.keys(out).length ? out : undefined;
}
