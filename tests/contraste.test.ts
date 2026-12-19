import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ratioContraste } from '../src/lib/contraste.ts';

test('noir sur blanc = 21', () => {
	assert.ok(Math.abs(ratioContraste('#000000', '#FFFFFF') - 21) < 0.01);
});
test('symétrique et court', () => {
	assert.equal(ratioContraste('#fff', '#000'), ratioContraste('#000000', '#ffffff'));
	assert.ok(Math.abs(ratioContraste('#777777', '#ffffff') - 4.48) < 0.01);
});
