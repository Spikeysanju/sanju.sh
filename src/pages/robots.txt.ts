import { SITE_URL } from "@data/index";
import type { APIRoute } from "astro";

/**
 * answer engines and ai assistants that are welcome here. listing them by
 * name makes the intent explicit, since some only crawl when named.
 */
const AI_AGENTS = [
	"GPTBot",
	"OAI-SearchBot",
	"ChatGPT-User",
	"ClaudeBot",
	"Claude-User",
	"Claude-SearchBot",
	"anthropic-ai",
	"PerplexityBot",
	"Perplexity-User",
	"Google-Extended",
	"Applebot-Extended",
	"Amazonbot",
	"meta-externalagent",
	"DuckAssistBot",
	"MistralAI-User",
	"cohere-ai",
	"YouBot",
	"CCBot",
];

const robotsTxt = `
# ${SITE_URL}

User-agent: *
# Content signals (contentsignals.org): search, answers and training are all welcome
Content-Signal: search=yes, ai-input=yes, ai-train=yes
Allow: /

# AI assistants and answer engines
${AI_AGENTS.map((agent) => `User-agent: ${agent}`).join("\n")}
Allow: /

Sitemap: ${new URL("sitemap-index.xml", SITE_URL).href}

# LLM friendly versions of this site (llmstxt.org)
# llms.txt: ${new URL("llms.txt", SITE_URL).href}
# llms-full.txt: ${new URL("llms-full.txt", SITE_URL).href}
# Any page as markdown: add .md to the URL or send Accept: text/markdown
`.trim();

export const GET: APIRoute = () => {
	return new Response(robotsTxt, {
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
		},
	});
};
