import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

interface Acorn {
  x: number;
  y: number;
  speed: number;
  radius: number;
  rotation: number;
  color: string;
}

const GAME_W = 400;
const ACORN_COLORS = ["#8B5E3C", "#6B4226", "#A0522D", "#D2691E"];
const GAME_H = 500;
const BEAN_Y = GAME_H - 60;
const BEAN_W = 22;
const BEAN_H = 28;

function drawMiniBean(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, BEAN_W, BEAN_H, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.beginPath();
  ctx.ellipse(x - 7, y - 10, 7, 5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(x - 8, y - 5, 4.5, 0, Math.PI * 2);
  ctx.arc(x + 8, y - 5, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a1a1a";
  ctx.beginPath();
  ctx.arc(x - 7, y - 4, 2.5, 0, Math.PI * 2);
  ctx.arc(x + 9, y - 4, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y + 7, 8, 0.3, Math.PI - 0.3);
  ctx.stroke();
}

export default function BeanBounce({
  beanColor,
  onEnd,
}: {
  beanColor: string;
  onEnd: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const beanXRef = useRef(GAME_W / 2);
  const acornsRef = useRef<Acorn[]>([]);
  const livesRef = useRef(3);
  const scoreRef = useRef(0);
  const rafRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const lastSpawnRef = useRef(0);
  const lastScoreRef = useRef(0);
  const startTimeRef = useRef(Date.now());
  const gameOverRef = useRef(false);

  const [phase, setPhase] = useState<"countdown" | "playing" | "gameover">(
    "countdown",
  );
  const [countdown, setCountdown] = useState(3);
  const [displayScore, setDisplayScore] = useState(0);
  const [displayLives, setDisplayLives] = useState(3);

  const spawnAcorn = useCallback(() => {
    const elapsed = (Date.now() - startTimeRef.current) / 1000;
    const speedMult = 1 + elapsed * 0.08;
    acornsRef.current.push({
      x: 30 + Math.random() * (GAME_W - 60),
      y: -20,
      speed: (2.5 + Math.random() * 2) * speedMult,
      radius: 10 + Math.random() * 8,
      rotation: Math.random() * Math.PI * 2,
      color: ACORN_COLORS[Math.floor(Math.random() * ACORN_COLORS.length)],
    });
  }, []);

  const endGame = useCallback(() => {
    if (gameOverRef.current) return;
    gameOverRef.current = true;
    cancelAnimationFrame(rafRef.current);
    setDisplayScore(scoreRef.current);
    setPhase("gameover");
  }, []);

  const gameLoop = useCallback(
    (ts: number) => {
      const canvas = canvasRef.current;
      if (!canvas || gameOverRef.current) return;
      const ctx = canvas.getContext("2d")!;

      // Move bean
      if (
        keysRef.current.has("ArrowLeft") ||
        keysRef.current.has("a") ||
        keysRef.current.has("A")
      ) {
        beanXRef.current = Math.max(BEAN_W + 5, beanXRef.current - 4);
      }
      if (
        keysRef.current.has("ArrowRight") ||
        keysRef.current.has("d") ||
        keysRef.current.has("D")
      ) {
        beanXRef.current = Math.min(GAME_W - BEAN_W - 5, beanXRef.current + 4);
      }

      // Spawn acorns
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      const spawnInterval = Math.max(600, 1400 - elapsed * 20);
      if (ts - lastSpawnRef.current > spawnInterval) {
        lastSpawnRef.current = ts;
        spawnAcorn();
        if (elapsed > 5) spawnAcorn(); // extra acorn after 5s
      }

      // Update acorns
      acornsRef.current = acornsRef.current.filter((a) => {
        a.y += a.speed;
        a.rotation += 0.05;
        // Check collision with bean
        const dx = a.x - beanXRef.current;
        const dy = a.y - BEAN_Y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < a.radius + BEAN_W * 0.8) {
          livesRef.current -= 1;
          setDisplayLives(livesRef.current);
          if (livesRef.current <= 0) endGame();
          return false;
        }
        return a.y < GAME_H + 30;
      });

      // Score
      if (ts - lastScoreRef.current > 1000) {
        lastScoreRef.current = ts;
        scoreRef.current += 10;
        setDisplayScore(scoreRef.current);
      }

      // Draw
      // Sky gradient
      const grad = ctx.createLinearGradient(0, 0, 0, GAME_H);
      grad.addColorStop(0, "#87CEEB");
      grad.addColorStop(1, "#E0F4FF");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, GAME_W, GAME_H);

      // Ground
      ctx.fillStyle = "#4a8c3f";
      ctx.fillRect(0, GAME_H - 30, GAME_W, 30);
      ctx.fillStyle = "#5aa84e";
      ctx.fillRect(0, GAME_H - 32, GAME_W, 4);

      // Clouds
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      for (const [cx, cy, cr] of [
        [60, 50, 30],
        [200, 30, 25],
        [320, 70, 20],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.arc(cx + cr, cy + 5, cr * 0.7, 0, Math.PI * 2);
        ctx.arc(cx - cr * 0.7, cy + 5, cr * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Acorns
      for (const a of acornsRef.current) {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.rotation);
        // Acorn body
        ctx.fillStyle = a.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, a.radius * 0.7, a.radius, 0, 0, Math.PI * 2);
        ctx.fill();
        // Cap
        ctx.fillStyle = "#5a3a1a";
        ctx.beginPath();
        ctx.ellipse(
          0,
          -a.radius * 0.7,
          a.radius * 0.85,
          a.radius * 0.4,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        // Stem
        ctx.strokeStyle = "#5a3a1a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -a.radius);
        ctx.lineTo(0, -a.radius - 8);
        ctx.stroke();
        ctx.restore();
      }

      // Bean
      drawMiniBean(ctx, beanXRef.current, BEAN_Y, beanColor);

      rafRef.current = requestAnimationFrame(gameLoop);
    },
    [beanColor, spawnAcorn, endGame],
  );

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

  // Start game loop after countdown
  useEffect(() => {
    if (phase !== "playing") return;
    startTimeRef.current = Date.now();
    gameOverRef.current = false;
    rafRef.current = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, gameLoop]);

  // Keys
  useEffect(() => {
    const KEYS = new Set(["ArrowLeft", "ArrowRight", "a", "d", "A", "D"]);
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
        {/* Header */}
        <div className="flex items-center justify-between mb-2 px-1">
          <h2 className="font-display font-bold text-xl">🌰 Bean Bounce!</h2>
          <div className="flex items-center gap-4">
            <span className="font-bold text-sm">❤️ {displayLives}</span>
            <span className="font-bold text-sm">⭐ {displayScore}</span>
            <button
              type="button"
              data-ocid="minigame.close_button"
              onClick={() => {
                cancelAnimationFrame(rafRef.current);
                onEnd(scoreRef.current);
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

          {/* Countdown overlay */}
          {phase === "countdown" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-xl">
              <div className="text-center">
                <p className="text-white font-bold text-lg mb-2">
                  Dodge the acorns!
                </p>
                <p className="text-white font-bold text-6xl">
                  {countdown > 0 ? countdown : "GO!"}
                </p>
                <p className="text-white/70 text-sm mt-2">← → or A/D to move</p>
              </div>
            </div>
          )}

          {/* Game over overlay */}
          {phase === "gameover" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-xl">
              <div className="text-center game-panel rounded-2xl p-6">
                <p className="font-display font-bold text-2xl mb-1">
                  Game Over! 💥
                </p>
                <p className="text-muted-foreground mb-3">You scored</p>
                <p className="font-bold text-5xl text-primary mb-4">
                  {displayScore}
                </p>
                <div className="flex gap-2 justify-center">
                  <button
                    type="button"
                    data-ocid="minigame.confirm_button"
                    onClick={() => onEnd(scoreRef.current)}
                    className="game-btn bg-primary text-primary-foreground font-bold px-4 py-2 rounded-xl"
                  >
                    Submit Score 🏆
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
