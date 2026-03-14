import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "motion/react";
import { useLeaderboard } from "../hooks/useQueries";

const GAMES = [
  { id: "BeanBounce", label: "🌰 Bean Bounce" },
  { id: "BeanRace", label: "🏎️ Bean Race" },
];

export default function LeaderboardModal({ onClose }: { onClose: () => void }) {
  const { data: entries = [], isLoading } = useLeaderboard();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.6)" }}
    >
      <motion.div
        className="game-panel rounded-3xl p-6 w-full max-w-sm mx-4"
        data-ocid="leaderboard.dialog"
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.85, opacity: 0 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-2xl">🏆 Leaderboard</h2>
          <button
            type="button"
            data-ocid="leaderboard.close_button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground font-bold text-xl"
          >
            ✕
          </button>
        </div>

        <Tabs defaultValue="BeanBounce">
          <TabsList className="w-full mb-4 rounded-xl">
            {GAMES.map((g) => (
              <TabsTrigger
                key={g.id}
                value={g.id}
                data-ocid="leaderboard.tab"
                className="flex-1 text-xs font-bold"
              >
                {g.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {GAMES.map((g) => (
            <TabsContent key={g.id} value={g.id}>
              {isLoading ? (
                <div
                  data-ocid="leaderboard.loading_state"
                  className="text-center py-8 text-muted-foreground"
                >
                  <div className="text-3xl mb-2 bean-bounce">🫘</div>
                  <p className="font-semibold">Loading scores...</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {entries
                    .filter((e) => e.gameName === g.id)
                    .sort((a, b) => Number(b.score - a.score))
                    .slice(0, 10)
                    .map((entry, i) => (
                      <div
                        key={`${entry.playerId}-${i}`}
                        data-ocid={`leaderboard.item.${i + 1}`}
                        className="flex items-center gap-3 p-2.5 rounded-xl"
                        style={{
                          background:
                            i < 3
                              ? `rgba(${["255,200,50", "192,192,192", "205,127,50"][i]},0.15)`
                              : "rgba(0,0,0,0.04)",
                        }}
                      >
                        <span className="text-xl w-7 text-center">
                          {["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`}
                        </span>
                        <span className="font-bold flex-1 truncate text-sm">
                          {entry.playerId}
                        </span>
                        <span className="font-bold text-primary tabular-nums">
                          {Number(entry.score).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  {entries.filter((e) => e.gameName === g.id).length === 0 && (
                    <div
                      data-ocid="leaderboard.empty_state"
                      className="text-center py-8 text-muted-foreground"
                    >
                      <p className="text-3xl mb-2">🫘</p>
                      <p className="font-semibold">No scores yet!</p>
                      <p className="text-xs mt-1">
                        Play a mini game to get on the board
                      </p>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </motion.div>
    </div>
  );
}
