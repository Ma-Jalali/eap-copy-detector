import React from "react";

/* Every drawing shares one small palette, so they read as a set. */
const C = {
  paper: "#fff", page: "#E3EBF2", rule: "#CFDBE6", ruleDark: "#9FB6CA", head: "#7FA3C2",
  navy: "#00375F", ink: "#14242F", blue: "#005191", mid: "#2F7FC1", light: "#63A9E3", pale: "#9CC3E4",
  red: "#DD042B", redWash: "#FCD9DF", gold: "#E3A900", goldWash: "#FFEFB5",
  violet: "#8E7CC3", lilac: "#B9A9E6", wood: "#D9924C", woodDark: "#8A5A2B", tip: "#F3D9B1", sand: "#F1E8D8", green: "#1D6B45",
};
const bar = (x, y, w, fill = C.rule, h = 5) => <rect key={`${x}-${y}-${w}`} x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} />;
const spark = (x, y, s, fill, o = 1) => (
  <path key={`s${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`} fill={fill} opacity={o}
    d="M0-9C.9-2.8 2.800-.9 9 0 2.800.9.9 2.800 0 9-.9 2.800-2.800.9-9 0-2.800-.9-.9-2.800 0-9z" />
);
const badge = (x, y, n) => (
  <g key={`b${n}`}><circle cx={x} cy={y} r="9" fill={C.ink} /><text x={x} y={y + 3.6} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">{n}</text></g>
);

/* A reading and an essay on a desk. One line is the same in both; another
   arrives slightly changed, and the magnifying glass has found it. */
