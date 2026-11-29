import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

test("published CJK font uses local LXGW WenKai without legacy loli font files", () => {
	const root = new URL("../", import.meta.url);
	const config = readFileSync(new URL("astro.config.mjs", root), "utf8");
	assert.match(config, /LXGW WenKai/);
	assert.doesNotMatch(config, /loli\.(?:ttf|woff2)/i);
	assert.ok(existsSync(new URL("src/assets/fonts/LXGWWenKai-Regular.woff2", root)));
	for (const name of ["loli.ttf", "loli.woff2"]) assert.equal(existsSync(new URL(`src/assets/fonts/${name}`, root)), false);
});
