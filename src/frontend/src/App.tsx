import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import GameWorld from "./components/GameWorld";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 5000 } },
});

const BG_BEAN_POSITIONS = [
  { l: 5, t: 10, d: 0, dur: 2.5, fs: 24 },
  { l: 13.5, t: 23, d: 0.3, dur: 3, fs: 34 },
  { l: 22, t: 36, d: 0.6, dur: 3.5, fs: 44 },
  { l: 30.5, t: 49, d: 0.9, dur: 2.5, fs: 24 },
  { l: 39, t: 62, d: 1.2, dur: 3, fs: 34 },
  { l: 47.5, t: 75, d: 1.5, dur: 3.5, fs: 44 },
  { l: 56, t: 88, d: 1.8, dur: 2.5, fs: 24 },
  { l: 64.5, t: 11, d: 2.1, dur: 3, fs: 34 },
  { l: 73, t: 24, d: 2.4, dur: 3.5, fs: 44 },
  { l: 81.5, t: 37, d: 2.7, dur: 2.5, fs: 24 },
  { l: 90, t: 50, d: 3.0, dur: 3, fs: 34 },
  { l: 98.5, t: 63, d: 3.3, dur: 3.5, fs: 44 },
];

const PRESET_COLORS = [
  "#E74C3C",
  "#E67E22",
  "#F1C40F",
  "#2ECC71",
  "#1ABC9C",
  "#3498DB",
  "#9B59B6",
  "#E91E63",
  "#FF6B35",
  "#00BCD4",
  "#8BC34A",
  "#FF5722",
];

type DeviceMode = "mobile" | "pc";
type Phase = "device" | "entry" | "game";

interface PlayerInfo {
  name: string;
  color: string;
}

// Animated background beans helper
function BackgroundBeans() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {BG_BEAN_POSITIONS.map((b) => (
        <div
          key={b.l}
          className="absolute opacity-20 float"
          style={{
            left: `${b.l}%`,
            top: `${b.t}%`,
            animationDelay: `${b.d}s`,
            animationDuration: `${b.dur}s`,
            fontSize: `${b.fs}px`,
          }}
        >
          🫘
        </div>
      ))}
    </div>
  );
}

