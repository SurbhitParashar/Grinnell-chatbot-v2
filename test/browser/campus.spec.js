import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('map is visible, searchable, filterable, and routes from a chosen place', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Campus map', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Find your place.' })).toBeVisible();
  await page.getByRole('button', { name: 'Central Library', exact: true }).click();
  await page.locator('#map-origin').selectOption('coffee');
  await page.getByRole('button', { name: 'Show walking route' }).click();
  await expect(page.locator('.map-route-summary')).toContainText('The Daily Grind');
  await expect(page.locator('.map-route-summary')).toContainText('Central Library');
  await expect(page.locator('.map-paths polyline')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/campus-map-mobile.png', fullPage: true });
  await page.getByRole('searchbox').fill('not-a-place');
  await expect(page.getByRole('status').filter({ hasText: 'No places match' })).toBeVisible();
  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: 'Food', exact: true }).click();
  await expect(page.locator('.map-marker:visible')).toHaveCount(1);
  await expect(page.locator('.map-marker:visible')).toContainText('Coffee');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('custom college chat links events to map and keeps demo registration working', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'I’m a guest or parent' }).click();
  await page.getByRole('textbox', { name: 'College or campus name' }).fill('Example College');
  await page.getByRole('button', { name: 'Use this college', exact: true }).click();
  await page.getByRole('textbox', { name: 'Your question' }).fill('What events are happening tonight?');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('.event-card')).toHaveCount(3);
  await expect(page.locator('.answer-text')).toContainText('Example College');
  await page.locator('[data-open-map="design"]').click();
  await expect(page.locator('.map-place-info h2')).toHaveText('Innovation Hub · Room 204');
  await expect(page.locator('.map-route-summary')).toBeVisible();
  await page.getByRole('button', { name: 'Ask Persona', exact: true }).click();
  await page.locator('[data-register="design"]').click();
  await page.getByRole('textbox', { name: 'Your name' }).fill('Demo Student');
  await page.getByRole('textbox', { name: 'Email address' }).fill('demo@example.com');
  await page.getByRole('button', { name: 'Confirm demo registration' }).click();
  await expect(page.getByRole('heading', { name: 'A plan to look forward to.' })).toBeVisible();
});

test('Expo inline bundle runs without fetching web app files', async ({ page }) => {
  const generated = await readFile('mobile/generated/campus-html.ts', 'utf8');
  const html = JSON.parse(generated.slice(generated.indexOf('export default ') + 15).trim().replace(/;$/, ''));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://persona-preview.test/', route => route.fulfill({ contentType: 'text/html', body: html }));
  await page.goto('https://persona-preview.test/');
  await page.getByRole('button', { name: 'Campus map', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Find your place.' })).toBeVisible();
  await page.getByRole('button', { name: 'Show walking route' }).click();
  await expect(page.locator('.map-route-summary')).toBeVisible();
  expect(errors).toEqual([]);
});

test('question browser opens a prepared answer and followups keep their subject', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'I’m a student', exact: false }).click();
  await page.locator('[data-campus]').filter({ hasText: 'Main Campus' }).first().click();
  await page.getByRole('button', { name: 'Explore questions' }).click();
  await page.locator('.question-categories summary').filter({ hasText: 'Hostel & daily life' }).click();
  await page.locator('[data-question-choice="How do I apply for a hostel room?"]').click();
  await expect(page.locator('.answer-text').last()).toContainText('twin-sharing');
  await page.getByRole('textbox', { name: 'Your question' }).fill('How much does it cost?');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('.assistant-message').last()).toContainText('₹30,000');
  await expect(page.locator('.assistant-message').last()).toContainText('₹3,500');
});

test('multiple campus questions render separate readable answer sections', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'I’m a student', exact: false }).click();
  await page.locator('[data-campus]').filter({ hasText: 'Main Campus' }).first().click();
  await page.getByRole('textbox', { name: 'Your question' }).fill('How do I connect to wifi and where can I print?');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('.answer-section')).toHaveCount(2);
  await expect(page.locator('.answer-section').first()).toContainText('Northbridge-Student');
  await expect(page.locator('.answer-section').last()).toContainText('₹2/page');
});

async function openNativePreview(page) {
  const generated = await readFile('mobile/generated/campus-html.ts', 'utf8');
  const html = JSON.parse(generated.slice(generated.indexOf('export default ') + 15).trim().replace(/;$/, ''));
  await page.addInitScript(() => { window.voiceCommands = []; window.ReactNativeWebView = { postMessage: data => window.voiceCommands.push(JSON.parse(data)) }; });
  await page.route('https://native-preview.test/', route => route.fulfill({ contentType: 'text/html', body: html }));
  await page.goto('https://native-preview.test/');
  await page.getByRole('button', { name: 'I’m a student', exact: false }).click();
  await page.locator('[data-campus]').filter({ hasText: 'Main Campus' }).first().click();
}

test('native voice transcript can be reviewed and sent to campus chat', async ({ page }) => {
  await openNativePreview(page);
  await page.getByRole('button', { name: 'Start voice input' }).click();
  const command = await page.evaluate(() => window.voiceCommands.at(-1));
  expect(command.action).toBe('start');
  await page.evaluate(sessionId => {
    for (const event of [{ type: 'state', state: 'listening' }, { type: 'result', transcript: 'Where is orientation?' }, { type: 'state', state: 'idle' }]) window.dispatchEvent(new CustomEvent('persona-voice', { detail: { ...event, sessionId } }));
  }, command.sessionId);
  await expect(page.getByRole('textbox', { name: 'Your question' })).toHaveValue('Where is orientation?');
  await expect(page.locator('#voice-status')).toContainText('Review your words');
  await expect(page.locator('.user-message')).toHaveCount(0);
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('.answer-text').last()).toContainText('Founders Auditorium');
});

test('voice permission errors show settings and leaving chat cancels stale input', async ({ page }) => {
  await openNativePreview(page);
  await page.getByRole('button', { name: 'Start voice input' }).click();
  const command = await page.evaluate(() => window.voiceCommands.at(-1));
  await page.evaluate(sessionId => {
    window.dispatchEvent(new CustomEvent('persona-voice', { detail: { sessionId, type: 'error', message: 'Microphone access is off.', settings: true } }));
    window.dispatchEvent(new CustomEvent('persona-voice', { detail: { sessionId, type: 'state', state: 'idle' } }));
  }, command.sessionId);
  await page.getByRole('button', { name: 'Open settings' }).click();
  expect(await page.evaluate(() => window.voiceCommands.at(-1).action)).toBe('settings');
  await page.getByRole('button', { name: 'Start voice input' }).click();
  const recording = await page.evaluate(() => window.voiceCommands.at(-1));
  await page.evaluate(sessionId => window.dispatchEvent(new CustomEvent('persona-voice', { detail: { sessionId, type: 'state', state: 'listening' } })), recording.sessionId);
  await page.locator('#map-tab').click();
  expect(await page.evaluate(() => window.voiceCommands.at(-1).action)).toBe('cancel');
  await page.evaluate(sessionId => window.dispatchEvent(new CustomEvent('persona-voice', { detail: { sessionId, type: 'result', transcript: 'stale text' } })), recording.sessionId);
  await expect(page.locator('#message-input')).toHaveValue('');
});
