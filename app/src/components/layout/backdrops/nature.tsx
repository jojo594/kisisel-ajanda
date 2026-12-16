/** Ufuktaki güneş ve üst üste binen tepeler */
export function Nature() {
  return (
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" fill="none" className="absolute inset-0 size-full">
      <defs>
        <radialGradient id="sun">
          <stop offset="0%" stopColor="#ffe2a8" stopOpacity="0.9" />
          <stop offset="18%" stopColor="#ffcf86" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#f0b060" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hill-1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5b7a72" />
          <stop offset="100%" stopColor="#2f4a3c" />
        </linearGradient>
        <linearGradient id="hill-2" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8aa23a" />
          <stop offset="100%" stopColor="#2c4a22" />
        </linearGradient>
        <linearGradient id="hill-3" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7f9c2e" />
          <stop offset="55%" stopColor="#3c5f22" />
          <stop offset="100%" stopColor="#1c3314" />
        </linearGradient>
        <linearGradient id="hill-4" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4c6f24" />
          <stop offset="100%" stopColor="#14260e" />
        </linearGradient>
      </defs>
      <circle cx="1080" cy="400" r="330" fill="url(#sun)" />
      <path d="M0 470C180 430 300 400 470 440s300 60 480 10 330-50 490 0V900H0Z" fill="url(#hill-1)" opacity="0.7" />
      <path d="M0 600C220 590 420 620 640 570s420-160 800-110V900H0Z" fill="url(#hill-2)" opacity="0.85" />
      <path d="M0 610C200 520 420 560 660 660s480 110 780 20V900H0Z" fill="url(#hill-3)" opacity="0.9" />
      <path d="M0 800C300 830 560 790 840 760s420-40 600 10V900H0Z" fill="url(#hill-4)" />
    </svg>
  );
}
