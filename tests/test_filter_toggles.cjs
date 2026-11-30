const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../templates/index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

for (const [id, toggle, param, query] of [
  ['new-agents-btn', 'toggleNewAgentsOnly', 'newAgentsParam', '&new_agents_only=1'],
  ['hide-unreal-btn', 'toggleHideUnreal', 'hideUnrealParam', '&hide_unreal=1'],
]) {
  test(`${id} exposes and updates its visible and accessible state`, () => {
    const markup = html.match(new RegExp(`<button[^>]*id="${id}"[\\s\\S]*?<\\/button>`))?.[0];
    assert.ok(markup, 'filter button exists');
    assert.match(markup, /aria-pressed="false"/);
    assert.match(markup, /class="toggle-state"[^>]*>Off<\/span>/);

    const classes = new Set();
    const state = { textContent: 'Off' };
    const button = {
      classList: { toggle(name, on) { on ? classes.add(name) : classes.delete(name); } },
      setAttribute(name, value) { this[name] = value; },
      querySelector(selector) { return selector === '.toggle-state' ? state : null; },
    };
    let loads = 0;
    const context = {
      document: { getElementById() { return button; } },
    };
    vm.createContext(context);
    vm.runInContext(script, context);
    context.loadData = () => { loads += 1; };

    assert.equal(context[param](), '');
    context[toggle]();
    assert.equal(button['aria-pressed'], 'true');
    assert.equal(state.textContent, 'On');
    assert.ok(classes.has('active'));
    assert.equal(context[param](), query);

    context[toggle]();
    assert.equal(button['aria-pressed'], 'false');
    assert.equal(state.textContent, 'Off');
    assert.ok(!classes.has('active'));
    assert.equal(context[param](), '');
    assert.equal(loads, 2);
  });
}
