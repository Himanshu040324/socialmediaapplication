// Fixed instead of random, so the server and the browser draw the same dots.
const PARTICLES = Array.from({ length: 20 }, (_, i) => ({
  left: `${(i * 37 + 9) % 100}%`,
  top: `${(i * 61 + 17) % 100}%`,
  animationDelay: `${(i * 3) % 8}s`,
  animationDuration: `${6 + ((i * 5) % 7)}s`,
  width: `${1 + (i % 3)}px`,
  height: `${1 + (i % 3)}px`,
  opacity: (15 + (i % 5) * 6) / 100,
}));

// The dots that float behind the account forms. The page has the styles for `particle`.
export default function Particles() {
  return PARTICLES.map((style, i) => (
    <span key={i} className="particle" style={style} aria-hidden="true" />
  ));
}
