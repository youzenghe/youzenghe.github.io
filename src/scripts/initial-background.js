// Runs synchronously in the head, before any deferred page scripts.
(() => {
	if (window.__navigationBackground) return;
	const pools = JSON.parse(document.currentScript.dataset.pools);
	const device = window.matchMedia("(max-width: 768px)").matches ? "mobile" : "desktop";
	const key = `navigation-background-${device}`;
	let previous;
	try { previous = window.sessionStorage.getItem(key); } catch { /* Storage is optional. */ }
	const pool = pools[device].filter(url => /^\/(?!\/)[^\\\s?#]+\.webp$/i.test(url));
	const choices = pool.length > 1 ? pool.filter(url => url !== previous) : pool;
	if (!choices.length) return;
	const url = choices[Math.floor(Math.random() * choices.length)];
	window.__navigationBackground = { url, device };
	// Preload the chosen hero background immediately in <head> to improve LCP without compressing image quality.
	if (typeof document.createElement === "function" && document.head && typeof document.head.appendChild === "function") {
		const preload = document.createElement("link");
		preload.rel = "preload";
		preload.as = "image";
		preload.href = url;
		preload.fetchPriority = "high";
		document.head.appendChild(preload);
	}
	try { window.sessionStorage.setItem(key, url); } catch { /* Storage is optional. */ }
})();
