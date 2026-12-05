// Sheet-with-lines glyph — deliberately unlike the rosary ring and the plain
// cross used by the other start-screen tiles.
export default function PlanIcon({ color }: { color: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <rect x="3.5" y="2.5" width="13" height="15" rx="2.5" fill="none" stroke={color} strokeWidth="1.5" />
      <line x1="6.75" y1="7" x2="13.25" y2="7" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="6.75" y1="10.5" x2="13.25" y2="10.5" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="6.75" y1="14" x2="10.75" y2="14" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
