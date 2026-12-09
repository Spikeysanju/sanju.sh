import { getCollection } from "astro:content";
import { SITE_URL } from "@data/index";
import type { APIRoute } from "astro";

type Entry = { data: { pubDate: Date; updatedDate?: Date } };

/** newest post date in a collection, so lastmod moves only when content does */
const latest = (entries: Entry[]) =>
	Math.max(
		...entries.map((e) => (e.data.updatedDate ?? e.data.pubDate).valueOf()),
	);

const pages = [
	{ path: "/", changefreq: "weekly", priority: "1.0" },
	{ path: "/writings", changefreq: "weekly", priority: "0.8" },
	{ path: "/thoughts", changefreq: "weekly", priority: "0.8" },
	{ path: "/talks", changefreq: "monthly", priority: "0.7" },
	{ path: "/me", changefreq: "monthly", priority: "0.7" },
];

export const GET: APIRoute = async () => {
	const [writings, thoughts] = await Promise.all([
		getCollection("writing"),
		getCollection("thought"),
	]);
	const lastWriting = latest(writings);
	const lastThought = latest(thoughts);
	// the me page has no content date, so it goes without a lastmod
	const lastmod: Record<string, number | undefined> = {
		"/": Math.max(lastWriting, lastThought),
		"/writings": lastWriting,
		"/thoughts": lastThought,
	};
	const lastmodTag = (path: string) => {
		const time = lastmod[path];
		return time
			? `<lastmod>${new Date(time).toISOString()}</lastmod>\n    `
			: "";
	};

	const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${pages
		.map(
			(page) => `<url>
    <loc>${page.path === "/" ? `${SITE_URL}/` : `${SITE_URL}${page.path}`}</loc>
    ${lastmodTag(page.path)}<changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`,
		)
		.join("\n  ")}
</urlset>`;

	return new Response(sitemap, {
		headers: {
			"Content-Type": "application/xml; charset=utf-8",
		},
	});
};
