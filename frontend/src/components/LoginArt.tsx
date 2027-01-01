import type { DesignKey } from '@/lib/loginDesigns';

/** Rows of windows for a building face. */
const windows = (x: number, y: number, cols: number, rows: number, w: number, h: number, fill: string) =>
  Array.from({ length: cols * rows }, (_, i) => (
    <rect key={`${x}-${i}`} x={x + (i % cols) * (w + 8)} y={y + Math.floor(i / cols) * (h + 10)} width={w} height={h} fill={fill} />
  ));

const person = (x: number, s: number) => (
  <g key={x} transform={`translate(${x} ${640 - 300 * s}) scale(${s})`} fill="#1c2a52">
    <circle cx="0" cy="22" r="22" />
    <path d="M-34 60q34-22 68 0l-6 110h-12l-4 130h-18l-2-118-2 118h-18l-4-130h-2z" />
  </g>
);

const NODES = [[700, 230], [800, 330], [640, 380], [860, 180], [760, 470], [600, 270], [900, 420]];

const ART: Record<DesignKey, React.ReactNode> = {
  'midnight-gold': (
    <>
      <defs>
        <linearGradient id="mg-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1020" />
          <stop offset="0.6" stopColor="#4a3f66" />
          <stop offset="1" stopColor="#b9805a" />
        </linearGradient>
      </defs>
      <rect width="1280" height="540" fill="url(#mg-sky)" opacity="0.85" />
      <path d="M260 520L520 300l90 80 170-210 150 180 90-70 260 240z" fill="#33406b" />
      <path d="M780 170l-66 82 34-12 22 30 30-34 38 20z" fill="#f4f1ea" />
      <path d="M200 560L470 400l130 90 200-130 190 140 130-70 160 130z" fill="#161d36" />
      <rect y="540" width="1280" height="180" fill="#0a0e1c" />
      {[0, 14, 28, 42].map((o) => (
        <path key={o} d={`M0 ${560 + o}C260 ${520 + o} 420 ${760 - o} 1280 ${640 + o}`} fill="none" stroke="#d9ac4f" strokeOpacity="0.45" />
      ))}
    </>
  ),
  'glass-blue': (
    <>
      <path d="M470 720V190L790 60v660z" fill="#9cc0ea" />
      <path d="M790 60l190 90v570H790z" fill="#7aa5da" />
      {windows(486, 210, 6, 11, 42, 36, '#e7f3ff')}
      {windows(806, 170, 3, 12, 48, 34, '#cfe4fb')}
      <rect y="650" width="1280" height="70" fill="#c3dbf5" />
      {[[400, 650, 60], [460, 670, 40], [1010, 660, 55]].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="#6f9f8f" opacity="0.75" />
      ))}
    </>
  ),
  'corporate-blue': (
    <>
      <path d="M760 0C560 180 500 470 640 720h640V0z" fill="#b9cbee" />
      {[700, 780, 860, 940, 1020, 1100, 1180].map((x) => (
        <rect key={x} x={x} y="0" width="6" height="640" fill="#eef3fd" />
      ))}
      {[[640, 0.5], [680, 0.62], [720, 0.45], [760, 0.6], [800, 0.52]].map(([, s], i) => person(610 + i * 55, s + 0.25))}
      <path d="M0 610C190 720 420 680 640 720H0z" fill="#4a6fd8" opacity="0.8" />
    </>
  ),
  'campus-navy': (
    <>
      <defs>
        <linearGradient id="cn-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7ea6dc" />
          <stop offset="1" stopColor="#f6d9b8" />
        </linearGradient>
      </defs>
      <rect x="560" width="720" height="560" fill="url(#cn-sky)" />
      <rect x="560" y="300" width="250" height="260" fill="#dfe6f0" />
      <rect x="810" y="220" width="300" height="340" fill="#c7d2e4" />
      <rect x="1110" y="330" width="170" height="230" fill="#dfe6f0" />
      {windows(576, 320, 5, 5, 38, 36, '#f7d58a')}
      {windows(826, 244, 6, 7, 40, 34, '#5a78ac')}
      <rect x="380" y="560" width="900" height="160" fill="#4f7c4a" />
      <path d="M800 560h60l140 160H700z" fill="#cbb9a0" />
      {[520, 770, 1150].map((x) => (
        <g key={x}>
          <rect x={x - 6} y="500" width="12" height="80" fill="#5b4330" />
          <circle cx={x} cy="480" r="48" fill="#35603a" />
        </g>
      ))}
      <path d="M0 0h730C610 220 610 500 780 720H0z" fill="#0f1d45" />
    </>
  ),
  'network-purple': (
    <>
      {[0, 22, 44, 66, 88].map((o) => (
        <path key={o} d={`M0 ${520 + o}C300 ${380 + o} 520 ${760 - o} 1280 ${420 + o}`} fill="none" stroke="#7c5cf0" strokeOpacity="0.4" />
      ))}
      <g fill="none" stroke="#5aa0ff" strokeOpacity="0.45">
        <circle cx="750" cy="330" r="200" />
        <ellipse cx="750" cy="330" rx="200" ry="70" />
        <ellipse cx="750" cy="330" rx="80" ry="200" />
        {NODES.map(([x, y], i) => (
          <path key={i} d={`M${x} ${y}L${NODES[(i + 2) % NODES.length].join(' ')}`} />
        ))}
      </g>
      {NODES.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r="24" fill="#1d3a8f" stroke="#6fb4ff" />
          <circle cy="-6" r="7" fill="#bfe0ff" />
          <path d="M-12 13q12-18 24 0z" fill="#bfe0ff" />
        </g>
      ))}
    </>
  ),
  'warm-minimal': (
    <>
      {[820, 852, 884, 916, 948].map((x) => (
        <rect key={x} x={x} y="0" width="20" height="560" rx="4" fill="#b08a5c" />
      ))}
      <rect y="560" width="1280" height="160" fill="#efe6d8" />
      {[[-60, 200], [-30, 150], [0, 130], [32, 155], [62, 205], [-14, 220], [22, 235]].map(([dx, y]) => (
        <ellipse key={`${dx}-${y}`} cx={720 + dx * 1.5} cy={y + 130} rx="26" ry="70" fill="#5d7a45" transform={`rotate(${dx / 1.6} ${720 + dx * 1.5} ${y + 130})`} />
      ))}
      <path d="M660 450h120l-16 130h-88z" fill="#fbf8f2" />
      <rect x="600" y="600" width="220" height="24" rx="4" fill="#4a3a2c" />
      <rect x="610" y="624" width="210" height="16" rx="3" fill="#d9ccb8" />
      <rect x="650" y="588" width="110" height="10" rx="5" fill="#ffffff" />
    </>
  ),
};

export function LoginArt({ design }: { design: DesignKey }) {
  return (
    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {ART[design]}
    </svg>
  );
}
