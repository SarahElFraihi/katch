"use client";

import { useEffect } from "react";

export default function SecurityShield() {
	useEffect(() => {
		const originalOpen = window.open.bind(window);
		let isMounted = true;

		// 1. Intercepter window.open de manière réversible (restauration au démontage)
		const safeOpen = (url, target, features) => {
			if (!isMounted) return null;
			// Autorise uniquement les ouvertures explicites locales / sans URL externe piégée
			if (!url || typeof url !== "string") return null;
			const isRelative = url.startsWith("/") && !url.startsWith("//");
			if (isRelative) {
				return originalOpen(url, target, features);
			}
			console.warn("🚫 Popup externe bloquée par KATCH :", url);
			return null;
		};

		try {
			window.open = safeOpen;
		} catch {
			// Ignorer si le navigateur verrouille window.open
		}

		// 2. Bloquer les clics sur liens externes injectés dans le DOM parent
		const blockExternalLinks = (e) => {
			const target = e.target instanceof Element ? e.target : null;
			const anchor = target?.closest("a");
			if (!anchor) return;

			const href = (anchor.getAttribute("href") || "").trim();
			if (!href || href.startsWith("#") || href.startsWith("/")) return;

			try {
				const parsed = new URL(href, window.location.origin);
				const isSameOrigin = parsed.origin === window.location.origin;
				const isHttp =
					parsed.protocol === "http:" || parsed.protocol === "https:";
				if (isHttp && !isSameOrigin) {
					e.preventDefault();
					e.stopPropagation();
					console.warn("🚫 Lien externe bloqué par KATCH :", href);
				}
			} catch {
				// URL malformée : ne pas bloquer aveuglément
			}
		};

		document.addEventListener("click", blockExternalLinks, true);

		// 3. Observer les iframes/overlays publicitaires injectés hors du lecteur
		const isOverlayAd = (el) => {
			if (!(el instanceof HTMLElement)) return false;
			if (el.closest(".player-container")) return false;

			if (el.tagName === "IFRAME") {
				const src = el.getAttribute("src") || "";
				return Boolean(src && !src.startsWith("/"));
			}

			if (el.tagName === "DIV" || el.tagName === "A") {
				const style = window.getComputedStyle(el);
				const zIndex = Number.parseInt(style.zIndex, 10);
				const coversViewport =
					style.position === "fixed" &&
					!Number.isNaN(zIndex) &&
					zIndex >= 9000 &&
					(style.width === "100vw" ||
						(el.getBoundingClientRect().width >= window.innerWidth * 0.95 &&
							el.getBoundingClientRect().height >= window.innerHeight * 0.95));
				return coversViewport;
			}

			return false;
		};

		const observer = new MutationObserver((mutations) => {
			for (const mutation of mutations) {
				for (const node of mutation.addedNodes) {
					if (!(node instanceof Element)) continue;
					if (isOverlayAd(node)) {
						console.warn("🚫 Élément pub supprimé par KATCH :", node.tagName);
						node.remove();
					}
				}
			}
		});

		if (document.body) {
			observer.observe(document.body, { childList: true, subtree: true });
		}

		// 4. Garde-fou anti-blocage de scroll (utile après F12 / modales cassées)
		const restoreScrollIfStuck = () => {
			if (document.body?.style.overflow === "hidden") {
				document.body.style.overflow = "";
			}
			if (document.documentElement?.style.overflow === "hidden") {
				document.documentElement.style.overflow = "";
			}
		};

		window.addEventListener("resize", restoreScrollIfStuck);

		return () => {
			isMounted = false;
			try {
				window.open = originalOpen;
			} catch {
				// Ignorer
			}
			document.removeEventListener("click", blockExternalLinks, true);
			window.removeEventListener("resize", restoreScrollIfStuck);
			observer.disconnect();
		};
	}, []);

	return null;
}
