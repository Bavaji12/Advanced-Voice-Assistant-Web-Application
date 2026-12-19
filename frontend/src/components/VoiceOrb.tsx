import { motion } from "framer-motion";
import type { VoiceState } from "../types/voice";

export function VoiceOrb({ state, level }: { state: VoiceState; level: number }) {
  const active = state === "LISTENING" || state === "SPEAKING";
  const colors: Record<VoiceState, string> = {
    IDLE: "from-slate-600 to-slate-800",
    CONNECTING: "from-blue-500 to-cyan-400",
    LISTENING: "from-violet-500 to-fuchsia-400",
    PROCESSING: "from-blue-500 to-violet-500",
    THINKING: "from-indigo-500 to-purple-400",
    SPEAKING: "from-cyan-400 to-blue-500",
    INTERRUPTED: "from-orange-500 to-amber-400",
    ERROR: "from-red-500 to-rose-400",
  };
  return (
    <div className="relative h-72 w-72 sm:h-80 sm:w-80">
      {active && (
        <motion.div
          className={`absolute inset-8 rounded-full bg-gradient-to-br ${colors[state]} blur-3xl`}
          animate={{ scale: [1, 1.12 + level * 0.25, 1], opacity: [0.35, 0.7, 0.35] }}
          transition={{ duration: 1.8, repeat: Infinity }}
        />
      )}
      <motion.div
        className={`absolute inset-12 rounded-full bg-gradient-to-br ${colors[state]} shadow-2xl`}
        animate={active ? { scale: [1, 1.04 + level * 0.12, 1] } : { scale: 1 }}
        transition={{ duration: 1.2, repeat: Infinity }}
      >
        <div className="absolute inset-5 rounded-full border border-white/20 bg-black/10 backdrop-blur-xl">
          <div className="absolute inset-[22%] rounded-full bg-white/10" />
        </div>
      </motion.div>
    </div>
  );
}
