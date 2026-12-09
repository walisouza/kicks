import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import Crm, { type View } from '../app/crm';
import { crmFixture, FIXED_NOW } from './fixtures/crm-data';

const views: View[] = ['catalog', 'overview', 'estudio', 'pulso', 'offers', 'generator', 'groups', 'links', 'platforms', 'sales', 'connections'];
const golden = (v: View) => join(__dirname, '__golden__', `${v}.html`);

for (const v of views) {
  test(`aba ${v} renderiza o mesmo HTML de referência`, () => {
    mock.timers.enable({ apis: ['Date'], now: FIXED_NOW });
    try {
      const html = renderToStaticMarkup(<Crm displayName="Wallie" pulsoBridge initialData={crmFixture} initialView={v} />);
      if (process.env.UPDATE_GOLDEN === '1' || !existsSync(golden(v))) writeFileSync(golden(v), html);
      assert.equal(html, readFileSync(golden(v), 'utf8'));
    } finally {
      mock.timers.reset();
    }
  });
}
