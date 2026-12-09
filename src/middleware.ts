import { getCollection } from "astro:content";
import { defineMiddleware } from "astro:middleware";
import { SITE_URL } from "@data/index";
import { resolveLegacyPath } from "@utils/legacy-redirects";
import { markdownPathFor } from "@utils/llms";
import { absoluteUrl, normalizePath } from "@utils/seo";

// browsers ignore s-maxage but honour stale-while-revalidate, so with no
// max-age they showed a page from before the last deploy once before
// refetching. tell them to check every time; the edge cache keeps the speed.
const HTML_CACHE = "public, max-age=0, must-revalidate, s-maxage=3600";
const FEED_CACHE = "public, max-age=0, must-revalidate, s-maxage=1800";
const NO_STORE = "no-store";

/** how long the edge keeps a rendered response, in seconds */
const EDGE_TTL_HTML = 3600;
const EDGE_TTL_FEED = 1800;
const EDGE_TTL_OG = 604800;

/** changes on every build, so a deploy never serves stale renders */
const BUILD_ID = import.meta.env.BUILD_ID ?? "dev";

let liveSlugs: Set<string> | null = null;

async function getLiveSlugs(): Promise<Set<string>> {
	if (liveSlugs) return liveSlugs;

	const [writings, thoughts, talks] = await Promise.all([
		getCollection("writing"),
		getCollection("thought"),
		getCollection("talk"),
	]);

	liveSlugs = new Set([
		...writings.map((post) => post.id),
		...thoughts.map((post) => post.id),
		...talks.map((talk) => `talks/${talk.id}`),
	]);
	return liveSlugs;
}

function requestHost(request: Request, fallback: string): string {
	const header = request.headers.get("host");
	return (header ?? fallback).split(":")[0]?.toLowerCase() ?? fallback;
}

function wantsMarkdown(request: Request): boolean {
	if (request.method !== "GET" && request.method !== "HEAD") return false;
	const accept = request.headers.get("accept")?.toLowerCase() ?? "";
	return accept.includes("text/markdown");
}

function cacheControlFor(
	pathname: string,
	contentType: string | null,
): string | null {
	if (pathname.startsWith("/og/")) return null;

	if (
		pathname === "/robots.txt" ||
		pathname === "/llms.txt" ||
		pathname === "/llms-full.txt" ||
		pathname === "/rss.xml" ||
		pathname.startsWith("/sitemap")
	) {
		return FEED_CACHE;
	}

	if (
		contentType?.includes("text/html") ||
		contentType?.includes("text/markdown")
	) {
		// never cache error responses aggressively later; caller checks status
		return HTML_CACHE;
	}

	return null;
}

function edgeTtlFor(pathname: string, contentType: string | null): number {
	if (pathname.startsWith("/og/")) {
		return contentType?.startsWith("image/") ? EDGE_TTL_OG : 0;
	}
	const cacheControl = cacheControlFor(pathname, contentType);
	if (cacheControl === FEED_CACHE) return EDGE_TTL_FEED;
	if (cacheControl === HTML_CACHE) return EDGE_TTL_HTML;
	return 0;
}

/**
 * worker responses skip cloudflare's cdn, so s-maxage alone does nothing.
 * cache rendered output with the workers cache api instead, keyed by build,
 * path, query and html vs markdown.
 */
function edgeCacheKey(url: URL, variant: "html" | "md"): Request {
	const key = new URL(url.pathname, SITE_URL);
	key.search = url.search;
	key.searchParams.set("__build", BUILD_ID);
	key.searchParams.set("__variant", variant);
	return new Request(key.href, { method: "GET" });
}

const BROWSER_CACHE_HEADER = "x-browser-cache-control";

function fromEdge(hit: Response): Response {
	const response = new Response(hit.body, hit);
	response.headers.set("x-edge-cache", "hit");
	const browserCacheControl = response.headers.get(BROWSER_CACHE_HEADER);
	response.headers.delete(BROWSER_CACHE_HEADER);
	if (browserCacheControl) {
		response.headers.set("Cache-Control", browserCacheControl);
	} else {
		response.headers.delete("Cache-Control");
	}
	return response;
}

function edgeCache(): Cache | null {
	return typeof caches !== "undefined" && "default" in caches
		? (caches as unknown as { default: Cache }).default
		: null;
}

