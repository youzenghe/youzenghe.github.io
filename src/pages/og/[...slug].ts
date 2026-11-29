import type { CollectionEntry } from "astro:content";
import { getCollection } from "astro:content";
import * as fs from "node:fs";
import * as path from "node:path";
import type { APIContext, GetStaticPaths } from "astro";
import satori from "satori";
import sharp from "sharp";

import { defaultFavicons } from "@/constants/icon";
import { getFeedAuthor } from "@/utils/feed-author";
import { getPostPublicDescription } from "@/utils/post-card-content";
import { removeFileExtension } from "@/utils/url-utils";

import { profileConfig, siteConfig } from "../../config";

type Weight = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;
type FontStyle = "normal" | "italic";
interface FontOptions {
	data: Buffer | ArrayBuffer;
	name: string;
	weight?: Weight;
	style?: FontStyle;
	lang?: string;
}
export const prerender = true;

export const getStaticPaths: GetStaticPaths = async () => {
	if (!siteConfig.generateOgImages) {
		return [];
	}

	const allPosts = await getCollection("posts");
	const publishedPosts = allPosts.filter((post) => !post.data.draft);

	return publishedPosts.map((post) => {
		// 将 .png 作为 catch-all 参数的一部分，避免 Astro 对
		// [...slug].png.ts 生成的严格后缀路由无法匹配尾斜杠路径。
		const slug = `${removeFileExtension(post.id)}.png`;
		return {
			params: { slug },
			props: { post },
		};
	});
};

let cachedFontData: Buffer | null = null;

async function loadLocalFonts() {
	if (!cachedFontData) {
		cachedFontData = fs.readFileSync(
			"./src/assets/fonts/ZenMaruGothic-Medium.ttf",
		);
	}
	return { regular: cachedFontData, bold: cachedFontData };
}

async function readImageAsPngDataUrl(
	candidates: string[],
): Promise<string | null> {
	for (const candidate of candidates) {
		const normalized = candidate.replace(/^\/+/, "");
		const fullPath = path.resolve("./public", normalized);
		if (!fs.existsSync(fullPath)) {
			continue;
		}
		// Satori and sharp cannot reliably decode .ico files; skip to PNG/WebP/JPG fallbacks
		if (fullPath.toLowerCase().endsWith(".ico")) {
			continue;
		}
		try {
			const pngBuffer = await sharp(fullPath).png().toBuffer();
			return `data:image/png;base64,${pngBuffer.toString("base64")}`;
		} catch {}
	}
	return null;
}

