/** The palette swatches change the artwork using just the shared CSS variables. */
export function Coast() {
  return (
    <svg className="coast" viewBox="0 0 480 238" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2=".12" y2="1">
          <stop stopColor="var(--wm-key)" stopOpacity=".24" />
          <stop offset=".95" stopColor="var(--wm-key)" stopOpacity=".04" />
        </linearGradient>
        <linearGradient id="water" x2=".1" y2="1">
          <stop stopColor="var(--wm-support)" stopOpacity=".34" />
          <stop offset="1" stopColor="var(--wm-support)" stopOpacity=".86" />
        </linearGradient>
        <path id="gull" d="M-10 2 Q-4 -1 0 4 Q2 -3 10 -4" />
      </defs>
      <path fill="#fff" d="M0 0H480V238H0z" />
      <path fill="url(#sky)" d="M0 0H480V238H0z" />
      <circle cx="323" cy="108" r="65" fill="var(--wm-key)" />
      <g stroke="#242340" strokeLinecap="round" strokeWidth="2.1" fill="none">
        <use href="#gull" transform="translate(186 56) rotate(-8)" />
        <use href="#gull" transform="translate(227 44) rotate(10) scale(.7)" />
        <use href="#gull" transform="translate(217 73) scale(.56)" />
      </g>
      <path
        fill="var(--wm-support)"
        opacity=".19"
        d="M0 133Q85 102 145 124T269 128 Q309 124 365 107 T480 84V160H0Z"
      />
      <path fill="var(--wm-support)" opacity=".5" d="M480 95Q431 96 381 121T268 150H480Z" />
      <path fill="#fff" d="M0 144H480V238H0Z" />
      <path fill="url(#water)" d="M0 144H480V238H0Z" />
      <g stroke="#fff" fill="none" strokeWidth="1.7" opacity=".9" strokeLinecap="round">
        <path d="M267 150h91m-82 5h51m6 0h13m-58 6h58m-46 5h25m7 0h6m-42 6h24m-17 6h21m-10 6h8" />
        <path d="M383 150h30m-8 6h40m-198 14h21m-64 9h18m28 9h27m99-11h23m-60 20h46" />
      </g>
      <g transform="translate(102 55)">
        <path fill="#222b5d" d="M-8 27V12L0 5 8 12V27ZM-1 0H1V9H-1Z" />
        <path fill="#fff" d="M-5 15H5V24H-5ZM-8 28H8L16 82H-16Z" />
        <path fill="var(--wm-key)" d="M-9 37H9L11 49H-11ZM-13 61H13L15 73H-15Z" />
        <path fill="#182656" opacity=".2" d="M3 29H8L16 82H6Z" />
        <path stroke="#222b5d" strokeWidth="3" d="M-11 27H11M-10 13H10" />
      </g>
      <path
        fill="var(--wm-support)"
        d="M0 105Q44 107 64 123L99 130 135 128 164 148 195 155 245 172H0Z"
      />
      <path
        fill="#101d4d"
        opacity=".36"
        d="M0 105Q44 107 64 123L99 130 135 128 164 148 195 155 245 172H0Z"
      />
      <path fill="var(--wm-support)" d="M0 128Q80 121 125 154T238 189C340 199 371 131 480 130V238H0Z" />
      <path stroke="#fff" opacity=".63" fill="none" d="M4 154C118 122 138 237 290 198S409 148 490 146" />
      <path fill="#111d52" opacity=".34" d="M0 173C99 135 155 248 297 210S435 159 480 153V238H0Z" />
      <path fill="#182652" opacity=".52" d="M0 208C112 161 214 254 345 219S456 194 480 193V238H0Z" />
    </svg>
  )
}
