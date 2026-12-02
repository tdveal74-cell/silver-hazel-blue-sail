import { i as __toESM } from "../_runtime.mjs";
import { G as require_jsx_runtime, K as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as create } from "../_libs/zustand.mjs";
import { a as RotateCcw, c as DoorOpen, i as Sparkles, o as Play, r as Timer, s as Pause, t as Trophy } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-De_Md26Z.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var __defProp = Object.defineProperty;
var __exportAll = (all, no_symbols) => {
	let target = {};
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!no_symbols) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return target;
};
var useHud = create((set) => ({
	phase: "menu",
	time: 0,
	gems: 0,
	gemTotal: 0,
	best: null,
	freshBest: false,
	glError: null,
	patch: (partial) => set(partial)
}));
function formatTime(seconds) {
	const safe = Math.max(0, seconds);
	const m = Math.floor(safe / 60);
	const s = Math.floor(safe % 60);
	const cs = Math.floor((safe - Math.floor(safe)) * 100);
	return `${m}:${s.toString().padStart(2, "0")}.${cs.toString().padStart(2, "0")}`;
}
var SAVE_KEY = "mossgate-save-v1";
function loadBest() {
	try {
		const raw = localStorage.getItem(SAVE_KEY);
		if (!raw) return null;
		const data = JSON.parse(raw);
		if (data.version !== 1 || typeof data.best !== "number" || !(data.best > 0)) return null;
		return data.best;
	} catch {
		return null;
	}
}
function saveBest(best) {
	try {
		localStorage.setItem(SAVE_KEY, JSON.stringify({
			version: 1,
			best
		}));
	} catch {}
}
function MazeGame() {
	const canvasRef = (0, import_react.useRef)(null);
	const mapRef = (0, import_react.useRef)(null);
	const api = (0, import_react.useRef)(null);
	const pendingEnter = (0, import_react.useRef)(false);
	const againRef = (0, import_react.useRef)(null);
	const phase = useHud((s) => s.phase);
	const time = useHud((s) => s.time);
	const gems = useHud((s) => s.gems);
	const gemTotal = useHud((s) => s.gemTotal);
	const best = useHud((s) => s.best);
	const freshBest = useHud((s) => s.freshBest);
	const glError = useHud((s) => s.glError);
	const [mobile, setMobile] = (0, import_react.useState)(false);
	const [pop, setPop] = (0, import_react.useState)(false);
	const [live, setLive] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		const canvas = canvasRef.current;
		const map = mapRef.current;
		if (!canvas || !map) return;
		let dead = false;
		let handle = null;
		import("./engine-DxRDaN-v.mjs").then(({ mountGame }) => {
			if (dead) return;
			handle = mountGame(canvas, map);
			api.current = handle;
			if (pendingEnter.current) {
				pendingEnter.current = false;
				handle.enter();
			}
		});
		return () => {
			dead = true;
			handle?.dispose();
			if (api.current === handle) api.current = null;
		};
	}, []);
	(0, import_react.useEffect)(() => {
		const query = window.matchMedia("(pointer: coarse)");
		const sync = () => setMobile(query.matches || window.innerWidth < 820);
		sync();
		query.addEventListener("change", sync);
		window.addEventListener("resize", sync);
		return () => {
			query.removeEventListener("change", sync);
			window.removeEventListener("resize", sync);
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (gems <= 0) return;
		setPop(true);
		const id = window.setTimeout(() => setPop(false), 220);
		return () => window.clearTimeout(id);
	}, [gems]);
	(0, import_react.useEffect)(() => {
		if (phase === "won") {
			setLive(`You found the sun gate in ${formatTime(time)}.`);
			againRef.current?.focus();
		} else if (gems > 0) setLive(`${gems} of ${gemTotal} crystals pocketed.`);
	}, [
		phase,
		gems,
		gemTotal,
		time
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "fixed inset-0 touch-none overflow-hidden bg-sky text-ink select-none",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
				ref: canvasRef,
				className: "game-canvas absolute inset-0 h-full w-full"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "vignette pointer-events-none absolute inset-0 z-10" }),
			phase === "play" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute top-1/2 left-1/2 z-10 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink/70" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "sr-only",
				"aria-live": "polite",
				children: live
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `hud-pad pointer-events-none absolute inset-0 z-20 flex items-start justify-between transition-opacity duration-200 ${phase === "menu" ? "opacity-0" : "opacity-100"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col items-start gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 rounded-full bg-cream/92 px-3 py-2 text-sm font-semibold shadow-md backdrop-blur-md",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timer, {
								className: "size-4 text-moss",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "tabular-nums",
								children: formatTime(time)
							})]
						}), phase === "play" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "pointer-events-auto flex size-12 items-center justify-center rounded-full bg-cream/92 text-ink shadow-md backdrop-blur-md",
							onClick: () => api.current?.pause(),
							"aria-label": "Pause",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "size-5" })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `flex items-center gap-2 rounded-full bg-cream/92 px-3 py-2 text-sm font-semibold shadow-md backdrop-blur-md ${pop ? "gem-pop" : ""}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
							className: "size-4 text-coral",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "tabular-nums",
							children: [
								gems,
								"/",
								gemTotal || 0
							]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-hidden rounded-2xl border border-cream/30 bg-moss-deep shadow-md",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
						ref: mapRef,
						className: "block h-28 w-28 sm:h-36 sm:w-36",
						"aria-label": "Map of explored paths"
					})
				})]
			}),
			mobile && phase === "play" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "hud-pad pointer-events-none absolute inset-0 z-20 flex items-end justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Joystick, { onChange: (x, y) => api.current?.setTouchMove(x, y) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col items-end gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "pointer-events-auto h-12 rounded-full bg-gold px-5 text-sm font-semibold text-ink shadow-md",
						onPointerDown: (event) => {
							event.currentTarget.setPointerCapture(event.pointerId);
							event.preventDefault();
							api.current?.setSprint(true);
						},
						onPointerUp: () => api.current?.setSprint(false),
						onPointerCancel: () => api.current?.setSprint(false),
						children: "Sprint"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LookPad, { onLook: (dx, dy) => api.current?.addTouchLook(dx, dy) })]
				})]
			}),
			phase === "menu" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Overlay, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-semibold tracking-wide text-moss uppercase",
					children: "Garden maze"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-1 font-display text-5xl leading-none font-semibold text-balance text-ink",
					children: "Mossgate"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-3 h-1 w-12 rounded-full bg-gold" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-base leading-relaxed text-ink-soft",
					children: "Walk the sand paths, pocket every crystal, and step through the gold gate. The map fills in only where your feet have been."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm leading-relaxed text-ink-soft",
					children: "WASD walks. A and D step sideways — the mouse turns you. Shift sprints. On a phone, drag the pads."
				}),
				best !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-3 flex items-center gap-2 text-sm font-semibold text-ink",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, {
							className: "size-4 text-gold",
							"aria-hidden": "true"
						}),
						"Best ",
						formatTime(best)
					]
				}),
				glError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm font-semibold text-coral",
					children: glError
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-moss text-base font-semibold text-cream",
					onClick: () => {
						if (api.current) api.current.enter();
						else pendingEnter.current = true;
					},
					disabled: Boolean(glError),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DoorOpen, {
						className: "size-5",
						"aria-hidden": "true"
					}), "Enter the maze"]
				})
			] }) }),
			phase === "pause" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Overlay, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-semibold tracking-wide text-moss uppercase",
					children: "Paused"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-1 font-display text-4xl font-semibold text-ink",
					children: "Hold still"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-base leading-relaxed text-ink-soft",
					children: "The hedges keep your place. Click the paths, or press the button, to keep walking."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 flex flex-col gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "flex h-12 w-full items-center justify-center gap-2 rounded-full bg-moss font-semibold text-cream",
						onClick: () => api.current?.enter(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, {
							className: "size-5",
							"aria-hidden": "true"
						}), "Keep walking"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "flex h-12 w-full items-center justify-center gap-2 rounded-full bg-cream-deep font-semibold text-ink",
						onClick: () => api.current?.restart("new"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
							className: "size-5",
							"aria-hidden": "true"
						}), "New maze"]
					})]
				})
			] }) }),
			phase === "won" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Overlay, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-semibold tracking-wide text-gold uppercase",
					children: "Sun gate"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					id: "win-title",
					className: "mt-1 font-display text-4xl font-semibold text-balance text-ink",
					children: "The gate opens"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 font-display text-5xl font-semibold tabular-nums text-ink",
					children: formatTime(time)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-base text-ink-soft",
					children: gems === gemTotal && gemTotal > 0 ? "Every crystal, pocketed." : `${gems} of ${gemTotal} crystals came with you.`
				}),
				freshBest ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 flex items-center gap-2 text-sm font-semibold text-moss",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, {
						className: "size-4 text-gold",
						"aria-hidden": "true"
					}), "New best"]
				}) : best !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-sm font-semibold text-ink-soft",
					children: ["Best ", formatTime(best)]
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 flex flex-col gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						ref: againRef,
						type: "button",
						className: "flex h-12 w-full items-center justify-center gap-2 rounded-full bg-moss font-semibold text-cream",
						onClick: () => api.current?.restart("same"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, {
							className: "size-5",
							"aria-hidden": "true"
						}), "Wander again"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "flex h-12 w-full items-center justify-center gap-2 rounded-full bg-cream-deep font-semibold text-ink",
						onClick: () => api.current?.restart("new"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
							className: "size-5",
							"aria-hidden": "true"
						}), "New maze"]
					})]
				})
			] }) })
		]
	});
}
function Overlay({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-4",
		children
	});
}
function Card({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "dialog",
		"aria-modal": "true",
		className: "card-rise pointer-events-auto w-full max-w-sm rounded-card bg-cream/95 p-6 text-ink shadow-md backdrop-blur-md",
		children
	});
}
function Joystick({ onChange }) {
	const baseRef = (0, import_react.useRef)(null);
	const [knob, setKnob] = (0, import_react.useState)({
		x: 0,
		y: 0
	});
	function update(event) {
		const el = baseRef.current;
		if (!el) return;
		const rect = el.getBoundingClientRect();
		const max = rect.width / 2;
		let dx = event.clientX - (rect.left + rect.width / 2);
		let dy = event.clientY - (rect.top + rect.height / 2);
		const mag = Math.hypot(dx, dy);
		if (mag > max) {
			dx = dx / mag * max;
			dy = dy / mag * max;
		}
		setKnob({
			x: dx,
			y: dy
		});
		onChange(dx / max, -dy / max);
	}
	function end() {
		setKnob({
			x: 0,
			y: 0
		});
		onChange(0, 0);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: baseRef,
		className: "pointer-events-auto relative size-32 touch-none rounded-full border border-cream/40 bg-moss-deep/35",
		"aria-label": "Movement pad",
		onPointerDown: (event) => {
			event.currentTarget.setPointerCapture(event.pointerId);
			update(event);
		},
		onPointerMove: (event) => {
			if (event.currentTarget.hasPointerCapture(event.pointerId)) update(event);
		},
		onPointerUp: end,
		onPointerCancel: end,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "absolute top-1/2 left-1/2 size-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cream shadow-md",
			style: { transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }
		})
	});
}
function LookPad({ onLook }) {
	const active = (0, import_react.useRef)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "pointer-events-auto flex size-36 touch-none items-center justify-center rounded-full border border-cream/40 bg-moss-deep/25 text-sm font-semibold text-cream",
		"aria-label": "Look pad",
		onPointerDown: (event) => {
			active.current = true;
			event.currentTarget.setPointerCapture(event.pointerId);
		},
		onPointerMove: (event) => {
			if (!active.current) return;
			onLook(event.movementX, event.movementY);
		},
		onPointerUp: () => {
			active.current = false;
		},
		onPointerCancel: () => {
			active.current = false;
		},
		children: "Look"
	});
}
var routes_exports = /* @__PURE__ */ __exportAll({ component: () => SplitComponent });
var SplitComponent = MazeGame;
//#endregion
export { useHud as i, loadBest as n, saveBest as r, routes_exports as t };
