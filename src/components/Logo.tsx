/**
 * LeadTrack logo mark ("LT Arrow", concept 3): the L flows into an
 * upward arrow (growth/targets) with a slate flag-bar for the T.
 * Vector redraw of the approved concept; used in the sidebar,
 * mobile header and login page. PWA/favicon PNGs are generated
 * from the same geometry (see public/icons/).
 */
export default function Logo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} role="img" aria-label="LeadTrack logo">
      <path
        fill="#047857"
        d="M110 150h60v180h70V215H195l75-110 75 110h-45v175H110z"
      />
      <polygon fill="#334155" points="335,245 430,245 395,290 335,290" />
    </svg>
  );
}
