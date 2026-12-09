import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import postcss from 'postcss';

const workspace = postcss.parse(readFileSync(new URL('../src/app/workspace.css', import.meta.url), 'utf8'));
const themes = postcss.parse(readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8'));

const interactiveSelectors = [
  '.results-row:is(:hover, :focus-within)',
  '.contestant-csv-popover > button:not(:disabled):is(:hover, :focus-visible)',
  '.judge-directory-menu > summary:is(:hover, :focus-visible)',
  '.judge-picker-option:not(:disabled):is(:hover, :focus-visible)',
  '.rubric-app-select:not(:disabled):is(:hover, :focus-visible)',
  '.app-select-option:not(:disabled):is(:hover, :focus-visible, .is-active)',
];

for (const selector of interactiveSelectors) {
  test(`${selector} uses the current theme background`, () => {
    const backgrounds = [];
    workspace.walkRules(rule => {
      if (rule.selectors.includes(selector)) {
        rule.walkDecls('background', declaration => backgrounds.push(declaration.value));
      }
    });
    assert.deepEqual(backgrounds, ['var(--interactive-hover)']);
  });
}

function luminance(color) {
  if (/^#[0-9a-f]{3}$/i.test(color)) color = color.replace(/[0-9a-f]/gi, (digit) => digit + digit);
  assert.match(color, /^#[0-9a-f]{6}$/i);
  const channels = color.slice(1).match(/../g).map(channel => Number.parseInt(channel, 16) / 255);
  const [red, green, blue] = channels.map(channel =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  );
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

for (const selector of [':root', 'html[data-theme="dark"]']) {
  test(`${selector} hover background preserves text contrast`, () => {
    const tokens = new Map();
    themes.walkRules(rule => {
      if (rule.selector === selector) {
        rule.walkDecls(/^--/, declaration => tokens.set(declaration.prop, declaration.value));
      }
    });
    const hover = tokens.get('--interactive-hover');
    assert.ok(hover);
    const alias = hover.match(/^var\((--[\w-]+)\)$/);
    const background = luminance(alias ? tokens.get(alias[1]) : hover);
    for (const textToken of ['--ink', '--muted']) {
      const foreground = luminance(tokens.get(textToken));
      const ratio = (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
      assert.ok(ratio >= 4.5, `${textToken} contrast is ${ratio.toFixed(2)}:1`);
    }
  });

  test(`${selector} readable text on form, badge, and page surfaces`, () => {
    const tokens = new Map();
    themes.walkRules(rule => {
      if (rule.selector === selector) {
        rule.walkDecls(/^--/, declaration => tokens.set(declaration.prop, declaration.value));
      }
    });
    const pairs = [
      ['--ink', '--surface'],
      ['--ink', '--canvas'],
      ['--ink', '--blue-wash'],
      ['--subtle', '--surface'],
      ['--subtle', '--surface-raised'],
      ['--subtle', '--canvas'],
    ];
    for (const [text, surface] of pairs) {
      const foreground = luminance(tokens.get(text));
      const background = luminance(tokens.get(surface));
      const ratio = (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
      assert.ok(ratio >= 4.5, `${text} on ${surface} is ${ratio.toFixed(2)}:1`);
    }
  });
}
