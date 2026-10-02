"use client";

import { useRef, useState, useEffect } from "react";

export default function PlayerWrapper({ videoUrl }) {
	const containerRef = useRef(null);
	const wakeLockRef = useRef(null);
	const [isFullscreen, setIsFullscreen] = useState(false);

	// 1. Détection de l'état plein écran sur tous types d'appareils (tablette, iOS, PC, mobile)
	useEffect(() => {
		const onFullscreenChange = () => {
			setIsFullscreen(
				!!document.fullscreenElement ||
					!!document.webkitFullscreenElement ||
					!!document.mozFullScreenElement ||
					!!document.msFullscreenElement,
			);
		};

		document.addEventListener("fullscreenchange", onFullscreenChange);
		document.addEventListener("webkitfullscreenchange", onFullscreenChange);
		document.addEventListener("mozfullscreenchange", onFullscreenChange);
		document.addEventListener("MSFullscreenChange", onFullscreenChange);

		return () => {
			document.removeEventListener("fullscreenchange", onFullscreenChange);
			document.removeEventListener(
				"webkitfullscreenchange",
				onFullscreenChange,
			);
			document.removeEventListener("mozfullscreenchange", onFullscreenChange);
			document.removeEventListener("MSFullscreenChange", onFullscreenChange);
		};
	}, []);

	// 2. Maintien de l'écran allumé (Wake Lock API)
	useEffect(() => {
		const requestWakeLock = async () => {
			if ("wakeLock" in navigator && !wakeLockRef.current) {
				try {
					wakeLockRef.current = await navigator.wakeLock.request("screen");
					wakeLockRef.current.addEventListener("release", () => {
						wakeLockRef.current = null;
					});
				} catch (err) {
					console.warn("Screen Wake Lock impossible :", err);
				}
			}
		};

		const releaseWakeLock = async () => {
			if (wakeLockRef.current) {
				try {
					await wakeLockRef.current.release();
				} catch {
					// Ignorer si déjà libéré
				}
				wakeLockRef.current = null;
			}
		};

		requestWakeLock();

		const handleVisibilityChange = () => {
			if (document.visibilityState === "visible") {
				requestWakeLock();
			}
		};

		document.addEventListener("visibilitychange", handleVisibilityChange);

		return () => {
			releaseWakeLock();
			document.removeEventListener("visibilitychange", handleVisibilityChange);
		};
	}, [videoUrl]);

	// 3. Bascule universelle en plein écran (PC, Mac, tablettes iPad / Android, mobiles)
	const handleFullscreen = () => {
		const elem = containerRef.current;
		const isCurrentlyFullscreen =
			!!document.fullscreenElement ||
			!!document.webkitFullscreenElement ||
			!!document.mozFullScreenElement ||
			!!document.msFullscreenElement;

		if (!isCurrentlyFullscreen) {
			if (elem?.requestFullscreen) {
				elem.requestFullscreen();
			} else if (elem?.webkitRequestFullscreen) {
				elem.webkitRequestFullscreen();
			} else if (elem?.mozRequestFullScreen) {
				elem.mozRequestFullScreen();
			} else if (elem?.msRequestFullscreen) {
				elem.msRequestFullscreen();
			}
		} else {
			if (document.exitFullscreen) {
				document.exitFullscreen();
			} else if (document.webkitExitFullscreen) {
				document.webkitExitFullscreen();
			} else if (document.mozCancelFullScreen) {
				document.mozCancelFullScreen();
			} else if (document.msExitFullscreen) {
				document.msExitFullscreen();
			}
		}
	};

	return (
		<div
			ref={containerRef}
			className="player-container relative w-full aspect-video bg-zinc-900 border border-red-900/30 rounded-sm shadow-[0_0_30px_rgba(220,38,38,0.1)] group select-none"
		>
			<iframe
				key={videoUrl}
				src={videoUrl}
				className="absolute inset-0 w-full h-full rounded-sm"
				allow="autoplay; fullscreen; picture-in-picture; screen-wake-lock"
				allowFullScreen
				referrerPolicy="origin"
			/>

			{/* Bouton Plein Écran Universel (visible et interactif sur tout type d'écran) */}
			<button
				type="button"
				onClick={handleFullscreen}
				aria-label="Basculer en plein écran"
				className="absolute top-2 right-2 z-50 flex items-center gap-1.5 bg-black/85 hover:bg-red-600 text-white px-2.5 py-1.5 md:px-3 md:py-2 text-[10px] md:text-xs font-black uppercase tracking-wider rounded border border-red-600 shadow-lg shadow-black/80 transition-all duration-200 active:scale-95"
			>
				<span>{isFullscreen ? "✕" : "⛶"}</span>
				<span>{isFullscreen ? "Quitter" : "Plein Écran"}</span>
			</button>
		</div>
	);
}
