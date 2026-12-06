// Runs synchronously in the head, before any deferred page scripts.
(() => {
	const settings = document.currentScript.dataset;
	let mode = settings.defaultWallpaperMode;
	if (settings.wallpaperEnabled === "true") {
		try {
			const storedMode = window.localStorage.getItem("wallpaperMode");
			if (["banner", "fullscreen", "overlay", "none"].includes(storedMode)) {
				mode = storedMode;
			}
		} catch {
			// Use the configured default when storage is unavailable.
		}
	}

	const root = document.documentElement;
	root.dataset.wallpaperMode = mode;
	if (mode === "none") return;

	const mobile = window.matchMedia(settings.mobileQuery).matches;
	const motion = !mobile &&
		!window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
		!window.navigator.connection?.saveData;
	root.dataset.backgroundVideoMotion = String(motion);

	const isBlogHome = window.location.pathname.replace(/\/$/, "") ===
		settings.blogHomePath.replace(/\/$/, "");
	if (mode !== "overlay" && !isBlogHome && !window.matchMedia("(min-width: 1280px)").matches) {
		return;
	}

	const preload = document.createElement("link");
	preload.rel = "preload";
	preload.as = "image";
	preload.href = mobile ? settings.mobileImage : settings.videoFallback;
	if (motion) preload.href = settings.videoPoster;
	preload.fetchPriority = "high";
	document.head.appendChild(preload);
})();
