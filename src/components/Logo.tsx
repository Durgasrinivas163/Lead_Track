/**
 * LeadTrack logo mark: lightbulb with gear + orbit rings, supplied by
 * the owner. The bulb mark is extracted to public/logo.png (graph-paper
 * background removed, "LEAD TRACK" wordmark cropped off since the app
 * name already sits beside the mark); PWA icons under public/icons/
 * are generated from the same image.
 */
export default function Logo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <img
      src="/logo.png"
      alt="LeadTrack logo"
      className={`${className} object-contain`}
      draggable={false}
    />
  );
}
