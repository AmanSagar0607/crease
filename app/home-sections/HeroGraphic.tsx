import h from '../home.module.css';

const heights = [137.4106, 188.9514, 237.7962, 283.3654, 324.6643, 359.4172, 359.4172, 324.6643, 283.3654, 237.7962, 188.9514, 137.4106];

export default function HeroGraphic() {
  return (
    <div className={h.heroGraphic} aria-hidden="true">
      <svg viewBox="0 0 1271 599" preserveAspectRatio="none" focusable="false">
        <defs>
          <linearGradient id="zappa-hero-ramp" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#3b0d02" />
            <stop offset=".18" stopColor="#a32c05" />
            <stop offset=".3" stopColor="#c43215" />
            <stop offset=".45" stopColor="#f97316" />
            <stop offset=".6" stopColor="#fb923c" />
            <stop offset=".72" stopColor="#fdba74" />
            <stop offset=".85" stopColor="#fee7c8" />
            <stop offset="1" stopColor="#fff5e6" stopOpacity="0" />
          </linearGradient>
          <filter id="zappa-hero-blur" x="-12%" y="-11%" width="124%" height="122%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        {heights.map((height, index) => (
          <rect
            key={index}
            x={index * 105.9167}
            y={599 - height}
            width="130.2775"
            height={height}
            fill="url(#zappa-hero-ramp)"
            filter="url(#zappa-hero-blur)"
          />
        ))}
      </svg>
    </div>
  );
}
