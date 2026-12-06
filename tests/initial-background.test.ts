import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

function seedVideoBackground({
	mode,
	width = 1440,
	touch = false,
	reducedMotion = false,
	saveData = false,
	pathname = "/blog/",
}: {
	mode: string;
	width?: number;
	touch?: boolean;
	reducedMotion?: boolean;
	saveData?: boolean;
	pathname?: string;
}) {
	const source = readFileSync(
		new URL("../src/scripts/initial-background.js", import.meta.url),
		"utf8",
	);
	const dataset: Record<string, string> = {};
	const preloaded: string[] = [];
	const mobileQuery = "(max-width: 768px), (hover: none) and (pointer: coarse)";
	const media = new Map([
		["(max-width: 768px)", width <= 768],
		[mobileQuery, width <= 768 || touch],
		["(min-width: 1280px)", width >= 1280],
		["(prefers-reduced-motion: reduce)", reducedMotion],
	]);
	const window = {
		matchMedia: (query: string) => ({ matches: media.get(query) ?? false }),
		location: { pathname },
		navigator: { connection: { saveData } },
		localStorage: { getItem: () => mode },
	};
	vm.runInNewContext(source, {
		window,
		document: {
			documentElement: { dataset },
			currentScript: {
				dataset: {
					defaultWallpaperMode: "fullscreen",
					wallpaperEnabled: "true",
					blogHomePath: "/blog/",
					videoPoster: "/poster.webp",
					videoFallback: "/clear.webp",
					mobileImage: "/mobile.webp",
					mobileQuery,
				},
			},
			createElement: () => ({}),
			head: { appendChild: (link: { href: string }) => preloaded.push(link.href) },
		},
	});
	return { dataset, preloaded };
}

test("all desktop wallpaper modes with motion preload the video poster", () => {
	for (const mode of ["banner", "fullscreen", "overlay"]) {
		const { dataset, preloaded } = seedVideoBackground({ mode });
		assert.equal(dataset.wallpaperMode, mode);
		assert.equal(dataset.backgroundVideoMotion, "true");
		assert.deepEqual(preloaded, ["/poster.webp"]);
	}
});

test("desktop static playback preferences prioritize the clear background", () => {
	for (const preference of [{ reducedMotion: true }, { saveData: true }]) {
		const { dataset, preloaded } = seedVideoBackground({ mode: "banner", ...preference });
		assert.equal(dataset.backgroundVideoMotion, "false");
		assert.deepEqual(preloaded, ["/clear.webp"]);
	}
});

test("mobile uses the single static image at the shared breakpoint", () => {
	for (const device of [{ width: 768 }, { width: 844, touch: true }]) {
		const { dataset, preloaded } = seedVideoBackground({ mode: "fullscreen", ...device });
		assert.equal(dataset.backgroundVideoMotion, "false");
		assert.deepEqual(preloaded, ["/mobile.webp"]);
	}
});

test("the hidden fullscreen banner on a narrow article preloads no background", () => {
	const { preloaded } = seedVideoBackground({ mode: "fullscreen", width: 1000, pathname: "/posts/x/" });
	assert.deepEqual(preloaded, []);
});

test("none preloads no background", () => {
	assert.deepEqual(seedVideoBackground({ mode: "none" }).preloaded, []);
});
