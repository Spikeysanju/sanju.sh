import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const whoami = defineCollection({
	loader: glob({ base: "./src/content/whoami", pattern: "**/*.{md,mdx}" }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		pubDate: z.coerce.date(),
		updatedDate: z.coerce.date().optional(),
		heroImage: z.string().optional(),
		readingTime: z.number().optional(),
	}),
});

const writing = defineCollection({
	loader: glob({ base: "./src/content/writing", pattern: "**/*.{md,mdx}" }),
	schema: z.object({
		title: z.string(),
		/** title for search results, when the headline doesn't name the thing people search for */
		seoTitle: z.string().optional(),
		description: z.string(),
		pubDate: z.coerce.date(),
		updatedDate: z.coerce.date().optional(),
		heroImage: z.string().optional(),
		readingTime: z.number().optional(),
	}),
});

const thought = defineCollection({
	loader: glob({ base: "./src/content/thought", pattern: "**/*.{md,mdx}" }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		category: z.string(),
		showTldr: z.boolean().optional(),
		pubDate: z.coerce.date(),
		updatedDate: z.coerce.date().optional(),
		readingTime: z.number().optional(),
	}),
});

/** a talk is one mdx file. every `---` in the body starts a new slide */
const talk = defineCollection({
	loader: glob({ base: "./src/content/talk", pattern: "**/*.{md,mdx}" }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		/** where it was given, shown on the card */
		event: z.string().optional(),
		date: z.coerce.date(),
		/** big text on the card, use \n to break lines. defaults to the title */
		poster: z.string().optional(),
		/** card colours, same as the home posters */
		bg: z.string().default("#111"),
		fg: z.string().default("#fff"),
		/** look of the deck. sticker is black with bold type and colourful stickers */
		theme: z.enum(["default", "sticker"]).default("default"),
	}),
});

export const collections = { writing, thought, whoami, talk };
