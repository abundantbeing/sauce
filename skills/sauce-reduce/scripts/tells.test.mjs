import { test } from 'node:test';
import assert from 'node:assert/strict';

await import('./tells.js');
const shows = globalThis.sauceTells.inventoryShows;

test('an inventory item shows when its words show, whatever the case, accents, plural or the words between', () => {
  assert.ok(shows('the fixture list', 'Fixtures: six rounds, list of streets'));
  assert.ok(shows('a lap clock', 'LAP\nClock 01:12'));
  assert.ok(shows('Graça roastery', 'the roastery at graca'));
  assert.ok(shows('single-origin tins', 'Single origin, in a tin'));
});

test('an inventory item does not show when one of its words is missing', () => {
  assert.equal(shows('the fixture list', 'six rounds through the city'), false);
  assert.equal(shows('the', 'the'), false);
  assert.equal(shows('cone 6', 'cone 10 firing'), false);
});
