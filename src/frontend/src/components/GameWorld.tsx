import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Player } from "../backend.d";
import { useActor } from "../hooks/useActor";
import BeanBounce from "./BeanBounce";
import BeanRace from "./BeanRace";
import LeaderboardModal from "./LeaderboardModal";
import VoiceChat from "./VoiceChat";

// World constants
const WORLD_W = 2400;
const WORLD_H = 1800;
const PLAYER_SPEED = 3;
const SPAWN_X = 1200;
const SPAWN_Y = 900;
const PATH_Y = 900;
const PATH_X = 1200;

type DeviceMode = "mobile" | "pc";

interface PlayerInfo {
  name: string;
  color: string;
}
interface LocalPlayer {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
}
interface RemotePlayer {
  id: string;
  name: string;
  color: string;
  x: number; // current rendered position (lerped)
  y: number;
  targetX: number; // server-reported position
  targetY: number;
}

// Deterministic decoration positions
const TREES = [
  { x: 180, y: 140 },
  { x: 450, y: 200 },
  { x: 720, y: 80 },
  { x: 900, y: 300 },
  { x: 1400, y: 120 },
  { x: 1650, y: 250 },
  { x: 1900, y: 80 },
  { x: 2100, y: 200 },
  { x: 2300, y: 350 },
  { x: 200, y: 600 },
  { x: 400, y: 750 },
  { x: 600, y: 1100 },
  { x: 300, y: 1300 },
  { x: 150, y: 1600 },
  { x: 500, y: 1500 },
  { x: 800, y: 1700 },
  { x: 1400, y: 1600 },
  { x: 1700, y: 1750 },
  { x: 2000, y: 1650 },
  { x: 2200, y: 1500 },
  { x: 2350, y: 1700 },
  { x: 1900, y: 1100 },
  { x: 2100, y: 700 },
  { x: 2250, y: 500 },
  { x: 100, y: 1000 },
  { x: 700, y: 400 },
  { x: 1600, y: 700 },
  { x: 1800, y: 1300 },
];

const FLOWERS = [
  { x: 320, y: 120, c: "#FF6B6B" },
  { x: 560, y: 300, c: "#FFD93D" },
  { x: 820, y: 180, c: "#FF8E53" },
  { x: 1050, y: 240, c: "#A8E063" },
  { x: 1380, y: 180, c: "#FF6B6B" },
  { x: 1550, y: 80, c: "#C77DFF" },
  { x: 1780, y: 200, c: "#FFD93D" },
  { x: 2050, y: 300, c: "#FF6B6B" },
  { x: 2180, y: 100, c: "#A8E063" },
  { x: 280, y: 680, c: "#C77DFF" },
  { x: 450, y: 860, c: "#FFD93D" },
  { x: 350, y: 1100, c: "#FF6B6B" },
  { x: 480, y: 1380, c: "#A8E063" },
  { x: 280, y: 1500, c: "#FF8E53" },
  { x: 650, y: 1600, c: "#C77DFF" },
  { x: 900, y: 1720, c: "#FFD93D" },
  { x: 1300, y: 1750, c: "#FF6B6B" },
  { x: 1580, y: 1650, c: "#A8E063" },
  { x: 1850, y: 1580, c: "#C77DFF" },
  { x: 2050, y: 1450, c: "#FFD93D" },
  { x: 2300, y: 1600, c: "#FF6B6B" },
  { x: 2350, y: 800, c: "#A8E063" },
  { x: 2200, y: 550, c: "#FF8E53" },
  { x: 2050, y: 900, c: "#C77DFF" },
  { x: 1750, y: 550, c: "#FFD93D" },
  { x: 1500, y: 400, c: "#FF6B6B" },
  { x: 1100, y: 1650, c: "#A8E063" },
  { x: 950, y: 500, c: "#C77DFF" },
  { x: 1050, y: 1400, c: "#FF8E53" },
  { x: 850, y: 780, c: "#FFD93D" },
];

const GRASS_PATCHES: { x: number; y: number }[] = [];
for (let i = 0; i < 180; i++) {
  GRASS_PATCHES.push({
    x: (i * 137.5) % (WORLD_W - 60),
    y: (i * 97.3) % (WORLD_H - 40),
  });
}

