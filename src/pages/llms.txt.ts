import {
	formatLlmsTxt,
	getSortedContent,
	plainTextResponse,
} from "@utils/llms";
import type { APIRoute } from "astro";

export const GET: APIRoute = async () => {
	const { writings, thoughts, talks } = await getSortedContent();
	return plainTextResponse(formatLlmsTxt(writings, thoughts, talks));
};
