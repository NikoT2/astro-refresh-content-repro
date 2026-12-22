import { defineConfig } from 'astro/config';

export default defineConfig({
	integrations: [
		{
			name: 'refresher',
			hooks: {
				'astro:server:setup': ({ refreshContent }) => {
					// Handed to repro.mjs, which plays the part of a webhook or file watcher.
					globalThis.refreshContent = refreshContent;
				},
			},
		},
	],
});
