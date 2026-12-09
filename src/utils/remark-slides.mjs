/**
 * splits a talk into slides. every `---` in a file under src/content/talk
 * starts a new slide, and each slide becomes a <section class="slide">.
 * imports and exports stay at the top level so mdx still works.
 */
const KEEP_AT_ROOT = new Set(["yaml", "toml", "mdxjsEsm"]);

export function remarkSlides() {
	return (tree, file) => {
		const path = (file.path ?? file.history?.[0] ?? "").replaceAll("\\", "/");
		if (!path.includes("/content/talk/")) return;

		const root = [];
		const slides = [[]];
		for (const node of tree.children) {
			if (KEEP_AT_ROOT.has(node.type)) root.push(node);
			else if (node.type === "thematicBreak") slides.push([]);
			else slides.at(-1).push(node);
		}

		tree.children = [
			...root,
			...slides
				.filter((children) => children.length > 0)
				.map((children) => ({
					type: "slide",
					children,
					data: { hName: "section", hProperties: { className: ["slide"] } },
				})),
		];
	};
}
