(() => {
	const versionKey = "acg-blog:preferences-version";
	const version = "background-20261206";

	function refresh(storage, keys, prefix) {
		if (storage.getItem(versionKey) === version) return;
		for (const key of keys) storage.removeItem(key);
		if (prefix) {
			for (let i = storage.length - 1; i >= 0; i--) {
				const key = storage.key(i);
				if (key?.startsWith(prefix)) storage.removeItem(key);
			}
		}
		storage.setItem(versionKey, version);
	}

	try {
		refresh(window.localStorage, [
			"theme",
			"hue",
			"wallpaperMode",
			"overlayOpacity",
			"overlayBlur",
			"overlayCardOpacity",
			"fullscreenOpacity",
			"fullscreenBlur",
			"wavesEnabled",
			"bannerTitleEnabled",
			"bannerCarouselEnabled",
			"sakuraEnabled",
			"postListLayout",
			"music-player-volume",
		], "announcementClosed:");
	} catch {
		// Browser storage may be unavailable.
	}

	try {
		refresh(window.sessionStorage, [
			"postListLayout",
			"navigation-background-desktop",
			"navigation-background-mobile",
		]);
	} catch {
		// Each tab can migrate its session settings independently.
	}
})();