export async function GET({
	props,
}: APIContext<{ post: CollectionEntry<"posts"> }>) {
	const { post } = props;

	// The static image generator reads its font from the local source tree.
	const { regular: fontRegular, bold: fontBold } = await loadLocalFonts();

	// Convert avatar & favicon to genuine PNG data URIs so Satori/sharp never fail on WebP/AVIF/ICO
	const avatarPath = profileConfig.avatar || "/static/avatar.png";
	const avatarBase64 = await readImageAsPngDataUrl([
		avatarPath,
		"/static/avatar.png",
		"/static/profile-avatar-chibi.png",
		"/favicon/profile-avatar-chibi-64.png",
	]);

	const iconCandidates: string[] = [
		...siteConfig.favicon.map((f) => f.src),
		...defaultFavicons.map((f) => f.src),
		"/favicon/profile-avatar-chibi-64.png",
		"/static/avatar.png",
	];
	const iconBase64 = await readImageAsPngDataUrl(iconCandidates);
	const authorName = getFeedAuthor(post.data, profileConfig.name);

	const hue = siteConfig.themeColor.hue;
	const primaryColor = `hsl(${hue}, 90%, 65%)`;
	const textColor = "hsl(0, 0%, 95%)";

	const subtleTextColor = `hsl(${hue}, 10%, 75%)`;
	const backgroundColor = `hsl(${hue}, 15%, 12%)`;

	const pubDate = post.data.published.toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});

	const description = getPostPublicDescription(post.data);

	const template = {
		type: "div",
		props: {
			style: {
				height: "100%",
				width: "100%",
				display: "flex",
				flexDirection: "column",
				backgroundColor: backgroundColor,
				fontFamily:
					'"Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
				padding: "60px",
			},
			children: [
				{
					type: "div",
					props: {
						style: {
							width: "100%",
							display: "flex",
							alignItems: "center",
							gap: "20px",
						},
						children: [
							iconBase64 && {
								type: "img",
								props: {
									src: iconBase64,
									width: 48,
									height: 48,
									style: { borderRadius: "10px" },
								},
							},
							{
								type: "div",
								props: {
									style: {
										fontSize: "36px",
										fontWeight: 600,
										color: subtleTextColor,
									},
									children: siteConfig.title,
								},
							},
						].filter(Boolean),
					},
				},

				{
					type: "div",
					props: {
						style: {
							display: "flex",
							flexDirection: "column",
							justifyContent: "center",
							flexGrow: 1,
							gap: "20px",
						},
						children: [
							{
								type: "div",
								props: {
									style: {
										display: "flex",
										alignItems: "flex-start",
									},
									children: [
										{
											type: "div",
											props: {
												style: {
													width: "10px",
													height: "68px",
													backgroundColor: primaryColor,
													borderRadius: "6px",
													marginTop: "14px",
												},
											},
										},
										{
											type: "div",
											props: {
												style: {
													fontSize: "72px",
													fontWeight: 700,
													lineHeight: 1.2,
													color: textColor,
													marginLeft: "25px",
													display: "-webkit-box",
													overflow: "hidden",
													textOverflow: "ellipsis",
													lineClamp: 3,
													WebkitLineClamp: 3,
													WebkitBoxOrient: "vertical",
												},
												children: post.data.title,
											},
										},
									],
								},
							},
							description && {
								type: "div",
								props: {
									style: {
										fontSize: "32px",
										lineHeight: 1.5,
										color: subtleTextColor,
										paddingLeft: "35px",
										display: "-webkit-box",
										overflow: "hidden",
										textOverflow: "ellipsis",
										lineClamp: 2,
										WebkitLineClamp: 2,
										WebkitBoxOrient: "vertical",
									},
									children: description,
								},
							},
						].filter(Boolean),
					},
				},
				{
					type: "div",
					props: {
						style: {
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							width: "100%",
						},
						children: [
							{
								type: "div",
								props: {
									style: {
										display: "flex",
										alignItems: "center",
										gap: "20px",
									},
									children: [
										avatarBase64 && {
											type: "img",
											props: {
												src: avatarBase64,
												width: 60,
												height: 60,
												style: { borderRadius: "50%" },
											},
										},
										{
											type: "div",
											props: {
												style: {
													fontSize: "28px",
													fontWeight: 600,
													color: textColor,
												},
												children: authorName,
											},
										},
									].filter(Boolean),
								},
							},
							{
								type: "div",
								props: {
									style: {
										fontSize: "28px",
										color: subtleTextColor,
									},
									children: pubDate,
								},
							},
						],
					},
				},
			],
		},
	};

	const fonts: FontOptions[] = [];
	if (fontRegular) {
		fonts.push({
			name: "Noto Sans SC",
			data: fontRegular,
			weight: 400,
			style: "normal",
		});
	}
	if (fontBold) {
		fonts.push({
			name: "Noto Sans SC",
			data: fontBold,
			weight: 600,
			style: "normal",
		});
		fonts.push({
			name: "Noto Sans SC",
			data: fontBold,
			weight: 700,
			style: "normal",
		});
	}

	const svg = await satori(template, {
		width: 1200,
		height: 630,
		fonts,
	});

	const png = await sharp(Buffer.from(svg)).png().toBuffer();

	return new Response(new Uint8Array(png), {
		headers: {
			"Content-Type": "image/png",
			"Cache-Control": "public, max-age=31536000, immutable",
		},
	});
}
