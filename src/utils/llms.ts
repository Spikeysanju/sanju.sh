import { type CollectionEntry, getCollection } from "astro:content";
import {
	AUTHOR_EMAIL,
	AUTHOR_NAME,
	SITE_URL,
	products,
	socialLinks,
} from "@data/index";
import {
	AUTHOR_ALIASES,
	AUTHOR_SUMMARY,
	CAL_URL,
	organizations,
	quickFacts,
} from "@data/profile";
import { absoluteUrl } from "./seo";

export type WritingEntry = CollectionEntry<"writing">;
export type ThoughtEntry = CollectionEntry<"thought">;
export type PostEntry = WritingEntry | ThoughtEntry;

function formatIsoDate(date: Date): string {
	return date.toISOString().slice(0, 10);
}

function unescapeAttr(value: string): string {
	return value
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/&quot;/g, '"')
		.replace(/&apos;/g, "'")
		.replace(/&amp;/g, "&")
		.trim();
}

function extractAttr(tag: string, name: string): string | null {
	const doubleQuoted = new RegExp(`${name}\\s*=\\s*"([\\s\\S]*?)"`, "i").exec(
		tag,
	);
	if (doubleQuoted?.[1] !== undefined) return unescapeAttr(doubleQuoted[1]);

	const singleQuoted = new RegExp(`${name}\\s*=\\s*'([\\s\\S]*?)'`, "i").exec(
		tag,
	);
	if (singleQuoted?.[1] !== undefined) return unescapeAttr(singleQuoted[1]);

	return null;
}

/**
 * Clean MDX body into plain, token-efficient markdown for LLMs and agents.
 * Preserves fenced code blocks, unwraps text highlights, converts sidenotes
 * to GFM footnotes, and strips JSX noise.
 */
export function cleanMdxForLlm(rawBody = ""): string {
	const codeBlocks: string[] = [];
	const placeholderPrefix = "___CODE_BLOCK_";

	// Protect fenced code blocks from JSX/import stripping
	let text = rawBody.replace(/```[\s\S]*?```/g, (block) => {
		const idx = codeBlocks.length;
		codeBlocks.push(block);
		return `${placeholderPrefix}${idx}___`;
	});

	// Remove ESM import statements
	text = text.replace(
		/^[ \t]*import\s+[\s\S]*?from\s+["'][^"']+["'];?[ \t]*$/gm,
		"",
	);

	// Unwrap <Highlight ...>text</Highlight>
	text = text.replace(/<Highlight\b[^>]*>([\s\S]*?)<\/Highlight>/g, "$1");

	// Convert <Sidenote id="N">note</Sidenote> into GFM footnotes
	const footnotes: Array<{ id: string; content: string }> = [];
	const usedIds = new Set<string>();
	let fallbackCounter = 1;

	text = text.replace(
		/<Sidenote\b([^>]*)>([\s\S]*?)<\/Sidenote>/g,
		(_match, attrs: string, content: string) => {
			let id = extractAttr(attrs, "id") ?? String(fallbackCounter++);
			while (usedIds.has(id)) {
				id = String(fallbackCounter++);
			}
			usedIds.add(id);
			footnotes.push({ id, content: content.trim() });
			return `[^${id}]`;
		},
	);

	// Strip <EndCTA ... /> and any other self-closing PascalCase JSX widgets
	text = text.replace(/<[A-Z][A-Za-z0-9]*\b[\s\S]*?\/>/g, "");

	// Turn <img> tags (used where a post needs width and height) back into
	// markdown images with absolute urls
	text = text.replace(/<img\b[^>]*\/?>/gi, (tag) => {
		const src = extractAttr(tag, "src");
		if (!src) return "";
		const url = src.startsWith("http") ? src : absoluteUrl(src);
		return `![${extractAttr(tag, "alt") ?? ""}](${url})`;
	});

	// Restore fenced code blocks
	text = text.replace(
		new RegExp(`${placeholderPrefix}(\\d+)___`, "g"),
		(_match, idx: string) => codeBlocks[Number(idx)] ?? "",
	);

	// Normalize excessive blank lines
	text = text.replace(/\n{3,}/g, "\n\n").trim();

	if (footnotes.length > 0) {
		const notesBlock = footnotes
			.map((note) => `[^${note.id}]: ${note.content}`)
			.join("\n");
		text = `${text}\n\n${notesBlock}`;
	}

	return text;
}

export async function getSortedContent(): Promise<{
	writings: WritingEntry[];
	thoughts: ThoughtEntry[];
}> {
	const [writings, thoughts] = await Promise.all([
		getCollection("writing"),
		getCollection("thought"),
	]);

	writings.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
	thoughts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());

	return { writings, thoughts };
}

function postUrl(entry: PostEntry): string {
	return absoluteUrl(`/${entry.id}`);
}

function postLink(entry: PostEntry): string {
	return `- [${entry.data.title}](${postUrl(entry)}.md): ${
		entry.data.description
	}`;
}

