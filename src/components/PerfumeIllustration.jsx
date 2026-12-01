export default function PerfumeIllustration() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="perfume-art"
      viewBox="0 0 360 260"
      fill="none"
    >
      <defs>
        <linearGradient id="glass" x2="1" y2=".25">
          <stop stopColor="#f3bc9c" />
          <stop offset=".18" stopColor="#ffe9d2" />
          <stop offset=".55" stopColor="#f5c2a7" />
          <stop offset="1" stopColor="#af675e" />
        </linearGradient>
        <linearGradient id="amber" x2="1" y2=".3">
          <stop stopColor="#a4613d" />
          <stop offset=".25" stopColor="#edb579" />
          <stop offset="1" stopColor="#a45943" />
        </linearGradient>
      </defs>
      <g stroke="#edc99f" opacity=".34">
        <path d="M66 200V110a114 114 0 0 1 228 0v90 M74 200V110a106 106 0 0 1 212 0v90" />
        <path d="M23 221h314m-291 6h268" />
      </g>
      <g stroke="#d7ad90" strokeWidth="2" strokeLinejoin="round">
        <path d="M62 214q30-43 27-102m-6 55q-24-9-26-33 24 8 26 33zm5-26q-1-22 16-37 3 24-16 37zm-17 49q-26-5-33-28 25 4 33 28zm8-15q6-23 27-29-2 23-27 29z" />
      </g>
      <ellipse cx="187" cy="216" rx="109" ry="7" fill="#260d21" opacity=".48" />
      <g stroke="#f4d0b1" strokeLinejoin="round">
        <path d="M223 128h25v11l16 11v56q0 7-7 7h-44q-7 0-7-7v-56l17-11z" fill="url(#amber)" />
        <rect x="221" y="106" width="29" height="21" rx="3" fill="#572e42" />
        <path d="M223 131h24m-33 24v43" />
        <rect x="217" y="165" width="35" height="20" rx="2" fill="#f3dbb6" />
        <path
          d="M152 83h29v14q0 6 11 9l15 5q8 3 8 12v78q0 12-12 12h-75q-12 0-12-12v-78q0-9 9-12l16-5q11-3 11-9z"
          fill="url(#glass)"
          strokeWidth="2"
        />
        <path d="M125 124v73q0 7 8 7h62m-66-91 17-5m6-17h29" opacity=".85" />
        <rect x="146" y="62" width="41" height="21" rx="3" fill="#673748" />
        <path d="M151 65v15m6-15v15m6-15v15m6-15v15m6-15v15m6-15v15" opacity=".55" />
        <rect x="133" y="136" width="65" height="49" rx="2" fill="#fff3df" />
      </g>
      <g stroke="#7e4655">
        <path d="M153 174h25m-13-8c-5-11-3-15 1-19 6 6 6 13-1 19zm-1-1q-12-1-13-12 11 2 13 12zm3 0q1-10 12-13-1 11-12 13z" />
      </g>
    </svg>
  );
}
