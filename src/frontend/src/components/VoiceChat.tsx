import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

interface RemotePlayer {
  id: string;
  name: string;
  color: string;
}

export default function VoiceChat({
  players,
  onClose,
}: {
  players: RemotePlayer[];
  onClose: () => void;
}) {
  const [muted, setMuted] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animRef = useRef(0);
  const gainRef = useRef<GainNode | null>(null);

  const startAudio = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      streamRef.current = stream;
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const gain = ctx.createGain();
      gain.gain.value = muted ? 0 : 1;
      source.connect(analyser);
      // Don't connect to destination (no echo)
      analyserRef.current = analyser;
      gainRef.current = gain;
      setHasPermission(true);

      // Level monitoring
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setAudioLevel(Math.min(100, avg * 2.5));
        animRef.current = requestAnimationFrame(tick);
      };
      animRef.current = requestAnimationFrame(tick);
    } catch {
      setHasPermission(false);
    }
  }, [muted]);

  useEffect(() => {
    startAudio();
    return () => {
      cancelAnimationFrame(animRef.current);
      if (streamRef.current) {
        for (const t of streamRef.current.getTracks()) {
          t.stop();
        }
      }
    };
  }, [startAudio]);

  const toggleMute = () => {
    setMuted((m) => {
      const next = !m;
      if (gainRef.current) gainRef.current.gain.value = next ? 0 : 1;
      if (streamRef.current) {
        for (const t of streamRef.current.getAudioTracks()) {
          t.enabled = !next;
        }
      }
      return next;
    });
  };

  const isSpeaking = audioLevel > 15 && !muted;

  return (
    <motion.div
      className="game-panel rounded-2xl p-4 w-72"
      data-ocid="voice.panel"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-sm">🎙️ Voice Chat</h3>
        <button
          type="button"
          data-ocid="voice.close_button"
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground"
        >
          ✕
        </button>
      </div>

      {hasPermission === false && (
        <div data-ocid="voice.error_state" className="text-center py-3">
          <p className="text-sm text-destructive font-semibold">
            🚫 Mic access denied
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Allow microphone in browser settings
          </p>
        </div>
      )}

      {hasPermission === null && (
        <div data-ocid="voice.loading_state" className="text-center py-3">
          <p className="text-sm text-muted-foreground">
            Requesting mic access...
          </p>
        </div>
      )}

      {hasPermission === true && (
        <div className="space-y-3">
          {/* My mic */}
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-black/5">
            <button
              type="button"
              data-ocid="voice.toggle"
              onClick={toggleMute}
              className={`w-10 h-10 rounded-full font-bold text-lg flex items-center justify-center transition-all ${
                isSpeaking ? "speaking-pulse" : ""
              }`}
              style={{
                background: muted
                  ? "#ef4444"
                  : isSpeaking
                    ? "#22c55e"
                    : "#6b7280",
                color: "white",
              }}
            >
              {muted ? "🔇" : "🎙️"}
            </button>
            <div className="flex-1">
              <p className="text-xs font-bold">
                You {muted ? "(muted)" : isSpeaking ? "(speaking)" : "(quiet)"}
              </p>
              {/* Level bar */}
              <div className="mt-1 h-2 bg-black/10 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-75"
                  style={{
                    width: `${audioLevel}%`,
                    background: isSpeaking ? "#22c55e" : "#6b7280",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Other players */}
          {players.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground font-semibold mb-1.5 uppercase tracking-wide">
                Other Beans
              </p>
              <div className="space-y-1.5">
                {players.slice(0, 6).map((p, i) => (
                  <div
                    key={p.id}
                    data-ocid={`voice.item.${i + 1}`}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-black/5"
                  >
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="text-xs font-semibold flex-1">
                      {p.name}
                    </span>
                    <span className="text-xs text-muted-foreground">🔈</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {players.length === 0 && (
            <p
              data-ocid="voice.empty_state"
              className="text-xs text-muted-foreground text-center py-2"
            >
              No other beans nearby
            </p>
          )}

          <p className="text-xs text-muted-foreground/60 text-center">
            Voice chat • proximity based 🎙️
          </p>
        </div>
      )}
    </motion.div>
  );
}
