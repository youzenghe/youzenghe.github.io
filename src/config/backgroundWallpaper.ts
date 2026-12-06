import type { FullscreenWallpaperConfig } from "../types/config";

const mediaPath = "/assets/background-video/v1";

export const backgroundMediaConfig = {
	mobileQuery: "(max-width: 768px), (hover: none) and (pointer: coarse)",
	poster: mediaPath + "/bg-poster.webp",
	desktopImage: mediaPath + "/bg-fallback-clear.webp",
	mobileImage: mediaPath + "/mobile-v2.webp",
	sources: [
		{ src: mediaPath + "/bg-av1.webm", type: 'video/webm; codecs="av01.0.08M.08"' },
		{ src: mediaPath + "/bg-vp9.webm", type: 'video/webm; codecs="vp9"' },
		{ src: mediaPath + "/bg-h264.mp4", type: 'video/mp4; codecs="avc1.640029"' },
	],
};

export const fullscreenWallpaperConfig: FullscreenWallpaperConfig = {
	enable: true,
	src: {
		desktop: backgroundMediaConfig.desktopImage,
		mobile: backgroundMediaConfig.mobileImage,
	},
	position: "center",
	zIndex: -1,
	opacity: 0.8,
	blur: 1,
	switchable: true,
	overlay: {
		opacity: 0.8, // 壁纸不透明度，0-1
		blur: 1.5, // 背景模糊半径（px）
		cardOpacity: 0.8, // 卡片不透明度，0-1
		switchable: {
			opacity: true,
			blur: true,
			cardOpacity: true,
		},
	},
	fullscreen: {
		switchable: {
			opacity: true,
			blur: true,
		},
	},
};
