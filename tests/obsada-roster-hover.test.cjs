'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/obsada-module.css'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const start = html.indexOf('<template v-if="obsada.state.tab===\'today\'">');
const end = html.indexOf('<template v-else-if="obsada.state.tab===\'planning\'">', start);
const roster = html.slice(start, end);

test('selected hour headcount split by department group', () => {
  // Planner-driven STAN: total plus local / functional / other-department counts.
  assert.match(roster, /<strong>\{\{ obsadaPlan\.readonlyRoster\.count \}\}<\/strong>/);
  assert.match(roster, /<strong>\{\{ obsadaPlan\.readonlyDepartments\.local\.count \}\}<\/strong>/);
  assert.match(roster, /<strong>\{\{ obsadaPlan\.readonlyDepartments\.functional\.count \}\}<\/strong>/);
  assert.match(roster, /<strong>\{\{ obsadaPlan\.readonlyDepartments\.other\.count \}\}<\/strong>/);
  assert.doesNotMatch(roster, /obsada\.(totalPeople|processAssignmentsCount|otherPeopleCount)/);
});
test('employee buttons show full name in tooltip, and keep login and KPI click', () => {
  // One worker button per department group (local / functional / other).
  assert.equal((roster.match(/@click="employeeOpen\(p\.login\)"/g) || []).length, 3);
  assert.equal((roster.match(/:title="pracownicyKpiLookup\(p\.login\)\?\.name \|\| p\.login"/g) || []).length, 3);
  assert.equal((roster.match(/\{\{ p\.login \}\}/g) || []).length, 3);
  assert.doesNotMatch(roster, /obs-person-link/);
  assert.doesNotMatch(css, /\.obs-person-link\{/);
});
test('asset versions and service worker cache agree', () => {
  for (const name of ['css/obsada-module.css', 'js/obsada-module.js']) {
    const m = html.match(new RegExp(name.replace(/[./]/g, '\\$&') + '\\?v=([^"\']+)'));
    assert.ok(m, name + ' referenced with a revision in HTML');
    assert.ok(sw.includes(name + '?v=' + m[1]), name + ' revision matches service worker');
  }
});
