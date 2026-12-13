import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const BASE = '/dev-tools';

const TOOL_SLUGS = [
  'json',
  'json-to-ts',
  'convert',
  'diff',
  'value-score',
  'jwt',
  'hash',
  'base64',
  'url-encode',
  'uuid',
  'regex',
  'cron',
  'sql',
  'timestamp',
  'subnet',
  'diagram',
] as const;

const ALL_ROUTES = [`${BASE}/`, ...TOOL_SLUGS.map((slug) => `${BASE}/${slug}/`), `${BASE}/privacy/`] as const;

const TOOL_ROUTE_SET = new Set<string>(TOOL_SLUGS.map((slug) => `${BASE}/${slug}/`));

async function expectNoSeriousViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const severe = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(severe.map((v) => `${v.impact} ${v.id}: ${v.nodes.length}`)).toEqual([]);
}

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

for (const route of ALL_ROUTES) {
  test(`smoke: ${route} loads cleanly and passes axe`, async ({ page }) => {
    const errors = trackErrors(page);
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://oriz.in${route}`);

    if (TOOL_ROUTE_SET.has(route)) {
      const types = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) => {
        const out: string[] = [];
        for (const node of nodes) {
          const data = JSON.parse(node.textContent ?? '{}') as {
            '@type'?: string;
            '@graph'?: { '@type'?: string }[];
          };
          if (Array.isArray(data['@graph'])) {
            for (const g of data['@graph']) {
              if (g['@type']) out.push(g['@type']);
            }
          } else if (data['@type']) {
            out.push(data['@type']);
          }
        }
        return out;
      });
      expect(types).toEqual(expect.arrayContaining(['WebApplication', 'HowTo', 'FAQPage', 'BreadcrumbList']));
    }

    await expectNoSeriousViolations(page);
    expect(errors).toEqual([]);
  });
}

test('smoke: unknown route renders 404 page cleanly', async ({ page }) => {
  const errors = trackErrors(page);
  const response = await page.goto(`${BASE}/does-not-exist/`);
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Page not found');
  await expectNoSeriousViolations(page);
  expect(errors.filter((e) => !e.includes('404'))).toEqual([]);
});

test('interactive: JSON Studio repairs malformed JSON and infers schema', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto(`${BASE}/json/`);
  await page.locator('#json-input').fill("{name: 'Oriz', count: 3,}");
  await page.getByRole('button', { name: 'Repair JSON' }).click();
  await expect(page.locator('#json-output')).toHaveValue(/"name": "Oriz"/);
  await page.getByRole('button', { name: 'Infer Schema' }).click();
  await expect(page.locator('#json-output')).toHaveValue(/json-schema\.org\/draft\/2020-12/);
  expect(errors).toEqual([]);
});

test('interactive: Cron Builder explains schedule via cronstrue', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto(`${BASE}/cron/`);
  await expect(page.getByTestId('cron-explain')).toContainText('09:00');
  await page.getByRole('button', { name: 'Every 5 minutes' }).click();
  await expect(page.getByTestId('cron-explain')).toContainText('5 minutes');
  expect(errors).toEqual([]);
});

test('interactive: Regex Tester highlights matches and explains tokens without AI', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto(`${BASE}/regex/`);
  await expect(page.getByTestId('regex-highlight').locator('mark')).toHaveCount(2);
  await expect(page.getByRole('heading', { name: /What this pattern means/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('interactive: Subnet Calculator computes CIDR details', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto(`${BASE}/subnet/`);
  await page.locator('#subnet-cidr').fill('10.20.30.40/26');
  await expect(page.getByText('10.20.30.0/26')).toBeVisible();
  await expect(page.getByText('62 usable hosts')).toBeVisible();
  expect(errors).toEqual([]);
});

test('interactive: Value Score ranks the sample and switches method', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto(`${BASE}/value-score/`);
  const firstRow = page.getByTestId('value-table').locator('tbody tr').first();
  await expect(firstRow).toContainText('RECLTD');
  await page.locator('#value-input').fill('ticker,pe,pb\nAAA,40,8\nBBB,5,0.7');
  await expect(firstRow).toContainText('BBB');
  await page.getByRole('button', { name: '3-factor (no dividend)' }).click();
  await expect(firstRow).toContainText('BBB');
  expect(errors).toEqual([]);
});

test('interactive: Mermaid Diagram Studio renders SVG locally', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto(`${BASE}/diagram/`);
  await expect(page.getByTestId('mermaid-preview').locator('svg')).toBeVisible({ timeout: 15_000 });
  expect(errors).toEqual([]);
});