function DeviceScreen({ onSelect }: { onSelect: (mode: DeviceMode) => void }) {
  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{
        background:
          "linear-gradient(135deg, #5b9e47 0%, #3d7a34 40%, #2d5a27 100%)",
      }}
    >
      <BackgroundBeans />

      <motion.div
        initial={{ scale: 0.8, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className="relative z-10 w-full max-w-lg mx-4"
      >
        <div className="game-panel rounded-3xl p-8">
          {/* Logo */}
          <div className="text-center mb-6">
            <img
              src="/assets/generated/bean-town-logo-transparent.dim_600x200.png"
              alt="Bean Town"
              className="h-20 mx-auto mb-1 object-contain drop-shadow-lg"
            />
          </div>

          <div className="text-center mb-6">
            <h2
              className="text-2xl font-bold mb-1"
              style={{ color: "#2d5a27" }}
            >
              What are you playing on?
            </h2>
            <p className="text-sm font-semibold" style={{ color: "#6b7c4a" }}>
              We'll set up the right controls for you 🎮
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* PC Card */}
            <motion.button
              type="button"
              data-ocid="device.pc.button"
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelect("pc")}
              className="game-panel rounded-2xl p-6 flex flex-col items-center gap-3 cursor-pointer border-2 border-transparent hover:border-primary/50 transition-colors game-btn"
              style={{ background: "rgba(61,122,52,0.25)" }}
            >
              <span className="text-5xl">🖥️</span>
              <span className="font-bold text-lg" style={{ color: "#2d5a27" }}>
                PC
              </span>
              <span
                className="text-xs text-center font-medium"
                style={{ color: "#6b7c4a" }}
              >
                WASD or Arrow Keys
              </span>
            </motion.button>

            {/* Mobile Card */}
            <motion.button
              type="button"
              data-ocid="device.mobile.button"
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelect("mobile")}
              className="game-panel rounded-2xl p-6 flex flex-col items-center gap-3 cursor-pointer border-2 border-transparent hover:border-primary/50 transition-colors game-btn"
              style={{ background: "rgba(61,122,52,0.25)" }}
            >
              <span className="text-5xl">📱</span>
              <span className="font-bold text-lg" style={{ color: "#2d5a27" }}>
                Mobile
              </span>
              <span
                className="text-xs text-center font-medium"
                style={{ color: "#6b7c4a" }}
              >
                On-screen D-pad
              </span>
            </motion.button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function EntryScreen({ onEnter }: { onEnter: (info: PlayerInfo) => void }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#E74C3C");
  const [customColor, setCustomColor] = useState("");
  const [error, setError] = useState("");

  const handleEnter = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Pick a name for your bean!");
      return;
    }
    if (trimmed.length > 16) {
      setError("Name too long (max 16 chars)");
      return;
    }
    onEnter({ name: trimmed, color });
  };

  const handleCustomColor = (val: string) => {
    setCustomColor(val);
    if (/^#[0-9a-fA-F]{6}$/.test(val)) setColor(val);
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{
        background:
          "linear-gradient(135deg, #5b9e47 0%, #3d7a34 40%, #2d5a27 100%)",
      }}
    >
      <BackgroundBeans />

      <motion.div
        initial={{ scale: 0.8, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className="relative z-10 w-full max-w-md mx-4"
      >
        <div className="game-panel rounded-3xl p-8">
          {/* Logo */}
          <div className="text-center mb-6">
            <img
              src="/assets/generated/bean-town-logo-transparent.dim_600x200.png"
              alt="Bean Town"
              className="h-20 mx-auto mb-1 object-contain drop-shadow-lg"
            />
            <p className="text-sm font-semibold" style={{ color: "#6b7c4a" }}>
              A world full of beans. Your bean. 🫘
            </p>
          </div>

          <div className="space-y-5">
            {/* Name */}
            <div>
              <Label
                htmlFor="bean-name"
                className="font-bold text-sm mb-1.5 block"
              >
                Your Bean's Name
              </Label>
              <Input
                id="bean-name"
                data-ocid="entry.input"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                onKeyDown={(e) => e.key === "Enter" && handleEnter()}
                placeholder="e.g. Beanie McBeanface"
                maxLength={16}
                className="rounded-xl border-2 font-semibold text-base h-11"
              />
            </div>

            {/* Color Picker */}
            <div>
              <Label className="font-bold text-sm mb-2 block">
                Pick Your Bean's Color
              </Label>
              <div className="grid grid-cols-6 gap-2 mb-3">
                {PRESET_COLORS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => {
                      setColor(c);
                      setCustomColor("");
                    }}
                    className="w-9 h-9 rounded-full border-4 transition-all hover:scale-110"
                    style={{
                      backgroundColor: c,
                      borderColor: color === c ? "#1a1a1a" : "transparent",
                      boxShadow: color === c ? "0 0 0 2px white inset" : "none",
                    }}
                    title={c}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <div
                  className="w-9 h-9 rounded-full border-2 border-border flex-shrink-0"
                  style={{ backgroundColor: color }}
                />
                <Input
                  placeholder="#custom hex"
                  value={customColor}
                  onChange={(e) => handleCustomColor(e.target.value)}
                  className="rounded-xl h-9 text-sm font-mono"
                  maxLength={7}
                />
              </div>
            </div>

            {/* Preview bean */}
            <div className="flex justify-center py-2">
              <BeanPreview color={color} name={name || "Your Bean"} />
            </div>

            {error && (
              <p
                data-ocid="entry.error_state"
                className="text-destructive text-sm font-semibold text-center"
              >
                {error}
              </p>
            )}

            <Button
              data-ocid="entry.primary_button"
              onClick={handleEnter}
              className="w-full h-12 rounded-2xl text-lg font-bold game-btn"
              style={{
                background: "linear-gradient(135deg, #5b9e47, #3d7a34)",
                color: "white",
              }}
            >
              Enter Bean World! 🌍
            </Button>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-4">
            Collect points • Have fun!
          </p>
        </div>
      </motion.div>
    </div>
  );
}

function BeanPreview({ color, name }: { color: string; name: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <p className="text-xs font-bold" style={{ color: "#4a6030" }}>
        {name}
      </p>
      <div className="relative bean-bounce">
        <svg
          role="img"
          aria-label="Bean preview"
          width="52"
          height="64"
          viewBox="0 0 52 64"
        >
          <ellipse cx="26" cy="36" rx="20" ry="25" fill={color} />
          <ellipse
            cx="18"
            cy="24"
            rx="6"
            ry="4"
            fill="rgba(255,255,255,0.35)"
            transform="rotate(-20 18 24)"
          />
          <circle cx="19" cy="30" r="5" fill="white" />
          <circle cx="33" cy="30" r="5" fill="white" />
          <circle cx="20" cy="31" r="2.5" fill="#1a1a1a" />
          <circle cx="34" cy="31" r="2.5" fill="#1a1a1a" />
          <circle cx="21" cy="30" r="1" fill="white" />
          <circle cx="35" cy="30" r="1" fill="white" />
          <path
            d="M 18 40 Q 26 48 34 40"
            stroke="#1a1a1a"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}

function AppInner() {
  const [phase, setPhase] = useState<Phase>("device");
  const [deviceMode, setDeviceMode] = useState<DeviceMode>("pc");
  const playerInfoRef = useRef<PlayerInfo | null>(null);
  const [playerInfo, setPlayerInfo] = useState<PlayerInfo | null>(null);

  const handleDeviceSelect = (mode: DeviceMode) => {
    setDeviceMode(mode);
    setPhase("entry");
  };

  const handleEnter = (info: PlayerInfo) => {
    playerInfoRef.current = info;
    setPlayerInfo(info);
    setPhase("game");
  };

  return (
    <div
      className="fixed inset-0 overflow-hidden"
      style={{ background: "#2d5a27" }}
    >
      <AnimatePresence mode="wait">
        {phase === "device" ? (
          <motion.div
            key="device"
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
          >
            <DeviceScreen onSelect={handleDeviceSelect} />
          </motion.div>
        ) : phase === "entry" ? (
          <motion.div
            key="entry"
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
          >
            <EntryScreen onEnter={handleEnter} />
          </motion.div>
        ) : (
          <motion.div
            key="game"
            className="w-full h-full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <GameWorld
              playerInfo={playerInfo!}
              deviceMode={deviceMode}
              onLeave={() => setPhase("device")}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <Toaster position="top-center" />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppInner />
    </QueryClientProvider>
  );
}
