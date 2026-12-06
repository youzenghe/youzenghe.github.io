import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

function makeStorage(data) {
	const values = new Map(Object.entries(data));
	return {
		get length() {
			return values.size;
		},
		key: (index) => Array.from(values.keys())[index] ?? null,
		getItem: (key) => values.get(key) ?? null,
		setItem: (key, value) => values.set(key, value),
		removeItem: (key) => values.delete(key),
	};
}

function openBlog(window) {
	const source = readFileSync(
		new URL("../src/scripts/refresh-browser-preferences.js", import.meta.url),
		"utf8",
	);
	vm.runInNewContext(source, { window });
}

test("opening the new release clears old blog preferences once", () => {
	const localStorage = makeStorage({
		theme: "light",
		wallpaperMode: "none",
		hue: "153",
		postListLayout: "grid",
		"announcementClosed:previous": "true",
		"announcementClosed:older": "true",
		ds_sessions: "conversation backup",
	});
	const sessionStorage = makeStorage({
		postListLayout: "grid",
		"navigation-background-desktop": "/assets/bg-pool/desktop/0.webp",
		"page-password-example": "saved access",
	});
	openBlog({ localStorage, sessionStorage });
	for (const key of ["theme", "wallpaperMode", "hue", "postListLayout", "announcementClosed:previous", "announcementClosed:older"]) {
		assert.equal(localStorage.getItem(key), null);
	}
	assert.equal(sessionStorage.getItem("postListLayout"), null);
	assert.equal(sessionStorage.getItem("navigation-background-desktop"), null);
	assert.equal(localStorage.getItem("ds_sessions"), "conversation backup");
	assert.equal(sessionStorage.getItem("page-password-example"), "saved access");

	localStorage.setItem("theme", "light");
	sessionStorage.setItem("postListLayout", "grid");
	openBlog({ localStorage, sessionStorage });
	assert.equal(localStorage.getItem("theme"), "light");
	assert.equal(sessionStorage.getItem("postListLayout"), "grid");

	const previouslyOpenTab = makeStorage({ postListLayout: "grid" });
	openBlog({ localStorage, sessionStorage: previouslyOpenTab });
	assert.equal(previouslyOpenTab.getItem("postListLayout"), null);
	assert.equal(localStorage.getItem("theme"), "light");
});

test("each storage can reset when the other one is unavailable", () => {
	const sessionStorage = makeStorage({ postListLayout: "grid" });
	openBlog({
		get localStorage() { throw new Error("Storage denied"); },
		sessionStorage,
	});
	assert.equal(sessionStorage.getItem("postListLayout"), null);
});

test("preferences reset before the initial background and theme are read", () => {
	const layout = readFileSync(new URL("../src/layouts/Layout.astro", import.meta.url), "utf8");
	const reset = layout.indexOf("data-preferences-reset");
	assert.ok(reset > 0);
	assert.ok(reset < layout.indexOf("<InitialBackground"));
	assert.ok(reset < layout.indexOf("<HeadTags"));
});
