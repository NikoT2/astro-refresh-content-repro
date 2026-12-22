// Starts `astro dev` in this process and calls refreshContent() at a chosen moment:
// `during` = while the content config is loading, `after` = once it has loaded.
import { rm, utimes, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { dev } from 'astro';

const order = process.argv[2];
if (order !== 'during' && order !== 'after') {
	console.error('Usage: node repro.mjs during|after');
	process.exit(2);
}

await rm('.astro', { recursive: true, force: true });
await writeFile('note.txt', 'old');

const server = await dev({ root: import.meta.dirname, server: { port: 0 }, logLevel: 'warn' });
const page = async () => {
	const response = await fetch(`http://localhost:${server.address.port}/`);
	return (await response.text()).match(/<p[^>]*>(.*?)<\/p>/)?.[1];
};
async function pageBecomes(text, ms) {
	const end = Date.now() + ms;
	while (Date.now() < end) {
		if ((await page()) === text) return true;
		await delay(100);
	}
	return false;
}

if (!(await pageBecomes('old', 10_000))) throw new Error('The first sync never reached the page');

// Reload the content config without changing its text, and stop halfway through the load.
const loading = Promise.withResolvers();
const release = Promise.withResolvers();
const evaluated = Promise.withResolvers();
globalThis.holdContentConfig = async () => {
	loading.resolve();
	await release.promise;
	evaluated.resolve();
};
const now = new Date();
await utimes('src/content.config.ts', now, now);
await loading.promise;
console.log('content config: loading');

await writeFile('note.txt', 'new');

let refresh;
if (order === 'during') {
	// Not awaited yet: the call may wait for the config, which is only released below.
	refresh = globalThis.refreshContent({ loaders: ['note-loader'] });
	console.log('refreshContent() called while the config was loading');
}

release.resolve();
await evaluated.promise;
await refresh;
// Generous settling time: long enough for the config to finish loading and for any sync to follow.
await delay(3000);
console.log('content config: loaded');

if (order === 'after') {
	await globalThis.refreshContent({ loaders: ['note-loader'] });
	console.log('refreshContent() resolved after the config had loaded');
}

const updated = await pageBecomes('new', 10_000);
console.log(`page: ${await page()}, expected: new`);

// Control: the same call works now, so the server and the integration are fine.
await globalThis.refreshContent({ loaders: ['note-loader'] });
console.log(`page after one more refreshContent(): ${(await pageBecomes('new', 10_000)) ? 'new' : 'old'}`);

await server.stop();
process.exit(updated ? 0 : 1);