export function Hero() {
  return (
    <svg className="hero-art" viewBox="0 0 640 440" role="img"
      aria-label="An open book beside an essay. One line of the essay matches the book exactly, and another matches it with a few words changed.">
      <defs>
        <radialGradient id="ha-glow"><stop offset="0" stopColor="#3D8FD1" stopOpacity=".5" /><stop offset="1" stopColor="#3D8FD1" stopOpacity="0" /></radialGradient>
        <filter id="ha-soft" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur stdDeviation="9" /></filter>
        <linearGradient id="ha-gl" x1="0" x2="1"><stop offset="0" stopColor={C.navy} stopOpacity="0" /><stop offset="1" stopColor={C.navy} stopOpacity=".16" /></linearGradient>
        <linearGradient id="ha-gr" x1="0" x2="1"><stop offset="0" stopColor={C.navy} stopOpacity=".16" /><stop offset="1" stopColor={C.navy} stopOpacity="0" /></linearGradient>
        <clipPath id="ha-lens"><circle r="43" /></clipPath>
      </defs>

      <circle cx="330" cy="225" r="235" fill="url(#ha-glow)" />
      <circle cx="330" cy="225" r="200" fill="none" stroke="#fff" strokeOpacity=".13" strokeWidth="2" strokeDasharray="1 10" strokeLinecap="round" />
      {spark(232, 50, 1.1, "#FDC300")}{spark(612, 190, .8, "#fff", .7)}{spark(360, 400, .9, "#fff", .55)}{spark(22, 300, .6, "#fff", .5)}{spark(380, 34, .55, "#fff", .5)}
      <circle cx="150" cy="40" r="3" fill="#fff" opacity=".35" /><circle cx="590" cy="392" r="3.500" fill="#fff" opacity=".3" /><circle cx="30" cy="226" r="2.500" fill="#fff" opacity=".4" />

      {/* the reading */}
      <g transform="translate(34 128) rotate(-6)">
        <rect x="-4" y="26" width="290" height="186" rx="12" fill="#00182B" opacity=".5" filter="url(#ha-soft)" />
        <rect x="-9" y="6" width="298" height="194" rx="10" fill="#1E6BAB" />
        <rect x="-9" y="6" width="298" height="194" rx="10" fill="none" stroke="#7DB8E8" strokeOpacity=".45" strokeWidth="1.500" />
        <rect x="-2" y="9" width="284" height="185" rx="5" fill="#B9CADA" />
        <rect x="0" y="7" width="280" height="183" rx="5" fill={C.page} />
        <path d="M2 10Q71-1 140 12V186Q71 173 2 184Z" fill={C.paper} />
        <path d="M140 12Q209-1 278 10V184Q209 173 140 186Z" fill="#FAFCFD" />
        <rect x="116" y="9" width="24" height="177" fill="url(#ha-gl)" /><rect x="140" y="9" width="24" height="177" fill="url(#ha-gr)" />
        {bar(20, 30, 58, C.head, 7)}{bar(20, 48, 100)}{bar(20, 61, 92)}{bar(20, 74, 102)}{bar(20, 87, 70)}
        <rect x="20" y="104" width="102" height="58" rx="5" fill="#EEF4F9" stroke="#D5E0EA" />
        <rect x="33" y="136" width="12" height="18" rx="2" fill={C.pale} /><rect x="51" y="126" width="12" height="28" rx="2" fill={C.light} />
        <rect x="69" y="116" width="12" height="38" rx="2" fill={C.mid} /><rect x="87" y="130" width="12" height="24" rx="2" fill={C.pale} />
        <path d="M28 154.500h86" stroke={C.ruleDark} strokeLinecap="round" />
        {bar(20, 169, 64, "#DCE5EE", 4)}
        {bar(158, 30, 100)}{bar(158, 43, 88)}
        <rect x="154" y="53" width="110" height="15" rx="4" fill={C.redWash} />{bar(158, 58, 102, C.red)}
        {bar(158, 74, 96)}{bar(158, 87, 104)}{bar(158, 100, 60)}
        <rect x="154" y="119" width="110" height="15" rx="4" fill={C.goldWash} />{bar(158, 124, 102, C.gold)}
        {bar(158, 140, 98)}{bar(158, 153, 84)}{bar(158, 166, 50)}
        <path d="M228 3v42l8-8 8 8V3z" fill={C.violet} />
      </g>

      {/* the essay */}
      <g transform="translate(392 62) rotate(5)">
        <rect x="2" y="18" width="218" height="286" rx="10" fill="#00182B" opacity=".5" filter="url(#ha-soft)" />
        <rect x="8" y="-4" width="214" height="286" rx="9" fill="#C9D7E4" transform="rotate(4 107 143)" />
        <path d="M9 0H176L214 38V277a9 9 0 0 1-9 9H9a9 9 0 0 1-9-9V9a9 9 0 0 1 9-9Z" fill={C.paper} />
        <path d="M176 0V29a9 9 0 0 0 9 9H214Z" fill="#D5E0EA" />
        {bar(22, 26, 96, C.navy, 8)}{bar(22, 42, 58, C.ruleDark)}
        {bar(22, 66, 170)}{bar(22, 79, 160)}{bar(22, 92, 172)}
        <rect x="18" y="101" width="154" height="15" rx="4" fill={C.redWash} />{bar(22, 106, 146, C.red)}{badge(187, 108.500, 1)}
        {bar(22, 122, 118)}
        {bar(22, 146, 172)}{bar(22, 159, 150)}
        <rect x="18" y="168" width="154" height="15" rx="4" fill={C.goldWash} />
        {bar(22, 173, 38, C.gold)}{bar(64, 173, 22, "#B9A77A")}{bar(90, 173, 46, C.gold)}{bar(140, 173, 28, C.gold)}{badge(187, 175.500, 2)}
        {bar(22, 189, 160)}{bar(22, 202, 104)}
        {bar(22, 226, 172)}{bar(22, 239, 40)}{bar(66, 239, 84, "#7FB3DC")}{bar(154, 239, 36)}{bar(22, 252, 92)}
      </g>

      {/* what links them */}
      <path className="draw" pathLength="1" d="M299 160.500C336 150 362 171 401 172" fill="none" stroke={C.red} strokeWidth="3" strokeLinecap="round" />
      <path className="draw late" d="M306 226.500C341 222 362 241 395 238.500" fill="none" stroke="#FDC300" strokeWidth="3" strokeLinecap="round" strokeDasharray="7 7" />
      {[[299, 160.500, C.red], [401, 172, C.red], [306, 226.500, "#FDC300"], [395, 238.500, "#FDC300"]].map(([x, y, f]) => <circle key={`${x}${y}`} cx={x} cy={y} r="5" fill={f} stroke="#fff" strokeWidth="2" />)}

      {/* the magnifying glass */}
      <g transform="translate(508 272)">
        <path d="M36 36L86 86" stroke={C.woodDark} strokeWidth="16" strokeLinecap="round" />
        <path d="M36 36L86 86" stroke={C.wood} strokeWidth="11" strokeLinecap="round" />
        <path d="M40 35L82 77" stroke="#F0B57A" strokeWidth="2.500" strokeLinecap="round" opacity=".8" />
        <path d="M30 30l11 11" stroke="#DCE6EF" strokeWidth="15" />
        <circle r="46" fill="#fff" />
        <g clipPath="url(#ha-lens)">
          {bar(-52, -29, 86, C.rule, 9)}
          <rect x="-56" y="-12" width="116" height="25" fill={C.goldWash} />
          {bar(-48, -5, 32, C.gold, 9)}{bar(-10, -5, 24, "#B9A77A", 9)}{bar(20, -5, 40, C.gold, 9)}
          <path d="M-9 10.500h22" stroke="#8A6A00" strokeWidth="2.200" strokeDasharray="4 3" strokeLinecap="round" />
          {bar(-52, 21, 70, C.rule, 9)}
        </g>
        <circle r="46" fill="none" stroke="#E9F0F6" strokeWidth="9" />
        <circle r="50.500" fill="none" stroke="#8FA9C0" strokeWidth="1.500" />
        <circle r="41.500" fill="none" stroke={C.navy} strokeOpacity=".22" strokeWidth="1.500" />
        <path d="M-32-12A34 34 0 0 1-10-33" stroke="#fff" strokeWidth="4.500" strokeLinecap="round" fill="none" />
      </g>

      {/* a pencil */}
      <g transform="translate(96 398) rotate(-9)">
        <rect x="-24" y="12" width="166" height="9" rx="4.500" fill="#00182B" opacity=".5" filter="url(#ha-soft)" />
        <rect x="-30" y="0" width="17" height="14" rx="4.500" fill={C.lilac} />
        <rect x="-17" y="0" width="17" height="14" fill="#D5E0EA" /><path d="M-12 0v14M-6 0v14" stroke={C.ruleDark} />
        <rect x="0" y="0" width="120" height="14" fill={C.mid} /><rect x="0" y="0" width="120" height="5" fill={C.light} /><rect x="0" y="11" width="120" height="3" fill="#1E6BAB" />
        <path d="M120 0l28 7-28 7z" fill={C.tip} /><path d="M139 4.700L148 7l-9 2.300z" fill={C.ink} />
      </g>

      {/* the two things that make borrowed words honest */}
      <g transform="translate(96 66)">
        <path d="M-6 22l-6 16 17-9z" fill="#0F5A94" />
        <circle r="27" fill="#0F5A94" stroke="#fff" strokeOpacity=".28" strokeWidth="1.500" />
        <g transform="translate(-15.500 -15) scale(1.3)" fill="#fff"><path d="M10 7c-3 .8-5 3-5 6.500V17h5v-5H7.300C7.500 10.300 8.500 9.300 10 8.800z" /><path d="M19 7c-3 .8-5 3-5 6.500V17h5v-5h-2.700c.2-1.700 1.200-2.700 2.700-3.200z" /></g>
      </g>
      <g transform="translate(462 20) rotate(-4)">
        <rect x="1" y="5" width="136" height="34" rx="17" fill="#00182B" opacity=".45" filter="url(#ha-soft)" />
        <rect width="136" height="34" rx="17" fill="#fff" />
        <circle cx="18" cy="17" r="10" fill={C.green} /><path d="M13.500 17.300l3.200 3.200 5.300-5.800" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />
        <text x="35" y="22" fontSize="14.500" fontWeight="600" fill={C.ink}>(Chen, 2021)</text>
      </g>
    </svg>
  );
}

