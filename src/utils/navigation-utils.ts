/**
 * 导航工具函数
 * 提供统一的页面导航功能，支持 Swup 无刷新跳转
 */

/**
 * 导航到指定页面
 * @param url 目标页面URL
 * @param options 导航选项
 */
export function navigateToPage(
	url: string,
	options?: {
		replace?: boolean;
		force?: boolean;
	},
): void {
	// 检查 URL 是否有效
	if (!url || typeof url !== "string") {
		console.warn("navigateToPage: Invalid URL provided");
		return;
	}

	// 如果是外部链接，直接跳转
	if (
		url.startsWith("http://") ||
		url.startsWith("https://") ||
		url.startsWith("//")
	) {
		window.open(url, "_blank");
		return;
	}

	// 如果是锚点链接，滚动到对应位置
	if (url.startsWith("#")) {
		const element = document.getElementById(url.slice(1));
		if (element) {
			element.scrollIntoView({ behavior: "smooth" });
		}
		return;
	}

	// 检查 Swup 是否可用
	if (typeof window !== "undefined" && window.swup) {
		try {
			// 使用 Swup 进行无刷新跳转
			if (options?.replace) {
				window.swup.navigate(url, { history: false });
			} else {
				window.swup.navigate(url);
			}
		} catch (error) {
			console.error("Swup navigation failed:", error);
			// 降级到普通跳转
			fallbackNavigation(url, options);
		}
	} else {
		// Swup 不可用时的降级处理
		fallbackNavigation(url, options);
	}
}

/**
 * 降级导航函数
 * 当 Swup 不可用时使用普通的页面跳转
 */
function fallbackNavigation(
	url: string,
	options?: {
		replace?: boolean;
		force?: boolean;
	},
): void {
	if (options?.replace) {
		window.location.replace(url);
	} else {
		window.location.href = url;
	}
}

/**
 * 检查 Swup 是否已准备就绪
 */
export function isSwupReady(): boolean {
	return typeof window !== "undefined" && !!window.swup;
}

/**
 * 等待 Swup 准备就绪
 * @param timeout 超时时间（毫秒）
 */
export function waitForSwup(timeout = 5000): Promise<boolean> {
	return new Promise((resolve) => {
		if (isSwupReady()) {
			resolve(true);
			return;
		}

		let timeoutId: ReturnType<typeof setTimeout>;

		const checkSwup = () => {
			if (isSwupReady()) {
				clearTimeout(timeoutId);
				document.removeEventListener("swup:enable", checkSwup);
				resolve(true);
			}
		};

		// 监听 Swup 启用事件
		document.addEventListener("swup:enable", checkSwup);

		// 设置超时
		timeoutId = setTimeout(() => {
			document.removeEventListener("swup:enable", checkSwup);
			resolve(false);
		}, timeout);
	});
}

/**
 * 预加载页面
 * @param url 要预加载的页面URL
 */
export function preloadPage(url: string): void {
	if (!url || typeof url !== "string") {
		return;
	}

	// 如果 Swup 可用，使用其预加载功能
	if (isSwupReady() && window.swup?.preload) {
		try {
			window.swup.preload(url);
		} catch (error) {
			console.warn("Failed to preload page:", error);
		}
	}
}

/**
 * 检查是否为同源链接
 */
function isSameOrigin(url: string): boolean {
	try {
		const parsed = new URL(url, window.location.origin);
		return parsed.origin === window.location.origin;
	} catch {
		return false;
	}
}

/**
 * 检查网络状态是否为慢速或省流量连接
 */
function isSlowConnection(): boolean {
	const conn = (
		navigator as unknown as {
			connection?: { effectiveType?: string; saveData?: boolean };
		}
	).connection;
	if (!conn) {
		return false;
	}
	return (
		Boolean(conn.saveData) ||
		conn.effectiveType === "2g" ||
		conn.effectiveType === "slow-2g"
	);
}

/**
 * 初始化链接预加载功能
 * 使用悬停/触摸意图预加载（替代全视口批量抓取，避免抢占首屏图片/字体带宽，同时点击瞬开）
 */
export function initLinkPreloading(): void {
	if (typeof window === "undefined" || isSlowConnection()) {
		return;
	}
	if ((window as unknown as { __linkPreloadBound?: boolean }).__linkPreloadBound) {
		return;
	}
	(window as unknown as { __linkPreloadBound?: boolean }).__linkPreloadBound = true;

	const preloadedUrls = new Set<string>();
	let hoverTimer: ReturnType<typeof setTimeout> | undefined;

	const shouldPrefetch = (link: HTMLAnchorElement | null): string | null => {
		if (!link || !link.href || link.target === "_blank" || link.hasAttribute("download")) {
			return null;
		}
		if ("noInstant" in link.dataset || link.hasAttribute("data-no-swup")) {
			return null;
		}
		if (!isSameOrigin(link.href)) {
			return null;
		}
		const parsed = new URL(link.href, window.location.origin);
		if (
			parsed.pathname === window.location.pathname &&
			parsed.search === window.location.search
		) {
			return null;
		}
		// 仅预加载页面路由，不预加载音视频/压缩包/图片等二进制大文件
		if (/\.(?:mp3|m4a|wav|ogg|png|jpe?g|webp|avif|gif|pdf|zip|xml|json)$/i.test(parsed.pathname)) {
			return null;
		}
		return parsed.href;
	};

	const triggerPreload = (href: string) => {
		if (preloadedUrls.has(href)) {
			return;
		}
		preloadedUrls.add(href);
		if (isSwupReady() && window.swup?.preload) {
			preloadPage(href);
		} else if (document.createElement("link").relList?.supports?.("prefetch")) {
			const linkEl = document.createElement("link");
			linkEl.rel = "prefetch";
			linkEl.as = "document";
			linkEl.href = href;
			document.head.appendChild(linkEl);
		}
	};

	document.addEventListener(
		"mouseover",
		(event) => {
			const target = event.target as HTMLElement | null;
			const link = target?.closest?.("a[href]") as HTMLAnchorElement | null;
			const href = shouldPrefetch(link);
			if (!href) return;
			clearTimeout(hoverTimer);
			hoverTimer = setTimeout(() => triggerPreload(href), 65);
		},
		{ passive: true },
	);

	document.addEventListener(
		"mouseout",
		() => {
			clearTimeout(hoverTimer);
		},
		{ passive: true },
	);

	document.addEventListener(
		"touchstart",
		(event) => {
			const target = event.target as HTMLElement | null;
			const link = target?.closest?.("a[href]") as HTMLAnchorElement | null;
			const href = shouldPrefetch(link);
			if (href) triggerPreload(href);
		},
		{ passive: true },
	);
}

/**
 * 获取当前页面路径
 */
export function getCurrentPath(): string {
	return typeof window !== "undefined" ? window.location.pathname : "";
}

/**
 * 检查是否为首页
 */
export function isHomePage(): boolean {
	const path = getCurrentPath();
	return path === "/" || path === "";
}

/**
 * 检查是否为文章页面
 */
export function isPostPage(): boolean {
	const path = getCurrentPath();
	return path.startsWith("/posts/");
}

/**
 * 检查两个路径是否相等
 */
export function pathsEqual(path1: string, path2: string): boolean {
	// 标准化路径（移除末尾斜杠）
	const normalize = (path: string) => {
		return path.endsWith("/") && path.length > 1 ? path.slice(0, -1) : path;
	};

	return normalize(path1) === normalize(path2);
}
