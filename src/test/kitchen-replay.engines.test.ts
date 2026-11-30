import { describe, expect, it } from 'vitest';
import golden from './fixtures/kitchen-golden.json';
import { kitchenHashes } from './kitchen-replay-fixtures';

/** V1: the same kitchen log gives the same score and hash in V8, SpiderMonkey and JavaScriptCore. */
describe('the kitchen replays identically in every JavaScript engine', () => {
  it('produces the golden hash for every scripted shift', () => { expect(kitchenHashes()).toEqual(golden); });
});