const upload = (
  <g><circle cx="90" cy="68" r="15" fill={C.blue} stroke="#fff" strokeWidth="3" />
    <path d="M90 75V62M84.500 67L90 61.500l5.500 5.500" stroke="#fff" strokeWidth="2.300" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
);

export function EssaySpot() {
  return (
    <svg className="spot" viewBox="0 0 120 96" aria-hidden="true">
      <ellipse cx="58" cy="89" rx="40" ry="5" fill={C.sand} />
      <rect x="34" y="10" width="56" height="74" rx="6" fill="#DCE6EF" transform="rotate(7 62 47)" />
      <path d="M28 14a6 6 0 0 1 6-6h34l16 16v54a6 6 0 0 1-6 6H34a6 6 0 0 1-6-6z" fill="#fff" stroke="#B9CADA" strokeWidth="1.500" />
      <path d="M68 8v10a6 6 0 0 0 6 6h10" fill="#E6EEF5" stroke="#B9CADA" strokeWidth="1.500" strokeLinejoin="round" />
      {bar(36, 22, 22, C.head)}{bar(36, 34, 40)}{bar(36, 43, 34)}{bar(36, 52, 40)}{bar(36, 61, 24)}
      {upload}{spark(16, 28, .55, "#FDC300")}{spark(104, 24, .42, C.violet)}
    </svg>
  );
}

