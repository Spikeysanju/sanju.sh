import {
	formatTalksIndexMarkdown,
	getSortedContent,
	markdownResponse,
} from "@utils/llms";
import type { APIRoute } from "astro";

export const GET: APIRoute = async () => {
	const { talks } = await getSortedContent();
	return markdownResponse(formatTalksIndexMarkdown(talks));
};
