import { readFile } from 'node:fs/promises';
import { defineCollection } from 'astro:content';

// Lets repro.mjs hold the config in its loading state. A no-op otherwise.
await (globalThis as any).holdContentConfig?.();

const notes = defineCollection({
	loader: {
		name: 'note-loader',
		async load({ store }) {
			const text = await readFile('note.txt', 'utf-8');
			console.log(`loader: read "${text}"`);
			store.set({ id: 'note', data: { text } });
		},
	},
});

export const collections = { notes };
