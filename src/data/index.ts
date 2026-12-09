export const SITE_TITLE = "Sanju Sivalingam";
export const SITE_DESCRIPTION =
	"Sanju Sivalingam is a designer, engineer and founder of ThisUX. Writing on product, design, AI and building software that works.";
export const SITE_URL = "https://sanju.sh";
export const SITE_IMAGE = "/images/ogimage.png";
export const TWITTER_HANDLE = "@spikeysanju";
export const AUTHOR_NAME = "Sanju Sivalingam";
export const AUTHOR_JOB_TITLE = "Designer, engineer and founder";
export const AUTHOR_IMAGE = "/images/sanju.png";
export const AUTHOR_EMAIL = "work@sanju.sh";
/** e.164, used for whatsapp and the saved contact */
export const AUTHOR_PHONE = "+918939420381";

/** stable schema.org @id for the person entity */
export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export interface MenuItem {
	label: string;
	url: string;
}

export const menuItems: MenuItem[] = [
	{
		label: "sanju",
		url: "/",
	},
	{
		label: "writings",
		url: "/writings",
	},
	{
		label: "thoughts",
		url: "/thoughts",
	},
];

export const products = [
	{
		name: "ThisUX",
		tagline: "design-led product studio",
		url: "https://thisux.com",
		image: "/products/thisux.png",
	},
	{
		name: "DunSocial",
		tagline: "ai social media agent",
		url: "https://dunsocial.com",
		image: "/products/dunsocial.png",
	},
	{
		name: "Dukoi",
		tagline: "turn an old phone into a server",
		url: "https://dukoi.com",
		image: "/products/dukoi.png",
	},
	{
		name: "SticAI",
		tagline: "ai utility tools",
		url: "https://sticai.com",
		image: "/products/sticai.png",
	},
	{
		name: "unitedby.ai",
		tagline: "applied ai community",
		url: "https://unitedby.ai",
		image: "/products/unitedbyai.png",
	},
	{
		name: "DroidClaw",
		tagline: "android ai agent",
		url: "https://droidclaw.ai",
		image: "/products/droidclaw.png",
	},
	{
		name: "DunTasks",
		tagline: "minimal task manager",
		url: "https://duntasks.com",
		image: "/products/duntasks.png",
	},
	{
		name: "Fli.so",
		tagline: "open-source link shortener",
		url: "https://github.com/thisuxhq/fli.so",
		image: "/products/fli.png",
	},
	{
		name: "Dun",
		tagline: "focused tool suite",
		url: "https://dunsuite.com",
		image: "/products/dun.png",
	},
];

export const socialLinks = [
	{
		label: "@x",
		name: "X",
		url: "https://x.com/spikeysanju",
		me: true,
	},
	{
		label: "email",
		name: "Email",
		url: `mailto:${AUTHOR_EMAIL}`,
		me: false,
	},
	{
		label: "github",
		name: "GitHub",
		url: "https://github.com/spikeysanju",
		me: true,
	},
	{
		label: "linkedin",
		name: "LinkedIn",
		url: "https://www.linkedin.com/in/imsanju",
		me: true,
	},
	{
		label: "instagram",
		name: "Instagram",
		url: "https://instagram.com/imspikeysanju",
		me: true,
	},
];

/** home grid: each card is a coloured paper poster linking out */
export const works = [
	{
		name: "ThisUX",
		poster: "ThisUX",
		outcome: "Design & engineering studio",
		url: "https://thisux.com",
		bg: "#111",
		fg: "#fff",
	},
	{
		name: "Dukoi",
		poster: "Dukoi",
		outcome: "Turns an old phone into a server",
		url: "https://dukoi.com",
		bg: "#ff5a1f",
		fg: "#fff",
	},
	{
		name: "DroidClaw",
		poster: "Droid\nClaw",
		outcome: "An agent that uses Android",
		url: "https://droidclaw.ai",
		bg: "#1a9e55",
		fg: "#fff",
	},
	{
		name: "DunSocial",
		poster: "Dun\nSocial",
		outcome: "An agent that runs your socials",
		url: "https://dunsocial.com",
		bg: "#2b59ff",
		fg: "#fff",
	},
	{
		name: "SvelteDnD",
		poster: "Svelte\nDnD",
		outcome: "Drag and drop for Svelte",
		url: "https://github.com/thisuxhq/sveltednd",
		bg: "#e8e2d4",
		fg: "#111",
	},
	{
		name: "SticAI",
		poster: "SticAI",
		outcome: "Small AI tools for everyday tasks",
		url: "https://sticai.com",
		bg: "#ffcc00",
		fg: "#111",
	},
	{
		name: "unitedby.ai",
		poster: "united\nby.ai",
		outcome: "A community building with AI",
		url: "https://unitedby.ai",
		bg: "#6b4dff",
		fg: "#fff",
	},
	{
		name: "Fli",
		poster: "Fli",
		outcome: "Open-source short links",
		url: "https://github.com/thisuxhq/fli.so",
		bg: "#00a99d",
		fg: "#fff",
	},
	{
		name: "Sanju",
		poster: "Sanju",
		outcome: "The site you’re on, open source",
		url: "https://github.com/Spikeysanju/sanju.sh",
		bg: "#d7263d",
		fg: "#fff",
	},
];

/** public profiles used in schema.org sameAs */
export const sameAs = socialLinks
	.filter((link) => link.me)
	.map((link) => link.url);
