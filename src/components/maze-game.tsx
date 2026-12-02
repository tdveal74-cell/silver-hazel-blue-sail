import { useEffect, useRef, useState, type ReactNode } from "react";
import { DoorOpen, Pause, Play, RotateCcw, Sparkles, Timer, Trophy } from "lucide-react";
import { formatTime, useHud } from "@/game/store";
import type { GameHandle } from "@/game/engine";

export function MazeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const api = useRef<GameHandle | null>(null);
  const pendingEnter = useRef(false);
  const againRef = useRef<HTMLButtonElement>(null);
  const phase = useHud((s) => s.phase);
  const time = useHud((s) => s.time);
  const gems = useHud((s) => s.gems);
  const gemTotal = useHud((s) => s.gemTotal);
  const best = useHud((s) => s.best);
  const freshBest = useHud((s) => s.freshBest);
  const glError = useHud((s) => s.glError);
  const [mobile, setMobile] = useState(false);
  const [pop, setPop] = useState(false);
  const [live, setLive] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current;
    const map = mapRef.current;
    if (!canvas || !map) return;
    let dead = false;
    let handle: GameHandle | null = null;
    void import("@/game/engine").then(({ mountGame }) => {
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

  useEffect(() => {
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

  useEffect(() => {
    if (gems <= 0) return;
    setPop(true);
    const id = window.setTimeout(() => setPop(false), 220);
    return () => window.clearTimeout(id);
  }, [gems]);

  useEffect(() => {
    if (phase === "won") {
      setLive(`You found the sun gate in ${formatTime(time)}.`);
      againRef.current?.focus();
    } else if (gems > 0) {
      setLive(`${gems} of ${gemTotal} crystals pocketed.`);
    }
  }, [phase, gems, gemTotal, time]);

  return (
    <main className="fixed inset-0 touch-none overflow-hidden bg-sky text-ink select-none">
      <canvas ref={canvasRef} className="game-canvas absolute inset-0 h-full w-full" />
      <div className="vignette pointer-events-none absolute inset-0 z-10" />
      {phase === "play" && (
        <div className="pointer-events-none absolute top-1/2 left-1/2 z-10 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink/70" />
      )}
      <p className="sr-only" aria-live="polite">
        {live}
      </p>

      <div
        className={`hud-pad pointer-events-none absolute inset-0 z-20 flex items-start justify-between transition-opacity duration-200 ${
          phase === "menu" ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="flex flex-col items-start gap-2">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-full bg-cream/92 px-3 py-2 text-sm font-semibold shadow-md backdrop-blur-md">
              <Timer className="size-4 text-moss" aria-hidden="true" />
              <span className="tabular-nums">{formatTime(time)}</span>
            </div>
            {phase === "play" && (
              <button
                type="button"
                className="pointer-events-auto flex size-12 items-center justify-center rounded-full bg-cream/92 text-ink shadow-md backdrop-blur-md"
                onClick={() => api.current?.pause()}
                aria-label="Pause"
              >
                <Pause className="size-5" />
              </button>
            )}
          </div>
          <div
            className={`flex items-center gap-2 rounded-full bg-cream/92 px-3 py-2 text-sm font-semibold shadow-md backdrop-blur-md ${
              pop ? "gem-pop" : ""
            }`}
          >
            <Sparkles className="size-4 text-coral" aria-hidden="true" />
            <span className="tabular-nums">
              {gems}/{gemTotal || 0}
            </span>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-cream/30 bg-moss-deep shadow-md">
          <canvas
            ref={mapRef}
            className="block h-28 w-28 sm:h-36 sm:w-36"
            aria-label="Map of explored paths"
          />
        </div>
      </div>

      {mobile && phase === "play" && (
        <div className="hud-pad pointer-events-none absolute inset-0 z-20 flex items-end justify-between">
          <Joystick onChange={(x, y) => api.current?.setTouchMove(x, y)} />
          <div className="flex flex-col items-end gap-3">
            <button
              type="button"
              className="pointer-events-auto h-12 rounded-full bg-gold px-5 text-sm font-semibold text-ink shadow-md"
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                event.preventDefault();
                api.current?.setSprint(true);
              }}
              onPointerUp={() => api.current?.setSprint(false)}
              onPointerCancel={() => api.current?.setSprint(false)}
            >
              Sprint
            </button>
            <LookPad onLook={(dx, dy) => api.current?.addTouchLook(dx, dy)} />
          </div>
        </div>
      )}

      {phase === "menu" && (
        <Overlay>
          <Card>
            <p className="text-sm font-semibold tracking-wide text-moss uppercase">Garden maze</p>
            <h1 className="mt-1 font-display text-5xl leading-none font-semibold text-balance text-ink">
              Mossgate
            </h1>
            <div className="mt-3 h-1 w-12 rounded-full bg-gold" />
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              Walk the sand paths, pocket every crystal, and step through the gold gate. The map
              fills in only where your feet have been.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              WASD walks. A and D step sideways — the mouse turns you. Shift sprints. On a phone, drag
              the pads.
            </p>
            {best !== null && (
              <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-ink">
                <Trophy className="size-4 text-gold" aria-hidden="true" />
                Best {formatTime(best)}
              </p>
            )}
            {glError && <p className="mt-3 text-sm font-semibold text-coral">{glError}</p>}
            <button
              type="button"
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-moss text-base font-semibold text-cream"
              onClick={() => {
                if (api.current) api.current.enter();
                else pendingEnter.current = true;
              }}
              disabled={Boolean(glError)}
            >
              <DoorOpen className="size-5" aria-hidden="true" />
              Enter the maze
            </button>
          </Card>
        </Overlay>
      )}

      {phase === "pause" && (
        <Overlay>
          <Card>
            <p className="text-sm font-semibold tracking-wide text-moss uppercase">Paused</p>
            <h2 className="mt-1 font-display text-4xl font-semibold text-ink">Hold still</h2>
            <p className="mt-3 text-base leading-relaxed text-ink-soft">
              The hedges keep your place. Click the paths, or press the button, to keep walking.
            </p>
            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-moss font-semibold text-cream"
                onClick={() => api.current?.enter()}
              >
                <Play className="size-5" aria-hidden="true" />
                Keep walking
              </button>
              <button
                type="button"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-cream-deep font-semibold text-ink"
                onClick={() => api.current?.restart("new")}
              >
                <RotateCcw className="size-5" aria-hidden="true" />
                New maze
              </button>
            </div>
          </Card>
        </Overlay>
      )}

      {phase === "won" && (
        <Overlay>
          <Card>
            <p className="text-sm font-semibold tracking-wide text-gold uppercase">Sun gate</p>
            <h2 id="win-title" className="mt-1 font-display text-4xl font-semibold text-balance text-ink">
              The gate opens
            </h2>
            <p className="mt-4 font-display text-5xl font-semibold tabular-nums text-ink">
              {formatTime(time)}
            </p>
            <p className="mt-2 text-base text-ink-soft">
              {gems === gemTotal && gemTotal > 0
                ? "Every crystal, pocketed."
                : `${gems} of ${gemTotal} crystals came with you.`}
            </p>
            {freshBest ? (
              <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-moss">
                <Trophy className="size-4 text-gold" aria-hidden="true" />
                New best
              </p>
            ) : best !== null ? (
              <p className="mt-2 text-sm font-semibold text-ink-soft">Best {formatTime(best)}</p>
            ) : null}
            <div className="mt-5 flex flex-col gap-3">
              <button
                ref={againRef}
                type="button"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-moss font-semibold text-cream"
                onClick={() => api.current?.restart("same")}
              >
                <Play className="size-5" aria-hidden="true" />
                Wander again
              </button>
              <button
                type="button"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-cream-deep font-semibold text-ink"
                onClick={() => api.current?.restart("new")}
              >
                <RotateCcw className="size-5" aria-hidden="true" />
                New maze
              </button>
            </div>
          </Card>
        </Overlay>
      )}
    </main>
  );
}

function Overlay({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-4">
      {children}
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="card-rise pointer-events-auto w-full max-w-sm rounded-card bg-cream/95 p-6 text-ink shadow-md backdrop-blur-md"
    >
      {children}
    </div>
  );
}

function Joystick({ onChange }: { onChange: (x: number, y: number) => void }) {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  function update(event: React.PointerEvent) {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const max = rect.width / 2;
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const mag = Math.hypot(dx, dy);
    if (mag > max) {
      dx = (dx / mag) * max;
      dy = (dy / mag) * max;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / max, -dy / max);
  }

  function end() {
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  }

  return (
    <div
      ref={baseRef}
      className="pointer-events-auto relative size-32 touch-none rounded-full border border-cream/40 bg-moss-deep/35"
      aria-label="Movement pad"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        update(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) update(event);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div
        className="absolute top-1/2 left-1/2 size-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cream shadow-md"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}

function LookPad({ onLook }: { onLook: (dx: number, dy: number) => void }) {
  const active = useRef(false);
  return (
    <div
      className="pointer-events-auto flex size-36 touch-none items-center justify-center rounded-full border border-cream/40 bg-moss-deep/25 text-sm font-semibold text-cream"
      aria-label="Look pad"
      onPointerDown={(event) => {
        active.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!active.current) return;
        onLook(event.movementX, event.movementY);
      }}
      onPointerUp={() => {
        active.current = false;
      }}
      onPointerCancel={() => {
        active.current = false;
      }}
    >
      Look
    </div>
  );
}