/**
 * the html page a .md path mirrors, or null. accept-negotiated markdown is
 * rewritten to the .md path, which runs this middleware again and gets the
 * header there.
 */
function htmlCanonicalFor(
	pathname: string,
	liveSlugs: Set<string>,
): string | null {
	if (!pathname.endsWith(".md")) return null;

	const htmlPath = pathname === "/index.md" ? "/" : pathname.slice(0, -3);
	return markdownPathFor(htmlPath, liveSlugs) === pathname
		? absoluteUrl(htmlPath)
		: null;
}

export const onRequest = defineMiddleware(async (context, next) => {
	const slugs = await getLiveSlugs();
	const pathRedirect = resolveLegacyPath(context.url.pathname, slugs);
	const isWww =
		requestHost(context.request, context.url.hostname) === "www.sanju.sh";

	if (isWww || pathRedirect) {
		const destPath = pathRedirect ?? normalizePath(context.url.pathname);
		const dest = new URL(
			destPath === "/" ? `${SITE_URL}/` : `${SITE_URL}${destPath}`,
		);
		dest.search = context.url.search;

		if (
			context.url.origin !== dest.origin ||
			context.url.pathname !== dest.pathname
		) {
			return context.redirect(dest.href, 301);
		}
	}

	const normalizedPath = normalizePath(context.url.pathname);
	const mdAlternate = markdownPathFor(normalizedPath, slugs);

	const serveMarkdown = Boolean(mdAlternate) && wantsMarkdown(context.request);
	const cache = context.request.method === "GET" ? edgeCache() : null;
	const cacheKey = cache
		? edgeCacheKey(context.url, serveMarkdown ? "md" : "html")
		: null;

	if (cache && cacheKey) {
		const hit = await cache.match(cacheKey);
		if (hit) return fromEdge(hit);
	}

	const response =
		serveMarkdown && mdAlternate
			? await context.rewrite(mdAlternate)
			: await next();

	const contentType = response.headers.get("content-type");
	const cacheControl =
		response.status >= 400
			? NO_STORE
			: cacheControlFor(context.url.pathname, contentType);

	const isHtml = contentType?.includes("text/html") ?? false;
	const isMarkdown = contentType?.includes("text/markdown") ?? false;
	const markdownCanonical =
		isMarkdown && response.status < 400
			? htmlCanonicalFor(normalizedPath, slugs)
			: null;
	const needsHeaders =
		Boolean(cacheControl) ||
		Boolean(markdownCanonical) ||
		Boolean(mdAlternate) ||
		(isHtml && response.status < 400);

	if (!needsHeaders) return storeAtEdge(response);

	const headers = new Headers(response.headers);

	if (cacheControl) {
		headers.set("Cache-Control", cacheControl);
	}

	if (mdAlternate) {
		const existingVary = headers.get("Vary");
		if (!existingVary?.toLowerCase().includes("accept")) {
			headers.set("Vary", existingVary ? `${existingVary}, Accept` : "Accept");
		}
	}

	if (markdownCanonical && !headers.get("Link")?.includes('rel="canonical"')) {
		// markdown copies point search engines back at the html page
		headers.append("Link", `<${markdownCanonical}>; rel="canonical"`);
	}

	if (isHtml && response.status < 400) {
		const links = [
			`<${SITE_URL}/llms.txt>; rel="describedby"; type="text/plain"`,
		];
		if (mdAlternate) {
			links.push(
				`<${absoluteUrl(mdAlternate)}>; rel="alternate"; type="text/markdown"`,
			);
		}
		headers.append("Link", links.join(", "));
	}

	return storeAtEdge(
		new Response(response.body, {
			status: response.status,
			statusText: response.statusText,
			headers,
		}),
	);

	function storeAtEdge(final: Response): Response {
		if (!cache || !cacheKey || final.status !== 200) return final;
		if (final.headers.has("Set-Cookie")) return final;

		const ttl = edgeTtlFor(context.url.pathname, contentType);
		if (!ttl) return final;

		// the cache api reads s-maxage for its own ttl, so keep the
		// browser-facing header aside and put it back on every hit
		const stored = new Response(final.clone().body, final);
		stored.headers.set(
			BROWSER_CACHE_HEADER,
			final.headers.get("Cache-Control") ?? "",
		);
		stored.headers.set("Cache-Control", `public, s-maxage=${ttl}`);
		context.locals.cfContext?.waitUntil(cache.put(cacheKey, stored));
		return final;
	}
});
