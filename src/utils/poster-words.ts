// types each work poster with words about the project. the words that fall
// inside the project's drawing get louder, and turn to soft chrome on hover.

const { min, max, abs, sin, cos, hypot, sqrt, floor, round, PI, exp } = Math;

type Scene = (x: number, y: number) => number;
type Rgb = [number, number, number];
type Point = [number, number];

const clamp = (x: number, a = 0, b = 1) => min(b, max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};

// shape helpers. they return a distance, below 0 is inside the shape
const line = (x: number, y: number, a: Point, b: Point, r: number) => {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const h = clamp(
		((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1),
	);
	return hypot(x - a[0] - dx * h, y - a[1] - dy * h) - r;
};
const box = (x: number, y: number, w: number, h: number, r: number) => {
	const a = abs(x) - w + r;
	const b = abs(y) - h + r;
	return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - r;
};
const rotate = (x: number, y: number, a: number): Point => [
	x * cos(a) + y * sin(a),
	y * cos(a) - x * sin(a),
];
const melt = (a: number, b: number, k: number) => {
	const h = max(k - abs(a - b), 0) / k;
	return min(a, b) - (h * h * k) / 4;
};
const spark = (x: number, y: number, r: number) =>
	max(((sqrt(abs(x)) + sqrt(abs(y))) ** 2 - r) * 0.42, hypot(x, y) - r * 0.62);

// one drawing per project, by the name in src/data. x runs -1 to 1 across
// the card and y about -0.6 to 0.6 between the title and the outcome.
const scenes: Record<string, (t: number) => Scene> = {
	// a pen tool curve being shaped
	ThisUX(t) {
		const a: Point = [-0.72, 0.34];
		const b: Point = [0.72, -0.3];
		const c: Point = [-0.3 + 0.16 * sin(t * 0.7), -0.5 + 0.1 * cos(t * 0.9)];
		const d: Point = [0.3 + 0.16 * cos(t * 0.6), 0.5 + 0.08 * sin(t * 0.8)];
		const at = (u: number, k: 0 | 1) => {
			const v = 1 - u;
			return (
				v ** 3 * a[k] +
				3 * v * v * u * c[k] +
				3 * v * u * u * d[k] +
				u ** 3 * b[k]
			);
		};
		const curve = Array.from(
			{ length: 17 },
			(_, i): Point => [at(i / 16, 0), at(i / 16, 1)],
		);
		return (x, y) => {
			let m = min(line(x, y, a, c, 0.012), line(x, y, b, d, 0.012));
			for (let i = 0; i < 16; i++)
				m = min(m, line(x, y, curve[i], curve[i + 1], 0.052));
			return min(
				m,
				box(x - a[0], y - a[1], 0.1, 0.1, 0.01),
				box(x - b[0], y - b[1], 0.1, 0.1, 0.01),
				hypot(x - c[0], y - c[1]) - 0.085,
				hypot(x - d[0], y - d[1]) - 0.085,
			);
		};
	},

	// a phone with a server rack inside, sending packets out
	Dukoi(t) {
		return (x, y) => {
			let m = abs(box(x, y, 0.34, 0.6, 0.1)) - 0.035;
			for (let i = 0; i < 4; i++) {
				const row = y + 0.38 - i * 0.25;
				let rack = box(x, row, 0.22, 0.075, 0.03);
				if (sin(t * (2 + i * 0.7) + i * 2) > -0.2)
					rack = max(rack, 0.045 - hypot(x - 0.13, row));
				const side = i % 2 ? 1 : -1;
				const f = (t * 0.28 + i * 0.37) % 1;
				const packet =
					hypot(x - side * mix(0.44, 0.95, f), row) - 0.055 * sin(f * PI);
				m = min(m, rack, packet);
			}
			return m;
		};
	},

	// a claw machine picking up apps
	DroidClaw(t) {
		const apps = [-0.5, 0, 0.5];
		const n = floor(t / 5);
		const f = (t / 5) % 1;
		const to = apps[(n * 2 + 1) % 3];
		const from = apps[(n * 2 + 2) % 3];
		const cx = mix(from, to, ease(0, 0.25, f));
		const cy = mix(-0.36, 0.1, ease(0.25, 0.45, f) - ease(0.55, 0.72, f));
		const grip = ease(0.44, 0.54, f) - ease(0.84, 0.92, f);
		const open = mix(0.25, 0.15, grip);
		let app = 0.44;
		if (f >= 0.86) app = mix(-0.02, 0.44, ease(0.86, 0.97, f));
		else if (f >= 0.5) app = cy + 0.34;
		return (x, y) => {
			const ax = abs(x - cx);
			const knee: Point = [open + 0.02, cy + 0.18];
			let m = min(
				line(x, y, [cx, -1], [cx, cy], 0.022),
				box(x - cx, y - cy, 0.13, 0.065, 0.03),
				line(ax, y, [0.09, cy + 0.03], knee, 0.035),
				line(ax, y, knee, [open - 0.06, cy + 0.34], 0.032),
			);
			for (const q of apps)
				m = min(
					m,
					box(x - q, y - (q === to ? app : 0.44), 0.125, 0.125, 0.045),
				);
			return m;
		};
	},

	// the letters ai, with a spark that keeps blinking
	DunSocial(t) {
		const turn = 1 / mix(0.8, 1, 0.5 + 0.5 * cos(t * 0.55));
		const lean = 0.1 * sin(t * 0.55);
		const big = max(0.02, 0.17 + 0.1 * sin(t * 1.7));
		const small = max(0.01, 0.09 + 0.09 * sin(t * 1.7 + 2.4));
		return (x, y) => {
			const u = (x + 0.14) * turn + y * lean;
			return min(
				line(u, y, [-0.56, 0.44], [-0.24, -0.42], 0.085),
				line(u, y, [-0.24, -0.42], [0.08, 0.44], 0.085),
				line(u, y, [-0.42, 0.17], [-0.06, 0.17], 0.06),
				line(u, y, [0.42, -0.42], [0.42, 0.44], 0.09),
				spark(x - 0.72, y + 0.4, big),
				spark(x - 0.68, y - 0.02, small),
			);
		};
	},

	// a list, one row picked up and dropped somewhere else
	SvelteDnD(t) {
		const widths = [0.5, 0.38, 0.56, 0.44];
		const n = floor(t / 4) % 12;
		const f = (t / 4) % 1;
		let order = [0, 1, 2, 3];
		let before = order;
		let held = 0;
		for (let i = 0; i <= n; i++) {
			before = order;
			order = order.slice();
			const a = i % 3;
			const b = 3 - (i % 2);
			[held] = order.splice(a, 1);
			order.splice(b, 0, held);
		}
		const lift = ease(0.08, 0.2, f) - ease(0.76, 0.88, f);
		const rows = widths.map((_, i) =>
			mix(
				-0.42 + before.indexOf(i) * 0.28,
				-0.42 + order.indexOf(i) * 0.28,
				i === held ? ease(0.25, 0.7, f) : ease(0.35, 0.65, f),
			),
		);
		const shift = 0.2 * lift;
		return (x, y) => {
			let m = 9;
			for (let i = 0; i < 4; i++)
				if (i !== held)
					m = min(
						m,
						box(x + 0.56 - widths[i], y - rows[i], widths[i], 0.088, 0.04),
					);
			const w = widths[held];
			const [rx, ry] = rotate(
				x + 0.56 - w - shift,
				y - rows[held],
				-0.1 * lift,
			);
			const row = box(rx, ry, w + 0.02 * lift, 0.088 + 0.02 * lift, 0.04);
			m = min(max(m, 0.06 * lift - row), row);
			const ux = x + 0.7 - w * 2 - shift;
			const uy = y - rows[held] - 0.03;
			const cursor = max(-ux, uy - 0.3 + ux * 0.45, ux * 0.72 - uy * 0.62);
			return min(max(m, 0.05 - cursor), cursor);
		};
	},

	// a spark that becomes a gear, then a magnifier
	SticAI(t) {
		const p = (t / 3.2) % 3;
		const i = floor(p);
		const change = ease(0.62, 1, p - i);
		const shapes: Scene[] = [
			(x, y) =>
				min(
					spark(x + 0.06, y, 1.05),
					spark(x - 0.58, y + 0.38, 0.26),
					spark(x - 0.5, y - 0.4, 0.18),
				),
			(x, y) => {
				const r = hypot(x, y);
				const teeth = clamp(
					cos((Math.atan2(y, x) + t * 0.25) * 8) * 2.2,
					-1,
					1,
				);
				return max((r - 0.43 - 0.075 * teeth) * 0.9, 0.17 - r);
			},
			(x, y) =>
				min(
					abs(hypot(x + 0.1, y + 0.1) - 0.33) - 0.07,
					line(x, y, [0.17, 0.17], [0.46, 0.46], 0.085),
				),
		];
		const now = shapes[i];
		const next = shapes[(i + 1) % 3];
		return (x, y) => (change ? mix(now(x, y), next(x, y), change) : now(x, y));
	},

	// loose people drifting in and becoming one thing
	"unitedby.ai"(t) {
		const near = ease(0, 1, 0.5 - 0.5 * cos(t * 0.5));
		const people = Array.from({ length: 9 }, (_, i) => {
			const a = i * 2.4 + t * 0.16;
			const far = mix(0.72, 0.2, near) * (0.55 + 0.45 * ((i * 0.618) % 1));
			return [cos(a) * far * 1.15, sin(a) * far * 0.8, 0.1 + 0.035 * (i % 3)];
		});
		return (x, y) =>
			people.reduce(
				(m, [px, py, r]) => melt(m, hypot(x - px, y - py) - r, 0.16),
				9,
			);
	},

	// two chain links sliding together
	Fli(t) {
		const apart = 0.27 + 0.13 * (0.5 + 0.5 * cos(t * 0.8));
		return (x, y) => {
			const [u, v] = rotate(x, y, -0.55);
			const a = abs(box(u + apart, v, 0.4, 0.215, 0.215)) - 0.06;
			const b = abs(box(u - apart, v, 0.4, 0.215, 0.215)) - 0.06;
			return v > 0 ? min(a, max(b, 0.05 - a)) : min(b, max(a, 0.05 - b));
		};
	},

	// this site inside this site inside this site
	Sanju(t) {
		const f = (t * 0.16) % 1;
		const sizes = [0, 1, 2, 3, 4].map((i) => 0.05 * 1.95 ** (i + f));
		return (x, y) =>
			sizes.reduce(
				(m, s) =>
					min(
						m,
						abs(box(x, y, s, s * 1.22, s * 0.06)) - s * 0.075,
						box(x + s * 0.42, y + s * 0.86, s * 0.34, s * 0.075, 0.01),
					),
				9,
			);
	},
};

// chrome mixed from the paper's own colour, so it stays quiet on every card
const rgb = (css: string) =>
	(css.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number) as Rgb;
const blend = (a: Rgb, b: Rgb, t: number) =>
	a.map((v, i) => mix(v, b[i], t)) as Rgb;

const STEPS = 96;
function chromeRamp(bg: Rgb, lightInk: boolean) {
	const white: Rgb = [255, 255, 255];
	const black: Rgb = [14, 14, 18];
	const cool = blend([150, 225, 255], bg, 0.12);
	const warm = blend([255, 196, 214], bg, 0.12);
	const deep = blend(bg, black, lightInk ? 0.5 : 0.55);
	let stops: Rgb[];
	if (!lightInk)
		stops = [
			black,
			deep,
			blend(bg, white, 0.85),
			deep,
			black,
			blend(deep, [90, 70, 160], 0.35),
		];
	else if (bg[0] < 40)
		stops = [white, cool, [92, 98, 112], white, warm, [150, 150, 160]];
	else stops = [white, cool, deep, white, warm, blend(bg, white, 0.45)];
	return Array.from({ length: STEPS }, (_, i) => {
		const p = (i / STEPS) * stops.length;
		const a = floor(p);
		const c = blend(stops[a], stops[(a + 1) % stops.length], ease(0, 1, p - a));
		return `rgb(${c.map(round)})`;
	});
}

const LEVELS = 6;
const LOUD = 0.72;
const IDLE_MS = 70;
const LIT_MS = 30;

function createCard(canvas: HTMLCanvasElement, index: number) {
	const paper = canvas.parentElement as HTMLElement;
	const link = paper.closest("a") as HTMLAnchorElement;
	const title = paper.querySelector("h2") as HTMLElement;
	const outcome = paper.querySelector("p") as HTMLElement;
	const g = canvas.getContext("2d");
	const scene = scenes[canvas.dataset.scene ?? ""];
	if (!g || !scene) return null;

	const words = `${canvas.dataset.words} `;
	const style = getComputedStyle(paper);
	const ink = rgb(style.color);
	const chrome = chromeRamp(rgb(style.backgroundColor), ink[0] > 128);

	let w = 0;
	let h = 0;
	let dpr = 1;
	let top = 0;
	let bottom = 0;
	let unit = 1;
	let middle = 0;
	let font = "";
	let cw = 1;
	let ch = 1;
	let cols = 0;
	let rows = 0;
	let field = new Float32Array(0);

	const card = {
		link,
		paper,
		visible: false,
		lit: false,
		/** 0 is plain ink, 1 is full chrome */
		glow: 0,
		x: 0,
		y: 1.5,
		px: 0,
		py: 1.5,
		drawnAt: 0,
		size() {
			w = paper.clientWidth;
			h = paper.clientHeight;
			dpr = min(3, devicePixelRatio || 1);
			canvas.width = w * dpr;
			canvas.height = h * dpr;
			// the drawing lives between the title and the outcome
			top = title.offsetTop + title.offsetHeight;
			bottom = outcome.offsetTop - h * 0.025;
			const room = bottom - top;
			unit = max(1, min(w / 2, room / 1.24));
			middle = bottom - unit * 0.61 - max(0, room - unit * 1.24) * 0.25;
			const px = w > 200 ? 8.4 : 6.8;
			font = `${px}px ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace`;
			g.font = font;
			cw = g.measureText("0000000000").width / 10;
			ch = px * 1.06;
			cols = Math.ceil(w / cw);
			rows = Math.ceil(h / ch);
			field = new Float32Array((cols + 2) * (rows + 2));
			card.drawnAt = 0;
		},
		draw(seconds: number) {
			const t = seconds + index * 1.7 + 1;
			const shape = scene(t);
			const stride = cols + 2;
			const cx = cw / unit;
			const cy = ch / unit;
			const xAt = (i: number) => ((i + 0.5) * cw - w / 2) / unit;
			const yAt = (j: number) => ((j + 0.5) * ch - middle) / unit;
			for (let j = -1; j <= rows; j++)
				for (let i = -1; i <= cols; i++)
					field[(j + 1) * stride + i + 1] = shape(xAt(i), yAt(j));

			g.setTransform(dpr, 0, 0, dpr, 0, 0);
			g.clearRect(0, 0, w, h);
			g.textBaseline = "middle";

			const shine: [string, number, number, number, number][] = [];
			g.font = font;
			g.fillStyle = `rgb(${ink})`;
			for (let j = 0; j < rows; j++) {
				const at = (j + 0.5) * ch;
				// keep clear of the title and the outcome
				const room =
					ease(top - ch, top + h * 0.07, at) *
					(1 - ease(bottom - ch * 0.9, bottom + ch * 0.1, at));
				if (room <= 0) continue;
				// every row starts somewhere else in the sentence and drifts
				const wobble = abs(sin(j * 311.7) * 43758.5453) % 1;
				const start = floor(t * (0.5 + 0.25 * wobble) + j * 17);
				// one string per loudness, so a row costs a few draws and not one a letter
				const ropes: string[][] = [];
				for (let i = 0; i < cols; i++) {
					const s = words[(i + start) % words.length];
					if (s === " ") continue;
					const k = (j + 1) * stride + i + 1;
					const inside = clamp(0.5 - (field[k] / cx) * 0.7);
					const shiny = card.glow * inside * room;
					if (shiny > 0.04) {
						const gx = (field[k + 1] - field[k - 1]) / (2 * cx);
						const gy = (field[k + stride] - field[k - stride]) / (2 * cy);
						const gl = hypot(gx, gy) || 1;
						const phase =
							(gy / gl - card.py) * 0.3 +
							(gx / gl) * 0.16 -
							card.px * 0.3 +
							xAt(i) * 0.34 +
							yAt(j) * 0.28 +
							t * 0.05;
						shine.push([s, i * cw, at, shiny, phase - floor(phase)]);
					}
					const alpha = mix(0.1, 0.66, inside) * room * (1 - shiny);
					if (alpha <= 0.03) continue;
					const level = min(LEVELS - 1, floor((alpha / LOUD) * LEVELS));
					ropes[level] ??= Array(cols).fill(" ");
					ropes[level][i] = s;
				}
				ropes.forEach((rope, level) => {
					g.globalAlpha = ((level + 0.6) / LEVELS) * LOUD;
					g.fillText(rope.join(""), 0, at);
				});
			}

			g.font = `bold ${font}`;
			for (const [s, x, y, alpha, phase] of shine) {
				g.globalAlpha = alpha * 0.94;
				g.fillStyle = chrome[floor(phase * (STEPS - 0.01))];
				g.fillText(s, x, y);
			}
			g.globalAlpha = 1;
		},
	};
	return card;
}

export function startPosterWords() {
	const still = matchMedia("(prefers-reduced-motion: reduce)");
	const noHover = matchMedia("(hover: none)");
	const cards = [
		...document.querySelectorAll<HTMLCanvasElement>("canvas[data-words]"),
	].flatMap((canvas, i) => createCard(canvas, i) ?? []);
	if (!cards.length) return;
	type Card = (typeof cards)[number];

	const light = (card: Card, on: boolean) => {
		card.lit = on;
		card.paper.classList.toggle("lit", on);
	};

	const sizes = new ResizeObserver((entries) => {
		for (const { target } of entries)
			cards.find((c) => c.paper === target)?.size();
	});
	const views = new IntersectionObserver((entries) => {
		for (const { target, isIntersecting } of entries) {
			const card = cards.find((c) => c.paper === target);
			if (card) card.visible = isIntersecting;
		}
	});

	for (const card of cards) {
		card.size();
		sizes.observe(card.paper);
		views.observe(card.paper);
		const follow = (e: PointerEvent) => {
			const r = card.paper.getBoundingClientRect();
			card.x = ((e.clientX - r.left) / r.width) * 2 - 1;
			card.y = ((e.clientY - r.top) / r.width) * 2;
			card.paper.style.setProperty("--mx", `${e.clientX - r.left}px`);
			card.paper.style.setProperty("--my", `${e.clientY - r.top}px`);
		};
		card.link.addEventListener("pointerenter", (e) => {
			if (e.pointerType === "touch") return;
			follow(e);
			light(card, true);
		});
		card.link.addEventListener("pointermove", (e) => {
			if (e.pointerType !== "touch") follow(e);
		});
		card.link.addEventListener("pointerleave", (e) => {
			if (e.pointerType !== "touch") light(card, false);
		});
		card.link.addEventListener("focus", () => {
			if (card.link.matches(":focus-visible")) light(card, true);
		});
		card.link.addEventListener("blur", () => light(card, false));
	}
	// the title moves once the real font is in
	document.fonts.ready.then(() => {
		for (const card of cards) card.size();
	});

	// phones have no hover, so the row nearest the middle of the screen gets the
	// chrome. it lights the left card on the way in and the right one on the way out
	let scrolled = true;
	const moved = () => {
		scrolled = true;
	};
	addEventListener("scroll", moved, { passive: true });
	addEventListener("resize", moved);
	const lightMiddle = () => {
		let best: Card | undefined;
		let bestGap = Number.POSITIVE_INFINITY;
		for (const card of cards) {
			const r = card.paper.getBoundingClientRect();
			const offset = r.top + r.height / 2 - innerHeight / 2;
			const rightSide = r.left > innerWidth / 2 - 1;
			const gap = abs(offset) + (rightSide === offset < 0 ? 0 : 1);
			if (gap < bestGap) {
				bestGap = gap;
				best = card;
			}
		}
		for (const card of cards)
			if (card.lit !== (card === best)) light(card, card === best);
	};

	let before = 0;
	const tick = (now: number) => {
		const dt = min(0.05, (now - before) / 1000);
		before = now;
		if (noHover.matches && scrolled) lightMiddle();
		scrolled = false;
		for (const card of cards) {
			if (!card.visible) continue;
			const goal = card.lit ? 1 : 0;
			const was = card.glow + card.px + card.py;
			const glide = still.matches ? 1 : 1 - exp(-dt * 6);
			card.glow =
				abs(goal - card.glow) < 0.004 ? goal : mix(card.glow, goal, glide);
			card.px = mix(card.px, card.x, glide);
			card.py = mix(card.py, card.y, glide);
			const wait = card.glow > 0 ? LIT_MS : IDLE_MS;
			const rest = still.matches
				? card.drawnAt && was === card.glow + card.px + card.py
				: now - card.drawnAt < wait;
			if (rest) continue;
			card.drawnAt = now;
			card.draw(still.matches ? 2 : now / 1000);
		}
		requestAnimationFrame(tick);
	};
	requestAnimationFrame(tick);
}