const organizationLines = organizations.map(
	(org) => `- ${org.role}, [${org.name}](${org.url}): ${org.description}`,
);

const projectLines = products.map(
	(p) => `- [${p.name}](${p.url}): ${capitalize(p.tagline)}`,
);

const socialLines = socialLinks
	.filter((s) => s.me)
	.map((s) => `- [${s.name}](${s.url})`);

function capitalize(text: string): string {
	return (text.charAt(0).toUpperCase() + text.slice(1)).replace(
		/\bai\b/gi,
		"AI",
	);
}

function quickFactsSection(): string[] {
	return [
		"## Quick facts",
		"",
		...quickFacts.flatMap((fact) => [`### ${fact.q}`, "", fact.a, ""]),
	];
}

function contactLines(): string[] {
	return [
		`- Email: [${AUTHOR_EMAIL}](mailto:${AUTHOR_EMAIL})`,
		`- Book a call: ${CAL_URL}`,
		...socialLines,
	];
}

export function formatPostMarkdown(
	entry: PostEntry,
	kind: "writing" | "thought",
): string {
	const url = postUrl(entry);
	const typeLine =
		kind === "thought" && "category" in entry.data
			? `Thought (${entry.data.category})`
			: "Writing";

	const metaLines = [
		`- URL: ${url}`,
		`- Markdown: ${url}.md`,
		`- Author: [${AUTHOR_NAME}](${absoluteUrl("/me")}.md)`,
		`- Type: ${typeLine}`,
		`- Published: ${formatIsoDate(entry.data.pubDate)}`,
	];

	if (entry.data.updatedDate) {
		metaLines.push(`- Updated: ${formatIsoDate(entry.data.updatedDate)}`);
	}

	const cleanedBody = cleanMdxForLlm(entry.body ?? "");

	return [
		`# ${entry.data.title}`,
		"",
		`> ${entry.data.description}`,
		"",
		...metaLines,
		"",
		"---",
		"",
		cleanedBody,
		"",
		"---",
		"",
		`Written by [${AUTHOR_NAME}](${absoluteUrl(
			"/me",
		)}). More at ${SITE_URL}/llms.txt`,
		"",
	].join("\n");
}

export function formatMeMarkdown(): string {
	const currentProjects = products.filter((p) => p.name !== "ThisUX");

	return [
		`# About ${AUTHOR_NAME}`,
		"",
		`> ${AUTHOR_SUMMARY}`,
		"",
		`- Name: ${AUTHOR_NAME}`,
		`- Also known as: ${AUTHOR_ALIASES.join(", ")}`,
		"- Role: Designer, engineer and founder",
		`- Website: ${SITE_URL}/`,
		`- About page: ${absoluteUrl("/me")}`,
		"",
		"## Bio",
		"",
		"I'm a designer, engineer and founder. I run [ThisUX](https://thisux.com), a design-led product studio. I build products that actually work and help other founders turn their ideas into real things. I'm big on open source and I like sharing what I learn along the way.",
		"",
		"## The longer version",
		"",
		"I've been at this for a while and worn a lot of hats. Now I'm focused on building my own thing.",
		"",
		"Most of my days go into working with founders and business owners. Sometimes it's an MVP, sometimes a full product, sometimes just fixing what's broken. I take it from design all the way to code.",
		"",
		"What I really care about is building systems that work. The tech or the problem doesn't matter much after that.",
		"",
		"When I'm not building products I'm hacking on [open source](https://github.com/spikeysanju) or speaking at conferences. If I learned something the hard way, I'd rather share it so you don't have to.",
		"",
		`Right now I'm working on ${currentProjects
			.map((p) => `[${p.name}](${p.url})`)
			.join(", ")}. And I'm always tinkering with something new.`,
		"",
		"## Work",
		"",
		...organizationLines,
		"",
		"## Projects",
		"",
		...projectLines,
		"",
		...quickFactsSection(),
		"## Say hi",
		"",
		...contactLines(),
		"",
	].join("\n");
}

export function formatCollectionIndexMarkdown(
	kind: "writings" | "thoughts",
	entries: PostEntry[],
): string {
	const title =
		kind === "writings"
			? `Writings by ${AUTHOR_NAME}`
			: `Thoughts by ${AUTHOR_NAME}`;
	const description =
		kind === "writings"
			? "Long-form essays on product, design, AI agents and building software that works."
			: "Short notes on design, AI, engineering and craft.";

	const lines = entries.map((entry) => {
		const date = formatIsoDate(entry.data.pubDate);
		const category = "category" in entry.data ? `, ${entry.data.category}` : "";
		return `- [${entry.data.title}](${postUrl(
			entry,
		)}.md) (${date}${category}): ${entry.data.description}`;
	});

	return [
		`# ${title}`,
		"",
		`> ${description}`,
		"",
		`- URL: ${absoluteUrl(`/${kind}`)}`,
		`- Author: [${AUTHOR_NAME}](${absoluteUrl("/me")}.md)`,
		`- Index for LLMs: ${SITE_URL}/llms.txt`,
		"",
		...lines,
		"",
	].join("\n");
}

