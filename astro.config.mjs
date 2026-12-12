import cloudflare from "@astrojs/cloudflare";
import mdx from "@astrojs/mdx";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { remarkOndine } from "ondine/remark";
import { remarkSlides } from "./src/utils/remark-slides.mjs";

// https://astro.build/config
export default defineConfig({
	site: "https://sanju.sh",
	trailingSlash: "never",
	redirects: {
		"/instagram": "https://instagram.com/imspikeysanju",
		"/x": "https://x.com/spikeysanju",
		"/twitter": "https://x.com/spikeysanju",
		// the old a2ui deck, replaced by the sticker one
		"/talks/agent-to-ui": "/talks/let-the-agent-draw",
	},
	vite: {
		plugins: [tailwindcss()],
		define: {
			// busts the edge cache in src/middleware.ts on every deploy
			"import.meta.env.BUILD_ID": JSON.stringify(Date.now().toString(36)),
		},
		server: {
			allowedHosts: ["frederick-east-surfing-beam.trycloudflare.com"],
		},
	},
	integrations: [mdx()],
	markdown: {
		remarkPlugins: [
			[remarkOndine, { fontSize: 13, maxWidth: 528, padding: 12 }],
			remarkSlides,
		],
		shikiConfig: {
			themes: {
				light: "github-light",
				dark: "github-dark",
			},
			defaultColor: false,
		},
	},
	output: "server",
	adapter: cloudflare({
		wasmModuleImports: true,
	}),
});
