import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

const GAME_W = 400;
const GAME_H = 500;
const TRACK_W = 280;
const TRACK_X = (GAME_W - TRACK_W) / 2;
const FINISH_Y = 60;
const START_Y = GAME_H - 80;
const BEAN_R = 20;

interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

const OBSTACLES: Obstacle[] = [
  { x: TRACK_X + 20, y: 400, w: 50, h: 20, color: "#8B5E3C" },
  { x: TRACK_X + 160, y: 340, w: 60, h: 20, color: "#6B8E23" },
  { x: TRACK_X + 60, y: 280, w: 40, h: 20, color: "#8B5E3C" },
  { x: TRACK_X + 180, y: 220, w: 55, h: 20, color: "#6B8E23" },
  { x: TRACK_X + 30, y: 160, w: 70, h: 20, color: "#8B5E3C" },
  { x: TRACK_X + 150, y: 120, w: 45, h: 20, color: "#6B8E23" },
];

function drawRaceBean(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, BEAN_R * 0.85, BEAN_R, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.beginPath();
  ctx.ellipse(x - 6, y - 8, 6, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(x - 7, y - 4, 4, 0, Math.PI * 2);
  ctx.arc(x + 7, y - 4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a1a1a";
  ctx.beginPath();
  ctx.arc(x - 6, y - 3, 2, 0, Math.PI * 2);
  ctx.arc(x + 8, y - 3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y + 5, 6, 0.3, Math.PI - 0.3);
  ctx.stroke();
}

function checkCollision(x: number, y: number): boolean {
  return OBSTACLES.some(
    (o) =>
      x + BEAN_R * 0.7 > o.x &&
      x - BEAN_R * 0.7 < o.x + o.w &&
      y + BEAN_R > o.y &&
      y - BEAN_R < o.y + o.h,
  );
}

export default function BeanRace({
  beanColor,
  onEnd,
}: {
  beanColor: string;
  onEnd: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const beanPosRef = useRef({ x: GAME_W / 2, y: START_Y });
  const keysRef = useRef<Set<string>>(new Set());
  const rafRef = useRef(0);
  const startTimeRef = useRef(0);
  const finishedRef = useRef(false);

  const [phase, setPhase] = useState<"countdown" | "playing" | "finished">(
    "countdown",
  );
  const [countdown, setCountdown] = useState(3);
  const [elapsedMs, setElapsedMs] = useState(0);

  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || finishedRef.current) return;
    const ctx = canvas.getContext("2d")!;
    const keys = keysRef.current;
    const pos = beanPosRef.current;

    // Movement
    let nx = pos.x;
    let ny = pos.y;
    const speed = 3;
    if (keys.has("ArrowLeft") || keys.has("a") || keys.has("A")) nx -= speed;
    if (keys.has("ArrowRight") || keys.has("d") || keys.has("D")) nx += speed;
    if (keys.has("ArrowUp") || keys.has("w") || keys.has("W")) ny -= speed;
    if (keys.has("ArrowDown") || keys.has("s") || keys.has("S")) ny += speed;

    // Clamp to track
    nx = Math.max(TRACK_X + BEAN_R, Math.min(TRACK_X + TRACK_W - BEAN_R, nx));
    ny = Math.max(FINISH_Y + BEAN_R, Math.min(START_Y, ny));

    // Obstacle collision
    if (!checkCollision(nx, ny)) {
      pos.x = nx;
      pos.y = ny;
    } else if (!checkCollision(nx, pos.y)) {
      pos.x = nx;
    } else if (!checkCollision(pos.x, ny)) {
      pos.y = ny;
    }

    // Check finish
    if (pos.y <= FINISH_Y + BEAN_R + 10 && !finishedRef.current) {
      finishedRef.current = true;
      const elapsed = Date.now() - startTimeRef.current;
      setElapsedMs(elapsed);
      setPhase("finished");
      cancelAnimationFrame(rafRef.current);
      return;
    }

    // Update timer
    setElapsedMs(Date.now() - startTimeRef.current);

    // Draw background
    ctx.fillStyle = "#87CEEB";
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    // Grass sides
    ctx.fillStyle = "#4a8c3f";
    ctx.fillRect(0, 0, TRACK_X, GAME_H);
    ctx.fillRect(TRACK_X + TRACK_W, 0, GAME_W - TRACK_X - TRACK_W, GAME_H);

    // Track
    ctx.fillStyle = "#c8a46e";
    ctx.fillRect(TRACK_X, 0, TRACK_W, GAME_H);
    // Track edges
    ctx.fillStyle = "#a07840";
    ctx.fillRect(TRACK_X, 0, 4, GAME_H);
    ctx.fillRect(TRACK_X + TRACK_W - 4, 0, 4, GAME_H);

    // Dashed center line
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 2;
    ctx.setLineDash([20, 15]);
    ctx.beginPath();
    ctx.moveTo(GAME_W / 2, 0);
    ctx.lineTo(GAME_W / 2, GAME_H);
    ctx.stroke();
    ctx.setLineDash([]);

    // Finish line
    ctx.fillStyle = "#FFFFFF";
    for (let i = 0; i < TRACK_W / 20; i++) {
      if (i % 2 === 0) ctx.fillRect(TRACK_X + i * 20, FINISH_Y - 10, 20, 10);
      else ctx.fillStyle = "#1a1a1a";
      ctx.fillRect(TRACK_X + i * 20, FINISH_Y - 10, 20, 10);
      ctx.fillStyle = "#FFFFFF";
    }
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#FFD700";
    ctx.fillText("🏁 FINISH!", GAME_W / 2, FINISH_Y - 18);

    // Start area
    ctx.fillStyle = "rgba(100, 200, 100, 0.3)";
    ctx.fillRect(TRACK_X, START_Y - 10, TRACK_W, 20);
    ctx.fillStyle = "#2ECC71";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("START", GAME_W / 2, START_Y + 5);

    // Obstacles
    for (const o of OBSTACLES) {
      ctx.fillStyle = o.color;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, 4);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.fillRect(o.x + 2, o.y + 2, o.w - 4, 4);
      // Rock texture
      ctx.fillStyle = "rgba(0,0,0,0.15)";
      ctx.beginPath();
      ctx.arc(o.x + o.w * 0.3, o.y + o.h / 2, 3, 0, Math.PI * 2);
      ctx.arc(o.x + o.w * 0.7, o.y + o.h / 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Decorative trees on grass sides
    for (const [tx, ty] of [
      [20, 150],
      [20, 350],
      [GAME_W - 30, 200],
      [GAME_W - 30, 400],
    ]) {
      ctx.fillStyle = "#8B5E3C";
      ctx.fillRect(tx - 3, ty, 6, 20);
      ctx.fillStyle = "#3a8c2e";
      ctx.beginPath();
      ctx.arc(tx, ty - 5, 15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bean
    drawRaceBean(ctx, pos.x, pos.y, beanColor);

    rafRef.current = requestAnimationFrame(gameLoop);
  }, [beanColor]);

  // Countdown
  useEffect(() => {
    if (phase !== "countdown") return;
    if (countdown <= 0) {
      setPhase("playing");
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, phase]);

  useEffect(() => {
    if (phase !== "playing") return;
    startTimeRef.current = Date.now();
    finishedRef.current = false;
    beanPosRef.current = { x: GAME_W / 2, y: START_Y };
    rafRef.current = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, gameLoop]);

  useEffect(() => {
    const KEYS = new Set([
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "a",
      "d",
      "w",
      "s",
      "A",
      "D",
      "W",
      "S",
    ]);
    const onDown = (e: KeyboardEvent) => {
      if (KEYS.has(e.key)) e.preventDefault();
      keysRef.current.add(e.key);
    };
    const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.key);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  const score = Math.max(0, 100000 - elapsedMs);

  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.7)" }}
    >
      <motion.div
        className="game-panel rounded-3xl overflow-hidden"
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        style={{ width: GAME_W + 32, padding: 16 }}
      >
        <div className="flex items-center justify-between mb-2 px-1">
          <h2 className="font-display font-bold text-xl">🏎️ Bean Race!</h2>
          <div className="flex items-center gap-4">
            <span className="font-bold text-sm font-mono">
              {(elapsedMs / 1000).toFixed(1)}s
            </span>
            <button
              type="button"
              data-ocid="minigame.close_button"
              onClick={() => {
                cancelAnimationFrame(rafRef.current);
                onEnd(0);
              }}
              className="text-muted-foreground hover:text-foreground font-bold"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="relative">
          <canvas
            ref={canvasRef}
            width={GAME_W}
            height={GAME_H}
            className="rounded-xl"
          />

          {phase === "countdown" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-xl">
              <div className="text-center">
                <p className="text-white font-bold text-lg mb-2">
                  Race to the finish line!
                </p>
                <p className="text-white font-bold text-6xl">
                  {countdown > 0 ? countdown : "GO!"}
                </p>
                <p className="text-white/70 text-sm mt-2">
                  WASD / Arrow keys to move
                </p>
              </div>
            </div>
          )}

          {phase === "finished" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-xl">
              <div className="text-center game-panel rounded-2xl p-6">
                <p className="font-display font-bold text-2xl mb-1">
                  You finished! 🎉
                </p>
                <p className="text-muted-foreground mb-1">
                  Time:{" "}
                  <span className="font-bold">
                    {(elapsedMs / 1000).toFixed(2)}s
                  </span>
                </p>
                <p className="text-muted-foreground mb-3">Score</p>
                <p className="font-bold text-5xl text-primary mb-4">
                  {Math.round(score)}
                </p>
                <button
                  type="button"
                  data-ocid="minigame.confirm_button"
                  onClick={() => onEnd(score)}
                  className="game-btn bg-primary text-primary-foreground font-bold px-4 py-2 rounded-xl"
                >
                  Submit Score 🏆
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
