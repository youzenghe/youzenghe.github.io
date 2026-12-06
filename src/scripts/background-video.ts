import { backgroundMediaConfig } from "../config/backgroundWallpaper";

const root = document.documentElement;
const banner = document.querySelector<HTMLElement>('[data-background-video-slot="banner"]');
const overlay = document.querySelector<HTMLElement>('[data-background-video-slot="overlay"]');
const mobile = window.matchMedia(backgroundMediaConfig.mobileQuery);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const connection = (navigator as Navigator & {
	connection?: EventTarget & { saveData?: boolean };
}).connection;

const video = document.createElement("video");
video.defaultMuted = true;
video.muted = true;
video.loop = true;
video.playsInline = true;
video.disablePictureInPicture = true;
video.preload = "auto";

const supportedSources = backgroundMediaConfig.sources.filter(({ type }) =>
	video.canPlayType(type),
);
let host: HTMLElement | null = null;
let inView = false;
let pagePresent = true;
let failed = supportedSources.length === 0;
let sourceIndex = 0;
let playAttempt: { timeout: number } | undefined;

function cancelPlayAttempt() {
	if (!playAttempt) return;
	window.clearTimeout(playAttempt.timeout);
	playAttempt = undefined;
}

function pause() {
	cancelPlayAttempt();
	video.pause();
}

function showStillImage() {
	if (!host) return;
	failed = true;
	syncBackground();
}

function releaseSource() {
	pause();
	delete video.dataset.backgroundVideoReady;
	if (video.childElementCount) {
		video.replaceChildren();
		video.load();
	}
}

function advanceSource() {
	if (!host || !video.childElementCount) return;
	releaseSource();
	sourceIndex += 1;
	if (sourceIndex >= supportedSources.length) showStillImage();
	else updatePlayback();
}

function attachSource() {
	const { src, type } = supportedSources[sourceIndex];
	const source = document.createElement("source");
	source.src = src;
	source.type = type;
	source.addEventListener("error", () => {
		if (source.parentElement === video) advanceSource();
	}, { once: true });
	video.append(source);
}

function updatePlayback() {
	if (!host || !inView || !pagePresent || document.hidden) {
		pause();
		return;
	}
	if (playAttempt || !video.paused) return;
	if (!video.childElementCount) attachSource();

	const attempt = { timeout: window.setTimeout(advanceSource, 12_000) };
	playAttempt = attempt;
	void video.play().then(
		() => {
			if (playAttempt === attempt) cancelPlayAttempt();
		},
		(error) => {
			if (playAttempt !== attempt) return;
			if (error?.name === "NotAllowedError") showStillImage();
			else advanceSource();
		},
	);
}

const observer = typeof IntersectionObserver === "function"
	? new IntersectionObserver((entries) => {
			const current = entries.find(({ target }) => target === host);
			if (!current) return;
			inView = current.isIntersecting && current.intersectionRatio > 0;
			updatePlayback();
		}, { threshold: 0.01 })
	: null;

function getHost() {
	if (!pagePresent || failed || mobile.matches || reducedMotion.matches || connection?.saveData) {
		return null;
	}
	const mode = root.dataset.wallpaperMode;
	if (mode === "banner" || mode === "fullscreen") return banner;
	if (mode === "overlay") return overlay;
	return null;
}

function syncBackground() {
	const nextHost = getHost();
	root.dataset.backgroundVideoMotion = String(Boolean(nextHost));
	if (nextHost !== host) {
		observer?.disconnect();
		host = nextHost;
		inView = !observer;
		if (host) {
			host.append(video);
			observer?.observe(host);
		} else {
			releaseSource();
			video.remove();
		}
	}
	updatePlayback();
}

video.addEventListener("playing", () => {
	if (host && !video.paused) video.dataset.backgroundVideoReady = "";
});
video.addEventListener("error", () => {
	if (video.error) advanceSource();
});

new MutationObserver(syncBackground).observe(root, {
	attributes: true,
	attributeFilter: ["data-wallpaper-mode"],
});
for (const query of [mobile, reducedMotion]) {
	if (typeof query.addEventListener === "function") {
		query.addEventListener("change", syncBackground);
	} else {
		query.addListener(syncBackground);
	}
}
connection?.addEventListener("change", syncBackground);
document.addEventListener("visibilitychange", updatePlayback);
window.addEventListener("pagehide", () => {
	pagePresent = false;
	pause();
});
window.addEventListener("pageshow", () => {
	pagePresent = true;
	syncBackground();
});
syncBackground();