export function BooksSpot() {
  const book = (x, y, w, fill, tag) => (
    <g key={y}>
      <rect x={x} y={y} width={w} height="18" rx="4" fill={fill} />
      <rect x={x + 13} y={y + 3.500} width={w - 13} height="11" fill="#F6F9FB" />
      <path d={`M${x + 16} ${y + 7.200}h${w - 20}M${x + 16} ${y + 10.800}h${w - 20}`} stroke="#CFDBE6" />
      <rect x={x + 4} y={y + 5} width="5" height="8" rx="1.500" fill={tag} />
    </g>
  );
  return (
    <svg className="spot" viewBox="0 0 120 96" aria-hidden="true">
      <ellipse cx="58" cy="89" rx="44" ry="5" fill={C.sand} />
      {book(18, 66, 80, C.blue, C.pale)}{book(26, 48, 68, C.violet, "#DCD3F3")}
      <g transform="rotate(-7 60 38)">{book(22, 29, 74, C.mid, "#CFE3F5")}<path d="M78 29v-9l4 3.500 4-3.500v9z" fill="#FDC300" /></g>
      {upload}{spark(14, 34, .5, C.violet)}{spark(106, 14, .5, "#FDC300")}
    </svg>
  );
}

const Spot = ({ tint = "#E8F0F7", children }) => (
  <svg className="perk-art" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="34" fill={tint} />{children}</svg>
);
const sheet = (x, y, w, h) => <rect x={x} y={y} width={w} height={h} rx="3.500" fill="#fff" stroke={C.ruleDark} strokeWidth="1.500" />;

