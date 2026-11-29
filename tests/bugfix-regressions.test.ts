import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import satori from "satori";
import sharp from "sharp";
import { defaultFavicons } from "../src/constants/icon.ts";
import { resolveLegacyDestination } from "../src/utils/legacy-navigation.mjs";
import { getPostUrlByAlias } from "../src/utils/url-utils.ts";

const read = (p: string) =>
	fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("OG generator converts avatar & favicon to real PNGs and produces valid PNG output", async () => {
	const ogSource = read("src/pages/og/[...slug].ts");
	assert.match(ogSource, /readImageAsPngDataUrl/);
	assert.match(ogSource, /\.endsWith\("\.ico"\)/);
	assert.match(ogSource, /getFeedAuthor\(post\.data, profileConfig\.name\)/);
	assert.doesNotMatch(ogSource, /favicon\.ico/);

	const font = fs.readFileSync(
		new URL("../src/assets/fonts/ZenMaruGothic-Medium.ttf", import.meta.url),
	);
	const iconPng = await sharp(
		fs.readFileSync(
			new URL(`../public${defaultFavicons[0].src}`, import.meta.url),
		),
	)
		.png()
		.toBuffer();
	const avatarPng = await sharp(
		fs.readFileSync(new URL("../public/static/avatar.webp", import.meta.url)),
	)
		.png()
		.toBuffer();

	const svg = await satori(
		{
			type: "div",
			props: {
				style: {
					display: "flex",
					width: "100%",
					height: "100%",
					backgroundColor: "#1b1d24",
					color: "#f5f5f5",
					padding: "40px",
					alignItems: "center",
					gap: "24px",
				},
				children: [
					{
						type: "img",
						props: {
							src: `data:image/png;base64,${iconPng.toString("base64")}`,
							width: 48,
							height: 48,
						},
					},
					{
						type: "img",
						props: {
							src: `data:image/png;base64,${avatarPng.toString("base64")}`,
							width: 60,
							height: 60,
						},
					},
					{
						type: "div",
						props: {
							style: { fontSize: "48px", fontWeight: 700 },
							children: "次元日记 · 分享封面测试",
						},
					},
				],
			},
		},
		{
			width: 1200,
			height: 630,
			fonts: [
				{ name: "Noto Sans SC", data: font, weight: 400, style: "normal" },
				{ name: "Noto Sans SC", data: font, weight: 700, style: "normal" },
			],
		},
	);
	const png = await sharp(Buffer.from(svg)).png().toBuffer();
	const meta = await sharp(png).metadata();
	assert.equal(meta.format, "png");
	assert.equal(meta.width, 1200);
	assert.equal(meta.height, 630);
});

test("SettingsPanel binds list and grid buttons directly instead of toggling", () => {
	const src = read("src/components/features/settings/SettingsPanel.svelte");
	assert.match(src, /function setLayout\(targetLayout: "list" \| "grid"\)/);
	assert.match(src, /onclick=\{\(\) => setLayout\("list"\)\}/);
	assert.match(src, /onclick=\{\(\) => setLayout\("grid"\)\}/);
});

test("LastModified emits explicit UTC Z timestamp and avoids innerHTML", () => {
	const src = read("src/components/features/posts/LastModified.astro");
	assert.match(src, /YYYY-MM-DDTHH:mm:ss\[Z\]/);
	assert.match(src, /\.textContent = runtimeString/);
	assert.doesNotMatch(src, /\.innerHTML\s*=/);
});

test("BackToTopHandler keeps navbar visible in overlay and none wallpaper modes", () => {
	const src = read("src/scripts/handlers/back-to-top-handler.ts");
	assert.match(src, /!document\.body\.classList\.contains\("enable-banner"\)/);
	assert.match(src, /document\.body\.classList\.contains\("no-banner-mode"\)/);
	assert.match(src, /document\.body\.classList\.contains\("wallpaper-transparent"\)/);
});

test("Swup hooks and scripts avoid v3 events, duplicate buttons, and query-string home bugs", () => {
	const hooks = read("src/scripts/core/swup-hooks.ts");
	assert.match(hooks, /extractPathname\(visit\.to\.url\)/);
	const collapse = read("src/scripts/code-collapse.js");
	assert.match(collapse, /swupHooksBound/);
	assert.match(collapse, /frame\.querySelector\("\.collapse-toggle-btn"\)/);
	assert.doesNotMatch(collapse, /swup:pageView/);
	const catBar = read("src/components/features/posts/CategoryBar.astro");
	assert.match(catBar, /getElementById\("page-overlay-title"\)/);
	assert.doesNotMatch(catBar, /swup:contentReplaced/);
});

test("landing terminal drag resets coordinates and friends copy caches original HTML", () => {
	const landingJs = read("public/js/landing.js");
	assert.match(landingJs, /terminalPosX = 0;/);
	assert.match(landingJs, /terminalPosY = 0;/);
	const friendsJs = read("public/js/friends-page-handler.js");
	assert.match(friendsJs, /button\.dataset\.originalHtml/);
	assert.match(friendsJs, /globalListenersRegistered/);
	assert.doesNotMatch(friendsJs, /swup:contentReplaced/);
});

test("SharePoster has close button, Escape handling, live theme color, and error recovery", () => {
	const src = read("src/components/misc/SharePoster.svelte");
	assert.match(src, /readLiveThemeColor/);
	assert.match(src, /errorMessage/);
	assert.match(src, /aria-label="关闭分享海报弹窗"/);
	assert.match(src, /e\.key === "Escape"/);
});

test("legacy navigation avoids duplicate query params and alias helper strips posts/ prefix", () => {
	assert.equal(
		resolveLegacyDestination("project", "?category=其他&from=old"),
		"/archive/?category=%E9%A1%B9%E7%9B%AE&from=old",
	);
	assert.equal(getPostUrlByAlias("/posts/my-alias/"), "/posts/my-alias/");
});
