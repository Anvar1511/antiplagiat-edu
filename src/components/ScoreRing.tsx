import { motion } from "framer-motion";

// ────────────────────────────────────────────────────────────────
// ScoreRing — akademik hisobot uchun animatsiyali doiraviy indikator.
// Mount bo'lganda 0 dan `value` gacha silliq to'ladi.
// ────────────────────────────────────────────────────────────────

interface Props {
  value: number;            // 0–100
  size?: number;            // px
  stroke?: number;          // px
  gradientId: string;       // noyob bo'lishi shart (bir sahifada bir nechta ring)
  from: string;             // gradient boshi (hex)
  to: string;               // gradient oxiri (hex)
  centerLabel?: string;     // katta matn (default: `${value}%`)
  caption?: string;         // pastdagi kichik izoh
  valueClassName?: string;  // markaz raqam rangi
}

const ScoreRing = ({
  value,
  size = 132,
  stroke = 11,
  gradientId,
  from,
  to,
  centerLabel,
  caption,
  valueClassName = "text-slate-800 dark:text-slate-100",
}: Props) => {
  const v = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - v / 100);

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke}
            className="stroke-slate-100 dark:stroke-white/5"
          />
          <motion.circle
            cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
            stroke={`url(#${gradientId})`}
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.1, ease: "easeOut" }}
          />
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={from} />
              <stop offset="100%" stopColor={to} />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className={`text-3xl font-bold tabular-nums ${valueClassName}`}
          >
            {centerLabel ?? `${Math.round(v)}%`}
          </motion.span>
        </div>
      </div>
      {caption && (
        <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">{caption}</p>
      )}
    </div>
  );
};

export default ScoreRing;
