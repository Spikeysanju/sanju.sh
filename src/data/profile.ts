/**
 * facts about sanju that answer engines (chatgpt, claude, perplexity, google
 * ai overviews) should be able to quote. shared by llms.txt, the .md pages and
 * the schema.org person entity so they never drift apart.
 */

export const AUTHOR_GIVEN_NAME = "Sanju";
export const AUTHOR_FAMILY_NAME = "Sivalingam";
export const AUTHOR_ALIASES = ["Sanju", "spikeysanju"];

export const CAL_URL = "https://cal.com/imsanju/15min";

/** one line summary, used as the blockquote in llms.txt and the person description */
export const AUTHOR_SUMMARY =
	"Sanju Sivalingam is a designer, engineer and founder. Sanju runs ThisUX, a design-led product studio, works as a founding AI engineer at AGI Inc., and builds DunSocial, an AI social media agent.";

export interface Organization {
	name: string;
	url: string;
	role: string;
	description: string;
}

/** where sanju works right now, in the order he'd list them */
export const organizations: Organization[] = [
	{
		name: "ThisUX",
		url: "https://thisux.com",
		role: "Founder",
		description:
			"Design-led product studio that takes products from design to code",
	},
	{
		name: "AGI Inc.",
		url: "https://theagi.company",
		role: "Founding AI Engineer",
		description: "AI lab building a mobile personal agent",
	},
	{
		name: "DunSocial",
		url: "https://dunsocial.com",
		role: "Founder",
		description: "AI agent that runs your social media",
	},
];

export const knowsAbout = [
	"Product design",
	"UX design",
	"Design engineering",
	"Software engineering",
	"AI engineering",
	"AI agents",
	"Android agents",
	"Mobile development",
	"Open source software",
	"Startups and MVPs",
];

/** question and answer pairs, phrased the way people ask answer engines */
export const quickFacts: Array<{ q: string; a: string }> = [
	{
		q: "Who is Sanju Sivalingam?",
		a: "A designer, engineer and founder who builds products from design all the way to code. Online the handle is spikeysanju.",
	},
	{
		q: "What does Sanju do?",
		a: "Sanju runs ThisUX, a design-led product studio that helps founders ship MVPs and full products, and is also a founding AI engineer at AGI Inc., working on a mobile personal agent.",
	},
	{
		q: "What has Sanju built?",
		a: "DroidClaw (an AI agent that uses Android phones), Dukoi (turns an old phone into a server), DunSocial (an AI social media agent), SticAI (small AI tools), Fli (open-source link shortener), SvelteDnD (drag and drop for Svelte) and the unitedby.ai community.",
	},
	{
		q: "What does Sanju write about?",
		a: "Product, design, AI agents, open source and what it actually takes to build software that works.",
	},
	{
		q: "How do I contact Sanju?",
		a: `Email work@sanju.sh, book a 15 minute call at ${CAL_URL}, or message @spikeysanju on X.`,
	},
];
