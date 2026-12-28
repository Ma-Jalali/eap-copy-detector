import React from "react";

/* one drawing style throughout: 24 grid, 1.8 line, rounded ends */
const D = {
  essay: <><path d="M6 3h8.5L19 7.5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" /><path d="M14 3v5h5" /><path d="M8.5 12.5h7M8.5 16.5h5" /></>,
  book: <><path d="M12 6.5C10 5 7 4.5 3.5 4.5v14c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2v-14C17 4.500 14 5 12 6.500z" /><path d="M12 6.500v14" /></>,
  copied: <><rect x="9" y="9" width="11.500" height="11.500" rx="1.500" /><path d="M5.500 15H5a1.500 1.500 0 0 1-1.500-1.500V5A1.500 1.500 0 0 1 5 3.500h8.500A1.500 1.500 0 0 1 15 5v.5" /></>,
  similar: <><path d="M3.500 9.500c2.800-3.500 5.700-3.500 8.500 0s5.700 3.500 8.500 0" /><path d="M3.500 16c2.800-3.500 5.700-3.500 8.500 0s5.700 3.500 8.500 0" /></>,
  quote: <><path d="M10 7c-3 .8-5 3-5 6.500V17h5v-5H7.300C7.500 10.300 8.500 9.300 10 8.800z" /><path d="M19 7c-3 .8-5 3-5 6.500V17h5v-5h-2.700c.2-1.700 1.200-2.700 2.700-3.200z" /></>,
  tick: <><circle cx="12" cy="12" r="9" /><path d="M8 12.300l2.800 2.800L16 9.500" /></>,
  check: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  upload: <><path d="M12 16V4.500M7.500 8.500L12 4l4.500 4.500" /><path d="M4 15.500V19a1.500 1.500 0 0 0 1.500 1.500h13A1.500 1.500 0 0 0 20 19v-3.500" /></>,
  print: <><path d="M7 8.500V3.500h10v5" /><path d="M7 17H5a1.500 1.500 0 0 1-1.500-1.500V10A1.500 1.500 0 0 1 5 8.500h14a1.500 1.500 0 0 1 1.500 1.500v5.500A1.500 1.500 0 0 1 19 17h-2" /><path d="M7 14h10v6.500H7z" /></>,
  pencil: <><path d="M4 20l1-4.500L16.500 4a1.700 1.700 0 0 1 2.400 0L20 5.100a1.700 1.700 0 0 1 0 2.400L8.500 19z" /><path d="M14.500 6l3.500 3.500" /></>,
  bulb: <><path d="M9 17.500c0-2-3-3.500-3-7.500a6 6 0 0 1 12 0c0 4-3 5.500-3 7.500z" /><path d="M9.500 21h5" /></>,
  left: <path d="M19 12H5M11 6l-6 6 6 6" />,
  right: <path d="M5 12h14M13 6l6 6-6 6" />,
  down: <path d="M6 9.500l6 6 6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  eye: <><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" /><circle cx="12" cy="12" r="2.800" /></>,
  hide: <><path d="M4 4l16 16" /><path d="M9.500 6c.8-.3 1.600-.5 2.500-.5 6 0 9.500 6.500 9.500 6.500a16 16 0 0 1-2.800 3.500M6 7.800A16 16 0 0 0 2.500 12S6 18.500 12 18.500c1.500 0 2.900-.4 4-1" /></>,
  people: <><circle cx="9" cy="8.500" r="3.500" /><path d="M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6" /><path d="M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.500c2 .8 3.200 2.600 3.500 5.500" /></>,
  person: <><circle cx="12" cy="8" r="4" /><path d="M4.500 20.500c.7-4.500 3.500-6.500 7.500-6.500s6.800 2 7.500 6.500" /></>,
  play: <><circle cx="12" cy="12" r="9" /><path d="M10 8.500l5.500 3.500-5.500 3.500z" /></>,
  sliders: <><path d="M4 7.500h9M17.500 7.500H20M4 16.500h2.500M11 16.500h9" /><circle cx="15.200" cy="7.500" r="2.200" /><circle cx="8.800" cy="16.500" r="2.200" /></>,
  lock: <><rect x="5" y="10.500" width="14" height="10" rx="1.500" /><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500" /></>,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7.500V13M12 16.300v.1" /></>,
  note: <><path d="M4 5h16v11.500h-8L7.500 20v-3.500H4z" /><path d="M8 9h8M8 12.500h5" /></>,
  table: <><rect x="3.500" y="5" width="17" height="14" rx="1.500" /><path d="M3.500 10h17M9.500 10v9" /></>,
};

export default function Icon({ name, size = 20 }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{D[name]}</svg>
  );
}

/* The reading on the left, the essay on the right. A solid line runs straight
   across (copied); a broken one arrives a little different (reworded). */
export function Picture() {
  const line = (x, y, w, k) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height="7" rx="3.500" fill={k || "#D3DEE8"} />;
  return (
    <svg className="picture" viewBox="0 0 400 220" role="img" aria-label="A reading and an essay side by side. One line is identical in both. Another line is nearly the same.">
      <g transform="translate(8 14)">
        <path d="M0 10a10 10 0 0 1 10-10h122v192H10a10 10 0 0 0-10 10z" fill="#005191" />
        <path d="M12 0h120v182H12z" fill="#fff" stroke="#B9CADA" strokeWidth="1.500" />
        {line(28, 22, 64, "#8FB0CB")}{line(28, 42, 88)}{line(28, 58, 76)}
        {line(28, 80, 88, "#DD042B")}{line(28, 102, 88)}{line(28, 118, 70)}
        {line(28, 140, 88, "#FDC300")}{line(28, 158, 60)}
      </g>
      <g transform="translate(236 24)">
        <path d="M0 6a6 6 0 0 1 6-6h112l34 34v146a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6z" fill="#fff" stroke="#B9CADA" strokeWidth="1.500" />
        <path d="M118 0v28a6 6 0 0 0 6 6h28" fill="#E6EEF5" stroke="#B9CADA" strokeWidth="1.500" />
        {line(20, 24, 70, "#8FB0CB")}{line(20, 46, 108)}
        {line(20, 66, 108, "#DD042B")}{line(20, 86, 108)}{line(20, 102, 92)}
        {line(20, 128, 34, "#FDC300")}{line(58, 128, 22)}{line(84, 128, 44, "#FDC300")}
        {line(20, 148, 108)}{line(20, 164, 66)}
      </g>
      <path className="draw" pathLength="1" d="M128 97.500C172 97.500 206 93.500 252 93.500" fill="none" stroke="#DD042B" strokeWidth="2.500" strokeLinecap="round" />
      <path className="draw late" d="M128 157.500C172 157.500 206 155.500 252 155.500" fill="none" stroke="#C99700" strokeWidth="2.500" strokeLinecap="round" strokeDasharray="7 7" />
    </svg>
  );
}