// --- Canvas drawing helpers ---
function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = "#8B5E3C";
  ctx.fillRect(x - 5, y - 10, 10, 30);
  ctx.fillStyle = "#3a8c2e";
  ctx.beginPath();
  ctx.arc(x, y - 20, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4aa83a";
  ctx.beginPath();
  ctx.arc(x - 8, y - 26, 16, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
) {
  ctx.strokeStyle = "#5a9e3a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + 10);
  ctx.lineTo(x, y - 2);
  ctx.stroke();
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(
      x + Math.cos(angle) * 5,
      y - 2 + Math.sin(angle) * 5,
      4,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.fillStyle = "#FFE566";
  ctx.beginPath();
  ctx.arc(x, y - 2, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawSign(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = "#8B5E3C";
  ctx.fillRect(x + 55, y + 35, 8, 40);
  ctx.fillStyle = "#F5DEB3";
  ctx.strokeStyle = "#8B5E3C";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, 120, 40, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#5a3010";
  ctx.font = "bold 14px 'Bricolage Grotesque', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("🫘 BEAN TOWN", x + 60, y + 26);
}

function drawFence(ctx: CanvasRenderingContext2D) {
  const gap = 40;
  ctx.strokeStyle = "#c8a46e";
  ctx.lineWidth = 3;
  for (const yy of [8, 22]) {
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.lineTo(WORLD_W, yy);
    ctx.stroke();
  }
  for (const yy of [WORLD_H - 22, WORLD_H - 8]) {
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.lineTo(WORLD_W, yy);
    ctx.stroke();
  }
  for (const xx of [8, 22]) {
    ctx.beginPath();
    ctx.moveTo(xx, 0);
    ctx.lineTo(xx, WORLD_H);
    ctx.stroke();
  }
  for (const xx of [WORLD_W - 22, WORLD_W - 8]) {
    ctx.beginPath();
    ctx.moveTo(xx, 0);
    ctx.lineTo(xx, WORLD_H);
    ctx.stroke();
  }
  ctx.fillStyle = "#a07840";
  for (let x = 0; x < WORLD_W; x += gap) {
    ctx.fillRect(x - 2, 0, 4, 30);
    ctx.fillRect(x - 2, WORLD_H - 30, 4, 30);
  }
  for (let y = 30; y < WORLD_H - 30; y += gap) {
    ctx.fillRect(0, y - 2, 30, 4);
    ctx.fillRect(WORLD_W - 30, y - 2, 30, 4);
  }
}

function buildWorldCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#4a8c3f";
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  ctx.fillStyle = "#3e7a35";
  for (const p of GRASS_PATCHES) {
    ctx.fillRect(p.x, p.y, 45, 32);
  }

  ctx.fillStyle = "#56a648";
  for (const p of GRASS_PATCHES.slice(0, 80)) {
    ctx.fillRect(p.x + 20, p.y + 15, 20, 15);
  }

  ctx.fillStyle = "#a07840";
  ctx.fillRect(0, PATH_Y - 70, WORLD_W, 140);
  ctx.fillRect(PATH_X - 70, 0, 140, WORLD_H);

  ctx.fillStyle = "#8B6030";
  ctx.fillRect(0, PATH_Y - 72, WORLD_W, 4);
  ctx.fillRect(0, PATH_Y + 68, WORLD_W, 4);
  ctx.fillRect(PATH_X - 72, 0, 4, WORLD_H);
  ctx.fillRect(PATH_X + 68, 0, 4, WORLD_H);

  ctx.fillStyle = "#c89a5a";
  for (let i = 0; i < 60; i++) {
    const px = (i * 247 + 50) % WORLD_W;
    const py = PATH_Y - 60 + ((i * 53) % 120);
    ctx.beginPath();
    ctx.arc(px, py, 3 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 40; i++) {
    const px = PATH_X - 65 + ((i * 37) % 130);
    const py = (i * 317 + 80) % WORLD_H;
    ctx.beginPath();
    ctx.arc(px, py, 3 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  for (const t of TREES) {
    const onPath = Math.abs(t.y - PATH_Y) < 80 || Math.abs(t.x - PATH_X) < 80;
    if (!onPath) drawTree(ctx, t.x, t.y);
  }
  for (const f of FLOWERS) {
    const onPath = Math.abs(f.y - PATH_Y) < 80 || Math.abs(f.x - PATH_X) < 80;
    if (!onPath) drawFlower(ctx, f.x, f.y, f.c);
  }

  drawSign(ctx, PATH_X - 160, PATH_Y - 220);
  drawSign(ctx, PATH_X + 70, PATH_Y - 220);

  ctx.fillStyle = "rgba(255, 220, 100, 0.3)";
  ctx.beginPath();
  ctx.ellipse(SPAWN_X, SPAWN_Y, 60, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,200,50,0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();

  drawFence(ctx);

  return canvas;
}

function drawBean(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  name: string,
  isLocal: boolean,
  scale = 1,
) {
  const bw = 22 * scale;
  const bh = 28 * scale;

  ctx.save();

  if (isLocal) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
  }

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, bw, bh, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 1.5 * scale;
  ctx.stroke();

  ctx.shadowBlur = 0;

  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.ellipse(
    x - bw * 0.3,
    y - bh * 0.3,
    bw * 0.3,
    bh * 0.18,
    -0.4,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(x - bw * 0.35, y - bh * 0.1, 5 * scale, 0, Math.PI * 2);
  ctx.arc(x + bw * 0.35, y - bh * 0.1, 5 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1a1a1a";
  ctx.beginPath();
  ctx.arc(x - bw * 0.3, y - bh * 0.08, 2.8 * scale, 0, Math.PI * 2);
  ctx.arc(x + bw * 0.4, y - bh * 0.08, 2.8 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(x - bw * 0.25, y - bh * 0.12, 1.2 * scale, 0, Math.PI * 2);
  ctx.arc(x + bw * 0.45, y - bh * 0.12, 1.2 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = 2 * scale;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x, y + bh * 0.15, bw * 0.5, 0.3, Math.PI - 0.3);
  ctx.stroke();

  ctx.restore();

  const nameY = y - bh - 8;
  ctx.font = `bold ${11 * scale}px 'Bricolage Grotesque', sans-serif`;
  ctx.textAlign = "center";
  const textW = ctx.measureText(name).width + 10;
  ctx.fillStyle = isLocal ? "rgba(255,220,50,0.85)" : "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.roundRect(x - textW / 2, nameY - 12 * scale, textW, 16 * scale, 4);
  ctx.fill();
  ctx.fillStyle = isLocal ? "#5a3010" : "#1a1a1a";
  ctx.fillText(name, x, nameY);
}

export default function GameWorld({
  playerInfo,
  deviceMode,
  onLeave,
}: {
  playerInfo: PlayerInfo;
  deviceMode: DeviceMode;
  onLeave: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const { actor } = useActor();

  const localRef = useRef<LocalPlayer>({
    id: "",
    name: playerInfo.name,
    color: playerInfo.color,
    x: SPAWN_X,
    y: SPAWN_Y,
  });
  // Use Map for O(1) lookup and smooth lerp updates
  const remotePlayersRef = useRef<Map<string, RemotePlayer>>(new Map());
  const keysRef = useRef<Set<string>>(new Set());
  const rafRef = useRef<number>(0);
  const joinedRef = useRef(false);
  const lastServerSyncRef = useRef(0);
  const lastHeartbeatRef = useRef(0);

  const [color, setColor] = useState(playerInfo.color);
  const [playerCount, setPlayerCount] = useState(1);
  const [miniGame, setMiniGame] = useState<"bounce" | "race" | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showPlayerList, setShowPlayerList] = useState(false);
  const [showVoice, setShowVoice] = useState(false);
  const [onlinePlayers, setOnlinePlayers] = useState<RemotePlayer[]>([]);

  // Join game on mount
  useEffect(() => {
    if (!actor || joinedRef.current) return;
    joinedRef.current = true;
    actor
      .joinGame(playerInfo.name, playerInfo.color)
      .then((player: Player) => {
        localRef.current.id = player.id;
        localRef.current.x = typeof player.x === "number" ? player.x : SPAWN_X;
        localRef.current.y = typeof player.y === "number" ? player.y : SPAWN_Y;
      })
      .catch(console.error);
  }, [actor, playerInfo]);

  // Poll remote players at 200ms for lower latency
  useEffect(() => {
    if (!actor) return;
    const poll = setInterval(async () => {
      try {
        const players = await actor.getPlayers();
        const myId = localRef.current.id;
        const map = remotePlayersRef.current;

        // Track which ids came back so we can remove stale ones
        const activeIds = new Set<string>();

        for (const p of players as Player[]) {
          if (p.id === myId) continue;
          activeIds.add(p.id);
          const existing = map.get(p.id);
          if (existing) {
            // Update targets only -- x/y lerp toward these each frame
            existing.targetX = p.x;
            existing.targetY = p.y;
            existing.color = p.color;
            existing.name = p.name;
          } else {
            // New player: initialize rendered position at target
            map.set(p.id, {
              id: p.id,
              name: p.name,
              color: p.color,
              x: p.x,
              y: p.y,
              targetX: p.x,
              targetY: p.y,
            });
          }
        }

        // Remove players who left
        for (const id of map.keys()) {
          if (!activeIds.has(id)) map.delete(id);
        }

        setPlayerCount(players.length || 1);
        setOnlinePlayers(Array.from(map.values()));
      } catch {
        /* ignore */
      }
    }, 200);
    return () => clearInterval(poll);
  }, [actor]);

  // Build world canvas once
  useEffect(() => {
    worldCanvasRef.current = buildWorldCanvas();
  }, []);

  // Game loop with lerp interpolation for remote players
  const gameLoop = useCallback(
    (timestamp: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const local = localRef.current;
      const keys = keysRef.current;

      // Movement
      let moved = false;
      if (keys.has("ArrowLeft") || keys.has("a") || keys.has("A")) {
        local.x = Math.max(30, local.x - PLAYER_SPEED);
        moved = true;
      }
      if (keys.has("ArrowRight") || keys.has("d") || keys.has("D")) {
        local.x = Math.min(WORLD_W - 30, local.x + PLAYER_SPEED);
        moved = true;
      }
      if (keys.has("ArrowUp") || keys.has("w") || keys.has("W")) {
        local.y = Math.max(30, local.y - PLAYER_SPEED);
        moved = true;
      }
      if (keys.has("ArrowDown") || keys.has("s") || keys.has("S")) {
        local.y = Math.min(WORLD_H - 30, local.y + PLAYER_SPEED);
        moved = true;
      }

      // Sync position every 100ms when moving (faster than before)
      if (
        moved &&
        actor &&
        local.id &&
        timestamp - lastServerSyncRef.current > 100
      ) {
        lastServerSyncRef.current = timestamp;
        actor
          .updatePosition(local.id, Math.round(local.x), Math.round(local.y))
          .catch(() => {});
      }

      // Heartbeat every 3s
      if (actor && local.id && timestamp - lastHeartbeatRef.current > 3000) {
        lastHeartbeatRef.current = timestamp;
        actor.heartbeat(local.id).catch(() => {});
      }

      // Lerp remote players toward their server targets each frame
      const LERP = 0.15;
      for (const p of remotePlayersRef.current.values()) {
        p.x += (p.targetX - p.x) * LERP;
        p.y += (p.targetY - p.y) * LERP;
      }

      // Camera
      const cw = canvas.width;
      const ch = canvas.height;
      const camX = Math.max(0, Math.min(WORLD_W - cw, local.x - cw / 2));
      const camY = Math.max(0, Math.min(WORLD_H - ch, local.y - ch / 2));

      // Draw world
      ctx.clearRect(0, 0, cw, ch);
      if (worldCanvasRef.current) {
        ctx.drawImage(worldCanvasRef.current, camX, camY, cw, ch, 0, 0, cw, ch);
      }

      // Draw remote players (lerped positions)
      for (const p of remotePlayersRef.current.values()) {
        const sx = p.x - camX;
        const sy = p.y - camY;
        if (sx > -40 && sx < cw + 40 && sy > -40 && sy < ch + 40) {
          drawBean(ctx, sx, sy, p.color, p.name, false);
        }
      }

      // Draw local player
      drawBean(
        ctx,
        local.x - camX,
        local.y - camY,
        local.color,
        local.name,
        true,
      );

      rafRef.current = requestAnimationFrame(gameLoop);
    },
    [actor],
  );

  // Start/stop game loop
  useEffect(() => {
    if (miniGame !== null) {
      cancelAnimationFrame(rafRef.current);
      return;
    }
    rafRef.current = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [gameLoop, miniGame]);

  // Canvas resize
  useEffect(() => {
    const resize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  // Key events
  useEffect(() => {
    const GAME_KEYS = new Set([
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "w",
      "a",
      "s",
      "d",
      "W",
      "A",
      "S",
      "D",
    ]);
    const onDown = (e: KeyboardEvent) => {
      if (GAME_KEYS.has(e.key)) e.preventDefault();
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

  const handleColorChange = useCallback(
    async (newColor: string) => {
      setColor(newColor);
      localRef.current.color = newColor;
      if (actor && localRef.current.id) {
        await actor.changeColor(localRef.current.id, newColor).catch(() => {});
      }
    },
    [actor],
  );

  const handleMiniGameEnd = useCallback(
    async (gameName: string, score: number) => {
      setMiniGame(null);
      if (actor && localRef.current.id) {
        await actor
          .submitScore(localRef.current.id, gameName, BigInt(Math.round(score)))
          .catch(() => {});
      }
    },
    [actor],
  );

  // Mobile joystick state
  const [joystick, setJoystick] = useState<{
    active: boolean;
    dir: string | null;
  }>({ active: false, dir: null });
  const mobileKeyRef = useRef<string | null>(null);

  const startMobileKey = (key: string) => {
    if (mobileKeyRef.current) keysRef.current.delete(mobileKeyRef.current);
    mobileKeyRef.current = key;
    keysRef.current.add(key);
    setJoystick({ active: true, dir: key });
  };
  const stopMobileKey = () => {
    if (mobileKeyRef.current) keysRef.current.delete(mobileKeyRef.current);
    mobileKeyRef.current = null;
    setJoystick({ active: false, dir: null });
  };

  const controlsHint =
    deviceMode === "mobile"
      ? "Use the D-pad to move"
      : "WASD or Arrow Keys to move";

  return (
    <div className="fixed inset-0 overflow-hidden select-none">
      {/* Main game canvas */}
      <canvas ref={canvasRef} className="block" style={{ cursor: "none" }} />

      {/* Mini-game overlays */}
      <AnimatePresence>
        {miniGame === "bounce" && (
          <motion.div
            key="bounce"
            className="fixed inset-0 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <BeanBounce
              beanColor={color}
              onEnd={(score) => handleMiniGameEnd("BeanBounce", score)}
            />
          </motion.div>
        )}
        {miniGame === "race" && (
          <motion.div
            key="race"
            className="fixed inset-0 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <BeanRace
              beanColor={color}
              onEnd={(score) => handleMiniGameEnd("BeanRace", score)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* HUD: Player count */}
      <div className="fixed top-3 left-3 z-30 game-panel rounded-xl px-3 py-1.5 flex items-center gap-2">
        <span className="text-lg">🫘</span>
        <span className="font-bold text-sm text-foreground">Bean Town</span>
        <span className="text-xs bg-primary/20 text-primary font-bold px-2 py-0.5 rounded-full">
          {playerCount} online
        </span>
      </div>

      {/* HUD: Controls hint */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-30 game-panel rounded-xl px-3 py-1 text-xs font-semibold text-muted-foreground">
        {controlsHint}
      </div>

      {/* Top-right: Player list toggle */}
      <div className="fixed top-3 right-3 z-30">
        <button
          type="button"
          data-ocid="players.open_modal_button"
          onClick={() => setShowPlayerList(!showPlayerList)}
          className="game-panel rounded-xl px-3 py-2 font-bold text-sm flex items-center gap-2 game-btn"
        >
          👥 Players
        </button>
      </div>

      {/* Player list panel */}
      <AnimatePresence>
        {showPlayerList && (
          <motion.div
            key="playerlist"
            className="fixed top-14 right-3 z-30 game-panel rounded-xl p-3 min-w-40 max-w-56"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            data-ocid="players.panel"
          >
            <p className="font-bold text-xs mb-2 text-muted-foreground uppercase tracking-wide">
              Online Beans
            </p>
            <div className="space-y-1.5">
              <div
                data-ocid="players.item.1"
                className="flex items-center gap-2"
              >
                <div
                  className="w-4 h-4 rounded-full border-2 border-white/50"
                  style={{ backgroundColor: color }}
                />
                <span className="text-sm font-bold text-foreground">
                  {playerInfo.name}
                </span>
                <span className="text-xs text-accent-foreground bg-accent/30 px-1 rounded">
                  you
                </span>
              </div>
              {onlinePlayers.map((p, i) => (
                <div
                  key={p.id}
                  data-ocid={`players.item.${i + 2}`}
                  className="flex items-center gap-2"
                >
                  <div
                    className="w-4 h-4 rounded-full border-2 border-white/50"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="text-sm font-semibold text-foreground">
                    {p.name}
                  </span>
                </div>
              ))}
              {onlinePlayers.length === 0 && (
                <p
                  data-ocid="players.empty_state"
                  className="text-xs text-muted-foreground italic"
                >
                  No other beans yet!
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom bar */}
      <div className="fixed bottom-4 left-0 right-0 z-30 flex items-end justify-between px-4 pointer-events-none">
        {/* Bottom-left: Color picker */}
        <div className="pointer-events-auto relative">
          <button
            type="button"
            data-ocid="color.open_modal_button"
            onClick={() => setShowColorPicker(!showColorPicker)}
            className="game-panel rounded-2xl px-4 py-2.5 font-bold text-sm flex items-center gap-2 game-btn"
          >
            <div
              className="w-5 h-5 rounded-full border-2 border-border"
              style={{ backgroundColor: color }}
            />
            🎨 Color
          </button>
          <AnimatePresence>
            {showColorPicker && (
              <ColorPickerPanel
                currentColor={color}
                onChange={handleColorChange}
                onClose={() => setShowColorPicker(false)}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Bottom-center: Mini games + Voice + Joystick */}
        <div className="pointer-events-auto flex flex-col items-center gap-2">
          {/* Mobile joystick: shown when deviceMode is mobile */}
          {deviceMode === "mobile" && (
            <MobileJoystick
              onStart={startMobileKey}
              onStop={stopMobileKey}
              active={joystick.dir}
            />
          )}
          <div className="flex gap-2">
            <button
              type="button"
              data-ocid="voice.toggle"
              onClick={() => setShowVoice(!showVoice)}
              className="game-panel rounded-2xl px-3 py-2.5 font-bold text-sm game-btn"
            >
              🎙️ Voice
            </button>
            <button
              type="button"
              data-ocid="minigames.open_modal_button"
              onClick={() => setMiniGame("bounce")}
              className="game-panel rounded-2xl px-4 py-2.5 font-bold text-sm game-btn"
              style={{
                background:
                  "linear-gradient(135deg, rgba(91,158,71,0.9), rgba(61,122,52,0.9))",
              }}
            >
              🎮 Mini Games
            </button>
          </div>
        </div>

        {/* Bottom-right: Leaderboard + Leave */}
        <div className="pointer-events-auto flex flex-col gap-2 items-end">
          <button
            type="button"
            data-ocid="leaderboard.open_modal_button"
            onClick={() => setShowLeaderboard(true)}
            className="game-panel rounded-2xl px-4 py-2.5 font-bold text-sm game-btn"
          >
            🏆 Leaderboard
          </button>
          <button
            type="button"
            data-ocid="nav.button"
            onClick={onLeave}
            className="game-panel rounded-2xl px-3 py-2 text-xs font-semibold text-muted-foreground game-btn"
          >
            ← Leave
          </button>
        </div>
      </div>

      {/* Leaderboard modal */}
      {showLeaderboard && (
        <LeaderboardModal onClose={() => setShowLeaderboard(false)} />
      )}

      {/* Voice chat */}
      <AnimatePresence>
        {showVoice && (
          <motion.div
            key="voice"
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            data-ocid="voice.panel"
          >
            <VoiceChat
              players={onlinePlayers}
              onClose={() => setShowVoice(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Color Picker Panel ---
const PICKER_COLORS = [
  "#E74C3C",
  "#C0392B",
  "#E67E22",
  "#D35400",
  "#F1C40F",
  "#F39C12",
  "#2ECC71",
  "#27AE60",
  "#1ABC9C",
  "#16A085",
  "#3498DB",
  "#2980B9",
  "#9B59B6",
  "#8E44AD",
  "#E91E63",
  "#C2185B",
  "#FF6B35",
  "#00BCD4",
  "#8BC34A",
  "#FF5722",
  "#607D8B",
  "#795548",
  "#FF9800",
  "#9C27B0",
];

function ColorPickerPanel({
  currentColor,
  onChange,
  onClose,
}: {
  currentColor: string;
  onChange: (c: string) => void;
  onClose: () => void;
}) {
  const [custom, setCustom] = useState("");
  return (
    <motion.div
      className="absolute bottom-full mb-2 left-0 game-panel rounded-2xl p-3 w-64 pop-in"
      data-ocid="color.panel"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
    >
      <div className="flex items-center justify-between mb-2">
        <p className="font-bold text-sm">🎨 Pick Color</p>
        <button
          type="button"
          onClick={onClose}
          data-ocid="color.close_button"
          className="text-muted-foreground hover:text-foreground text-lg leading-none"
        >
          ×
        </button>
      </div>
      <div className="grid grid-cols-6 gap-1.5 mb-3">
        {PICKER_COLORS.map((c) => (
          <button
            type="button"
            key={c}
            onClick={() => {
              onChange(c);
              setCustom("");
            }}
            className="w-8 h-8 rounded-full border-4 hover:scale-110 transition-transform"
            style={{
              backgroundColor: c,
              borderColor: currentColor === c ? "#1a1a1a" : "transparent",
            }}
          />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-full border-2 border-border flex-shrink-0"
          style={{ backgroundColor: currentColor }}
        />
        <input
          data-ocid="color.input"
          className="flex-1 h-8 rounded-lg border border-border bg-background px-2 text-sm font-mono"
          placeholder="#hex"
          value={custom}
          onChange={(e) => {
            setCustom(e.target.value);
            if (/^#[0-9a-fA-F]{6}$/.test(e.target.value))
              onChange(e.target.value);
          }}
          maxLength={7}
        />
      </div>
    </motion.div>
  );
}

// Mobile Joystick
function MobileJoystick({
  onStart,
  onStop,
  active,
}: {
  onStart: (key: string) => void;
  onStop: () => void;
  active: string | null;
}) {
  const dirs = [
    { key: "ArrowUp", label: "↑", col: "col-start-2 row-start-1" },
    { key: "ArrowLeft", label: "←", col: "col-start-1 row-start-2" },
    { key: "ArrowDown", label: "↓", col: "col-start-2 row-start-2" },
    { key: "ArrowRight", label: "→", col: "col-start-3 row-start-2" },
  ];
  return (
    <div className="grid grid-cols-3 grid-rows-2 gap-1">
      {dirs.map((d) => (
        <button
          type="button"
          key={d.key}
          className={`${d.col} w-12 h-12 rounded-xl font-bold text-lg game-panel game-btn ${
            active === d.key ? "opacity-100 scale-95" : "opacity-70"
          }`}
          onTouchStart={(e) => {
            e.preventDefault();
            onStart(d.key);
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            onStop();
          }}
          onMouseDown={() => onStart(d.key)}
          onMouseUp={onStop}
          onMouseLeave={onStop}
        >
          {d.label}
        </button>
      ))}
    </div>
  );
}
