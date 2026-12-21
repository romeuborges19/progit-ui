import adapter from '@sveltejs/adapter-auto';
import type { Adapter } from '@sveltejs/kit';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// Keep platform-specific adapters on supported hosts. A local build of this
// client-only app can also be served directly with an index.html fallback.
const platform = adapter();
const spa: Adapter = {
	name: 'progit-spa',
	async adapt(builder) {
		const output = builder.getBuildDirectory('output/spa');
		builder.writeClient(output);
		await builder.generateFallback(output + '/index.html');
	}
};

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			adapter: platform.name === '@sveltejs/adapter-auto' ? spa : platform
		})
	]
});
