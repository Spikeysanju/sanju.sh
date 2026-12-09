import { getCollection } from "astro:content";
import { formatTalkMarkdown, markdownResponse } from "@utils/llms";
import type { APIRoute } from "astro";

export const GET: APIRoute = async ({ params }) => {
	const talk = (await getCollection("talk")).find((t) => t.id === params.slug);
	if (!talk) return markdownResponse("# 404, not found\n", 404);
	return markdownResponse(formatTalkMarkdown(talk));
};
