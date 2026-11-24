import { describe, expect, it } from 'vitest';
import { GIG_CASH, GIG_GIFT, GIG_XP } from '@/arcade/gig';
import { CRATE, CRATE_AT } from '@/management/round';
import { PARTY_TIERS } from '@/server/core/block';
import { HELP_XP, UPGRADE_STEPS, rushCost } from '@/management/crops';
import { BONUS_MAX, BONUS_PER_STAR } from '@/game/arcade-save';
import { TIERS } from '@/management/tiers';
import doc from '../../docs/design-decisions.md?raw';

/** The economy table in design-decisions.md (plan v5, P27) must say what the code pays. */
const row = (name: string): string => doc.split('\n').find(l => l.startsWith(`| ${name}`)) ?? '';
const usd = (n: number): string => `$${n.toLocaleString('en-US')}`;

describe('the economy table', () => {
  it('matches every payout and its cap in the code', () => {
    expect(row('Catering gig')).toContain(GIG_CASH.map(usd).join(' / ')); expect(row('Catering gig')).toContain(`${GIG_XP} XP, ${GIG_GIFT} produce`);
    expect(row('Weekly crate')).toContain(`${usd(CRATE.cash)}, ${CRATE.xp} XP`); expect(row('Weekly crate')).toContain(`after ${CRATE_AT} full daily rounds`);
    expect(row('Block party gifts')).toContain(PARTY_TIERS.map(t => usd(t.reward)).join(' / ')); expect(row('Block party gifts')).toContain(PARTY_TIERS.map(t => t.at).join(' / '));
    expect(row('Help request sent')).toContain(`${HELP_XP} XP`);
    expect(row('Test Kitchen research')).toContain(`${BONUS_PER_STAR} research a new star`); expect(row('Test Kitchen research')).toContain(`${BONUS_MAX} a UTC day`);
    expect(row('Overtime')).toContain(`at least ${usd(rushCost(0))}`);
    expect(row('Tier projects')).toContain(TIERS.slice(2).map(t => usd(t.cost)).join(' / '));
    expect(row('Station upgrades')).toContain(Object.values(UPGRADE_STEPS).map(s => `${Math.round(s.price * 100)}%`).join(' / '));
  });
});
