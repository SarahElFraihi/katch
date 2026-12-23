"use client";

import { useRef, useState, useEffect } from "react";

export default function PlayerWrapper({
	videoUrl,
	sandboxPopups = false,
	showFrembedButton = false,
	onFrembedAction,
}) {
	const containerRef = useRef(null);
	const wakeLockRef = useRef(null);
	const [isFullscreen, setIsFullscreen] = useState(false);

	const shouldSandbox =
		Boolean(sandboxPopups) ||
		(typeof videoUrl === "string" &&
			videoUrl.includes("wwembed.wavewatch.bond"));

	const sandboxAttr = shouldSandbox
		? "allow-scripts allow-same-origin allow-forms allow-presentation"
		: undefined;

	const isFrembed =
		Boolean(showFrembedButton) ||
		(typeof videoUrl === "string" && videoUrl.includes("frembed.work"));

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
				sandbox={sandboxAttr}
				className="absolute inset-0 w-full h-full rounded-sm"
				allow="autoplay; fullscreen; picture-in-picture; screen-wake-lock"
				allowFullScreen
				referrerPolicy="origin"
			/>

			<div className="absolute bottom-2 right-2 z-50 flex items-center gap-2">
				{isFrembed && (
					<button
						type="button"
						onClick={handleFullscreen}
						aria-label="Basculer en plein écran"
						className="flex items-center gap-1.5 bg-black/85 hover:bg-red-600 text-white px-2.5 py-1.5 md:px-3 md:py-2 text-[10px] md:text-xs font-black uppercase tracking-wider rounded border border-red-600 shadow-lg shadow-black/80 transition-all duration-200 active:scale-95"
					>
						<span>{isFullscreen ? "✕" : "⛶"}</span>
						<span>{isFullscreen ? "Quitter" : "Plein Écran"}</span>
					</button>
				)}
			</div>
		</div>
	);
}