export const SpotCompare = () => (
  <Spot>
    {sheet(11, 17, 25, 34)}{bar(15.500, 23, 11, C.head, 3)}{bar(15.500, 30, 16, C.rule, 3)}{bar(15.500, 36.500, 16, C.red, 3)}{bar(15.500, 43, 10, C.rule, 3)}
    {sheet(37, 23, 25, 34)}{bar(41.500, 29, 11, C.head, 3)}{bar(41.500, 36.500, 16, C.red, 3)}{bar(41.500, 43, 16, C.rule, 3)}{bar(41.500, 49.500, 10, C.rule, 3)}
    <path d="M31.500 38h10" stroke={C.red} strokeWidth="1.500" strokeLinecap="round" />
  </Spot>
);
export const SpotRewrite = () => (
  <Spot tint={C.sand}>
    {sheet(15, 13, 34, 46)}{bar(21, 21, 15, C.head, 3)}{bar(21, 29, 22, C.rule, 3)}{bar(21, 36, 18, C.rule, 3)}{bar(21, 43, 13, C.green, 3)}
    <g transform="translate(43 39) rotate(-45)">
      <path d="M0-4L-9 0 0 4z" fill={C.tip} /><path d="M-9 0l3.500-1.600v3.200z" fill={C.ink} />
      <rect x="0" y="-4" width="24" height="8" fill={C.mid} /><rect x="0" y="-4" width="24" height="3" fill={C.light} />
      <rect x="24" y="-4" width="5" height="8" fill="#C9D7E4" /><rect x="29" y="-4" width="6" height="8" rx="2.500" fill={C.lilac} />
    </g>
    {spark(55, 52, .42, "#FDC300")}
  </Spot>
);
export const SpotClass = () => (
  <Spot>
    <circle cx="20.500" cy="30" r="6.500" fill={C.pale} /><path d="M9 51c1-8.500 5.500-12 11.500-12S31 42.500 32 51z" fill={C.pale} />
    <circle cx="51.500" cy="30" r="6.500" fill={C.lilac} /><path d="M40 51c1-8.500 5.500-12 11.500-12S62 42.500 63 51z" fill={C.lilac} />
    <circle cx="36" cy="28" r="9.500" fill="#E8F0F7" /><circle cx="36" cy="28" r="8" fill={C.blue} />
    <path d="M18.500 58.500c1.500-12 8-16.500 17.500-16.500s16 4.500 17.500 16.500z" fill={C.blue} stroke="#E8F0F7" strokeWidth="2" />
  </Spot>
);
export const SpotReport = () => (
  <Spot tint={C.sand}>
    {sheet(17, 11, 34, 48)}{bar(22.500, 18, 18, C.navy, 4)}
    <circle cx="24.500" cy="30" r="2.300" fill={C.red} />{bar(29.500, 28.500, 16, C.rule, 3)}
    <circle cx="24.500" cy="38" r="2.300" fill="#FDC300" />{bar(29.500, 36.500, 13, C.rule, 3)}
    <path d="M36 43h22a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H47l-5 4.500V60h-2a4 4 0 0 1-4-4z" fill={C.blue} stroke={C.sand} strokeWidth="2" />
    {bar(41, 48.500, 16, "#fff", 2.600)}{bar(41, 54, 10, "#fff", 2.600)}
  </Spot>
);
export const SpotPrivate = () => (
  <Spot>
    <rect x="15" y="18" width="42" height="30" rx="4" fill="#fff" stroke={C.ruleDark} strokeWidth="1.500" />
    <path d="M9 52h54l-3.500 5h-47z" fill={C.ruleDark} />
    <path d="M31.500 32v-3a4.500 4.500 0 0 1 9 0v3" fill="none" stroke={C.blue} strokeWidth="2.200" strokeLinecap="round" />
    <rect x="28.500" y="31.500" width="15" height="11.500" rx="2.500" fill={C.blue} /><circle cx="36" cy="37.200" r="1.800" fill="#fff" />
  </Spot>
);

export function AllClear() {
  return (
    <svg className="clear-art" viewBox="0 0 150 120" aria-hidden="true">
      <ellipse cx="72" cy="111" rx="50" ry="6" fill={C.sand} />
      <rect x="40" y="12" width="70" height="92" rx="7" fill="#DCE6EF" transform="rotate(6 75 58)" />
      <path d="M33 17a7 7 0 0 1 7-7h42l20 20v67a7 7 0 0 1-7 7H40a7 7 0 0 1-7-7z" fill="#fff" stroke="#B9CADA" strokeWidth="1.500" />
      <path d="M82 10v13a7 7 0 0 0 7 7h13" fill="#E6EEF5" stroke="#B9CADA" strokeWidth="1.500" strokeLinejoin="round" />
      {bar(43, 26, 27, C.head, 6)}{bar(43, 42, 49, C.rule, 6)}{bar(43, 54, 42, C.rule, 6)}{bar(43, 66, 49, C.rule, 6)}{bar(43, 78, 30, C.rule, 6)}
      <circle cx="107" cy="84" r="20" fill={C.green} stroke="#fff" strokeWidth="3.500" />
      <path d="M98 84.500l6.200 6.200L116.500 78" fill="none" stroke="#fff" strokeWidth="3.600" strokeLinecap="round" strokeLinejoin="round" />
      {spark(18, 36, .7, "#FDC300")}{spark(130, 30, .55, C.violet)}{spark(22, 84, .4, C.light)}
    </svg>
  );
}