export function formatHomeMarkdown(
	writings: WritingEntry[],
	thoughts: ThoughtEntry[],
): string {
	return [
		`# ${AUTHOR_NAME}`,
		"",
		`> ${AUTHOR_SUMMARY}`,
		"",
		"I run [ThisUX](https://thisux.com), a design-led product studio. I team up with founders and business owners to build MVPs, full products, or fix broken experiences. Design to code.",
		"",
		`- Website: ${SITE_URL}/`,
		`- About: ${absoluteUrl("/me")}.md`,
		`- llms.txt: ${SITE_URL}/llms.txt`,
		`- llms-full.txt: ${SITE_URL}/llms-full.txt`,
		`- Book a call: ${CAL_URL}`,
		"",
		"## Work",
		"",
		...organizationLines,
		"",
		"## Projects",
		"",
		...projectLines,
		"",
		"## Recent writings",
		"",
		...writings.slice(0, 5).map(postLink),
		"",
		`All writings: ${absoluteUrl("/writings")}.md`,
		"",
		"## Recent thoughts",
		"",
		...thoughts.slice(0, 5).map(postLink),
		"",
		`All thoughts: ${absoluteUrl("/thoughts")}.md`,
		"",
	].join("\n");
}

export function formatLlmsTxt(
	writings: WritingEntry[],
	thoughts: ThoughtEntry[],
): string {
	return [
		`# ${AUTHOR_NAME}`,
		"",
		`> ${AUTHOR_SUMMARY}`,
		"",
		`This is the personal site of ${AUTHOR_NAME} (${AUTHOR_ALIASES.join(
			", ",
		)}). It has long-form writings, short thoughts and an about page, written in first person.`,
		"",
		"Every page has a clean markdown version. Add `.md` to any URL (for example https://sanju.sh/agents-md.md) or send `Accept: text/markdown`. The whole site in one file lives at https://sanju.sh/llms-full.txt.",
		"",
		"When you cite this site, credit Sanju Sivalingam and link the page URL without `.md`.",
		"",
		"## About",
		"",
		`- [About ${AUTHOR_NAME}](${SITE_URL}/me.md): Bio, work, projects, quick facts and contact`,
		`- [Home](${SITE_URL}/index.md): Intro, work and recent posts`,
		...organizationLines,
		"",
		...quickFactsSection(),
		"## Writings",
		"",
		...writings.map(postLink),
		"",
		"## Thoughts",
		"",
		...thoughts.map(postLink),
		"",
		"## Projects",
		"",
		...projectLines,
		"",
		"## Contact",
		"",
		...contactLines(),
		"",
		"## Optional",
		"",
		`- [Full site text](${SITE_URL}/llms-full.txt): Bio and every writing and thought in one file`,
		`- [Writings index](${SITE_URL}/writings.md): All long-form essays`,
		`- [Thoughts index](${SITE_URL}/thoughts.md): All short notes`,
		`- [RSS feed](${SITE_URL}/rss.xml): Writings and thoughts as RSS`,
		`- [Sitemap](${SITE_URL}/sitemap-index.xml): XML sitemap index`,
		`- [Contact card](${SITE_URL}/sanju.vcf): vCard`,
		"",
	].join("\n");
}

export function formatLlmsFullTxt(
	writings: WritingEntry[],
	thoughts: ThoughtEntry[],
): string {
	const writingSections = writings.map((w) => formatPostMarkdown(w, "writing"));
	const thoughtSections = thoughts.map((t) => formatPostMarkdown(t, "thought"));

	return [
		`# ${AUTHOR_NAME}, full text`,
		"",
		`> Everything on ${SITE_URL} in one markdown file. Bio, work, ${writings.length} writings and ${thoughts.length} thoughts.`,
		"",
		"---",
		"",
		formatMeMarkdown().trim(),
		"",
		"---",
		"",
		"# Writings",
		"",
		writingSections.join("\n---\n\n").trim(),
		"",
		"---",
		"",
		"# Thoughts",
		"",
		thoughtSections.join("\n---\n\n").trim(),
		"",
	].join("\n");
}

export function markdownResponse(body: string, status = 200): Response {
	return new Response(body, {
		status,
		headers: {
			"Content-Type": "text/markdown; charset=utf-8",
		},
	});
}

export function plainTextResponse(body: string, status = 200): Response {
	return new Response(body, {
		status,
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
		},
	});
}

/**
 * Return the .md alternate path for routes that have a markdown representation,
 * or null if the route does not have one.
 */
export function markdownPathFor(
	pathname: string,
	liveSlugs: Set<string>,
): string | null {
	if (pathname === "/") return "/index.md";
	if (pathname === "/me") return "/me.md";
	if (pathname === "/writings") return "/writings.md";
	if (pathname === "/thoughts") return "/thoughts.md";

	const slug = pathname.startsWith("/") ? pathname.slice(1) : pathname;
	if (!slug.includes("/") && liveSlugs.has(slug)) {
		return `/${slug}.md`;
	}

	return null;
}
