// The sample is published under MIT-0, so no lockfile may reference a copyleft-only dependency.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

for (const dir of ['.', 'service', 'site']) {
  test(`${dir}/package-lock.json references no GPL-family-only license`, () => {
    const lock = JSON.parse(fs.readFileSync(new URL(`../${dir}/package-lock.json`, import.meta.url), 'utf8'));
    const copyleft = Object.entries(lock.packages)
      // "MIT OR GPL-3.0-or-later" is fine: the permissive choice applies.
      .filter(([, p]) => /GPL/.test(p.license ?? '') && !/\bOR\b/.test(p.license))
      .map(([name, p]) => `${name}: ${p.license}`);
    assert.deepEqual(copyleft, []);
  });
}
