// Own cartoon mascots for the video slots (hand-drawn SVG, bold outlines).
// `head` crops the drawing to the head, used for the wild symbol.
import type { ReactNode } from "react";

const O = "#22152b";

function Art({ full, head, isHead, label, children }: { full: string; head: string; isHead?: boolean; label: string; children: ReactNode }) {
  return (
    <svg viewBox={isHead ? head : full} className="sm-mascot-svg" role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <g stroke={O} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round">
        {children}
      </g>
    </svg>
  );
}

export type MascotProps = { head?: boolean };

export function KaterMascot({ head }: MascotProps) {
  return (
    <Art full="0 0 200 245" head="24 0 152 150" isHead={head} label="Kapitän Kater">
      {!head && (
        <>
          <path d="M146 205 C190 196 194 150 170 128" fill="none" strokeWidth={16} />
          <path d="M146 205 C190 196 194 150 170 128" fill="none" stroke="#f08a2c" strokeWidth={8} />
          <path d="M58 150 Q100 134 142 150 L152 226 Q100 240 48 226 Z" fill="#b8323f" />
          <path d="M84 147 L100 198 L116 147 Z" fill="#f4ead8" />
          <rect x="52" y="196" width="96" height="14" rx="4" fill="#3b2a1d" />
          <rect x="91" y="193" width="18" height="20" rx="3" fill="#f2c14e" />
          <circle cx="66" cy="170" r="4" fill="#f2c14e" strokeWidth={2} />
          <circle cx="134" cy="170" r="4" fill="#f2c14e" strokeWidth={2} />
          <ellipse cx="78" cy="231" rx="21" ry="9" fill="#2b2230" />
          <ellipse cx="122" cy="231" rx="21" ry="9" fill="#2b2230" />
          <path d="M152 166 L192 100" stroke={O} strokeWidth={13} />
          <path d="M152 166 L192 100" stroke="#dfe7f0" strokeWidth={6} />
          <path d="M140 160 L164 174" strokeWidth={8} />
          <path d="M140 160 L164 174" stroke="#f2c14e" strokeWidth={3} />
          <circle cx="152" cy="170" r="12" fill="#f08a2c" />
          <circle cx="54" cy="182" r="12" fill="#f08a2c" />
        </>
      )}
      <path d="M52 80 L44 28 L88 54 Z" fill="#f08a2c" />
      <path d="M148 80 L156 28 L112 54 Z" fill="#f08a2c" />
      <path d="M57 68 L53 42 L74 56 Z" fill="#ffb3a1" stroke="none" />
      <path d="M143 68 L147 42 L126 56 Z" fill="#ffb3a1" stroke="none" />
      <ellipse cx="100" cy="96" rx="58" ry="50" fill="#f08a2c" />
      <path d="M100 50 L100 66 M84 52 L88 64 M116 52 L112 64" stroke="#b8561a" strokeWidth={5} />
      <ellipse cx="100" cy="118" rx="31" ry="20" fill="#ffe3c2" />
      <ellipse cx="78" cy="94" rx="13" ry="12" fill="#fff" />
      <circle cx="81" cy="96" r="6" fill={O} stroke="none" />
      <circle cx="83" cy="93" r="2" fill="#fff" stroke="none" />
      <path d="M61 78 L93 86" strokeWidth={6} />
      <path d="M112 86 Q86 72 46 78" fill="none" strokeWidth={4} />
      <ellipse cx="122" cy="94" rx="15" ry="13" fill="#1d1420" />
      <path d="M93 108 L107 108 L100 116 Z" fill="#ff8fa3" />
      <path d="M84 121 Q100 133 117 119" fill="none" />
      <path d="M104 126 L108 135 L112 124 Z" fill="#fff" strokeWidth={3} />
      <path d="M70 114 L42 108 M70 121 L40 124 M130 114 L158 108 M130 121 L160 124" fill="none" strokeWidth={3} />
      <path d="M30 62 Q100 30 170 62 Q150 46 100 44 Q50 46 30 62 Z" fill="#3a2b45" />
      <path d="M56 54 Q60 8 100 6 Q140 8 144 54 Q100 42 56 54 Z" fill="#2a1f33" />
      <path d="M32 61 Q100 31 168 61" fill="none" stroke="#f2c14e" strokeWidth={4} />
      <circle cx="100" cy="28" r="9" fill="#fff" strokeWidth={3} />
      <path d="M89 40 L111 46 M111 40 L89 46" stroke="#fff" strokeWidth={4} />
      <circle cx="97" cy="27" r="2" fill={O} stroke="none" />
      <circle cx="103" cy="27" r="2" fill={O} stroke="none" />
    </Art>
  );
}

export function BaerMascot({ head }: MascotProps) {
  return (
    <Art full="0 0 200 245" head="26 8 148 140" isHead={head} label="Honigbär">
      {!head && (
        <>
          <ellipse cx="100" cy="188" rx="60" ry="50" fill="#a0622d" />
          <ellipse cx="100" cy="196" rx="38" ry="34" fill="#d9a36a" />
          <ellipse cx="70" cy="232" rx="20" ry="10" fill="#8a5225" />
          <ellipse cx="130" cy="232" rx="20" ry="10" fill="#8a5225" />
          <path d="M76 180 Q72 222 100 224 Q128 222 124 180 Z" fill="#d9822b" />
          <rect x="72" y="170" width="56" height="13" rx="6" fill="#b8651d" />
          <path d="M77 172 Q100 160 123 172 Q119 188 113 178 Q106 192 100 179 Q93 190 88 177 Q82 186 77 172 Z" fill="#ffc93c" />
          <path d="M86 196 L114 196" stroke="#ffe7a0" strokeWidth={4} />
          <circle cx="70" cy="192" r="13" fill="#a0622d" />
          <circle cx="130" cy="192" r="13" fill="#a0622d" />
          <ellipse cx="170" cy="40" rx="10" ry="7" fill="#ffd23f" strokeWidth={3} />
          <path d="M166 34 L166 46 M172 34 L172 46" strokeWidth={3} />
          <ellipse cx="166" cy="29" rx="7" ry="5" fill="#e8f6ff" strokeWidth={2.5} />
          <ellipse cx="175" cy="29" rx="7" ry="5" fill="#e8f6ff" strokeWidth={2.5} />
        </>
      )}
      <circle cx="56" cy="54" r="21" fill="#a0622d" />
      <circle cx="144" cy="54" r="21" fill="#a0622d" />
      <circle cx="56" cy="54" r="10" fill="#e9c28f" stroke="none" />
      <circle cx="144" cy="54" r="10" fill="#e9c28f" stroke="none" />
      <ellipse cx="100" cy="94" rx="58" ry="52" fill="#a0622d" />
      <path d="M68 50 Q100 38 132 50 Q130 66 123 56 Q118 74 111 58 Q101 68 95 56 Q87 70 81 56 Q74 64 68 50 Z" fill="#ffc93c" />
      <ellipse cx="100" cy="116" rx="29" ry="22" fill="#f0d0a0" />
      <ellipse cx="78" cy="90" rx="11" ry="12" fill="#fff" />
      <ellipse cx="122" cy="90" rx="11" ry="12" fill="#fff" />
      <circle cx="80" cy="94" r="6" fill={O} stroke="none" />
      <circle cx="124" cy="94" r="6" fill={O} stroke="none" />
      <circle cx="82" cy="91" r="2" fill="#fff" stroke="none" />
      <circle cx="126" cy="91" r="2" fill="#fff" stroke="none" />
      <path d="M64 74 Q76 66 90 74 M110 72 Q124 64 136 70" fill="none" strokeWidth={5} />
      <ellipse cx="100" cy="106" rx="11" ry="8" fill={O} />
      <path d="M84 120 Q100 136 117 119" fill="none" />
      <path d="M104 126 Q112 140 121 126 Z" fill="#ff7f97" strokeWidth={3.5} />
    </Art>
  );
}

export function PinguinMascot({ head }: MascotProps) {
  return (
    <Art full="0 0 200 245" head="30 0 140 150" isHead={head} label="Pinguin Polo">
      {!head && (
        <>
          <ellipse cx="80" cy="234" rx="18" ry="8" fill="#ff9d2e" />
          <ellipse cx="120" cy="234" rx="18" ry="8" fill="#ff9d2e" />
          <path d="M44 132 Q18 162 28 190 Q46 172 52 152 Z" fill="#1f2a44" />
          <path d="M156 132 Q182 150 178 178 Q160 168 150 152 Z" fill="#1f2a44" />
          <path d="M166 178 Q184 160 198 178 Q184 196 166 178 Z" fill="#8fd3ff" strokeWidth={4} />
          <path d="M168 178 L156 168 L156 190 Z" fill="#8fd3ff" strokeWidth={4} />
        </>
      )}
      <path d="M100 38 C150 38 166 110 160 170 C156 215 130 232 100 232 C70 232 44 215 40 170 C34 110 50 38 100 38 Z" fill="#1f2a44" />
      <path d="M100 96 C130 96 142 140 138 180 C134 212 118 224 100 224 C82 224 66 212 62 180 C58 140 70 96 100 96 Z" fill="#f4f7fb" />
      <ellipse cx="81" cy="86" rx="21" ry="23" fill="#f4f7fb" stroke="none" />
      <ellipse cx="119" cy="86" rx="21" ry="23" fill="#f4f7fb" stroke="none" />
      <circle cx="85" cy="88" r="8" fill={O} stroke="none" />
      <circle cx="115" cy="88" r="8" fill={O} stroke="none" />
      <circle cx="88" cy="85" r="2.5" fill="#fff" stroke="none" />
      <circle cx="118" cy="85" r="2.5" fill="#fff" stroke="none" />
      <path d="M66 68 Q78 58 94 66 M106 70 L134 68" fill="none" strokeWidth={5} />
      <path d="M84 102 Q100 92 116 102 Q100 122 84 102 Z" fill="#ff9d2e" />
      <path d="M90 108 Q100 112 112 106" fill="none" strokeWidth={3} />
      <path d="M54 120 Q100 138 146 120 L148 136 Q100 154 52 136 Z" fill="#e23b4b" />
      <path d="M118 134 L132 176 L116 180 L108 140 Z" fill="#e23b4b" />
      <path d="M70 126 L68 142 M90 132 L90 146 M110 132 L110 146 M130 126 L132 142" stroke="#fff" strokeWidth={4} />
      <path d="M54 62 Q56 18 100 16 Q144 18 146 62 Z" fill="#3aa0e8" />
      <rect x="50" y="56" width="100" height="15" rx="7" fill="#2a7fc0" />
      <circle cx="100" cy="13" r="12" fill="#fff" />
    </Art>
  );
}

export function DracheMascot({ head }: MascotProps) {
  return (
    <Art full="0 0 200 245" head="28 4 144 146" isHead={head} label="Drache">
      {!head && (
        <>
          <path d="M56 128 L8 72 L22 112 L2 114 L42 158 Z" fill="#7b4fc9" />
          <path d="M144 128 L192 72 L178 112 L198 114 L158 158 Z" fill="#7b4fc9" />
          <path d="M140 204 Q192 204 186 160" fill="none" strokeWidth={14} />
          <path d="M140 204 Q192 204 186 160" fill="none" stroke="#3fbf8a" strokeWidth={6} />
          <path d="M178 162 L186 140 L196 162 Z" fill="#7b4fc9" />
          <ellipse cx="100" cy="182" rx="54" ry="48" fill="#3fbf8a" />
          <ellipse cx="100" cy="190" rx="33" ry="34" fill="#f6e3a0" />
          <path d="M74 178 L126 178 M70 194 L130 194 M74 210 L126 210" fill="none" stroke="#d8b867" strokeWidth={4} />
          <ellipse cx="58" cy="230" rx="24" ry="9" fill="#f2c14e" />
          <ellipse cx="142" cy="230" rx="24" ry="9" fill="#f2c14e" />
          <ellipse cx="100" cy="234" rx="26" ry="9" fill="#ffd866" />
          <ellipse cx="78" cy="220" rx="16" ry="7" fill="#ffd866" />
          <ellipse cx="124" cy="221" rx="16" ry="7" fill="#f2c14e" />
        </>
      )}
      <path d="M66 58 L50 16 L84 48 Z" fill="#f4ead8" />
      <path d="M134 58 L150 16 L116 48 Z" fill="#f4ead8" />
      <ellipse cx="100" cy="94" rx="56" ry="48" fill="#3fbf8a" />
      <path d="M46 92 L30 84 L44 104 Z M154 92 L170 84 L156 104 Z" fill="#7b4fc9" />
      <ellipse cx="100" cy="118" rx="35" ry="22" fill="#6fe0ad" />
      <circle cx="90" cy="110" r="3" fill={O} stroke="none" />
      <circle cx="110" cy="110" r="3" fill={O} stroke="none" />
      <ellipse cx="77" cy="88" rx="13" ry="14" fill="#fff8c9" />
      <ellipse cx="123" cy="88" rx="13" ry="14" fill="#fff8c9" />
      <ellipse cx="79" cy="92" rx="3.5" ry="8" fill={O} stroke="none" />
      <ellipse cx="121" cy="92" rx="3.5" ry="8" fill={O} stroke="none" />
      <path d="M62 88 Q77 70 92 86 Z" fill="#3fbf8a" />
      <path d="M108 86 Q123 70 138 88 Z" fill="#3fbf8a" />
      <path d="M78 126 Q100 142 124 124" fill="none" />
      <path d="M86 130 L89 139 L93 132 Z M114 131 L111 139 L107 133 Z" fill="#fff" strokeWidth={3} />
      <circle cx="148" cy="104" r="7" fill="#d9dde8" strokeWidth={3} />
      <circle cx="160" cy="96" r="5" fill="#d9dde8" strokeWidth={3} />
      <g transform="rotate(-12 100 40)">
        <path d="M78 52 L82 26 L93 40 L100 20 L107 40 L118 26 L122 52 Z" fill="#f2c14e" />
        <circle cx="100" cy="44" r="4" fill="#e23b4b" strokeWidth={2.5} />
      </g>
    </Art>
  );
}

export function EuleMascot({ head }: MascotProps) {
  return (
    <Art full="0 0 200 245" head="28 0 144 152" isHead={head} label="Zauber-Eule">
      {!head && (
        <>
          <ellipse cx="100" cy="172" rx="60" ry="62" fill="#7a5235" />
          <ellipse cx="100" cy="186" rx="38" ry="42" fill="#e6c9a0" />
          <path d="M80 170 L86 176 L92 170 M108 170 L114 176 L120 170 M92 188 L100 194 L108 188 M80 204 L86 210 L92 204 M108 204 L114 210 L120 204" fill="none" stroke="#b08a5c" strokeWidth={3} />
          <path d="M44 140 Q18 190 52 222 Q62 182 58 150 Z" fill="#5e3d26" />
          <path d="M156 140 Q176 170 160 196 Q146 176 144 150 Z" fill="#5e3d26" />
          <path d="M152 184 L188 124" stroke={O} strokeWidth={10} />
          <path d="M152 184 L188 124" stroke="#5a3a8a" strokeWidth={4} />
          <path d="M188 106 L192 118 L204 120 L194 127 L197 139 L188 131 L178 138 L182 127 L172 120 L184 118 Z" fill="#ffd84d" strokeWidth={3} />
          <path d="M82 230 L76 240 M88 230 L88 241 M94 230 L100 240 M106 230 L100 240 M112 230 L112 241 M118 230 L124 240" stroke="#f2a43a" strokeWidth={4} />
        </>
      )}
      <ellipse cx="100" cy="108" rx="58" ry="46" fill="#7a5235" />
      <circle cx="78" cy="108" r="26" fill="#f1dcb8" />
      <circle cx="122" cy="108" r="26" fill="#f1dcb8" />
      <circle cx="79" cy="109" r="12" fill="#fff" />
      <circle cx="121" cy="109" r="12" fill="#fff" />
      <circle cx="81" cy="111" r="7" fill={O} stroke="none" />
      <circle cx="119" cy="111" r="7" fill={O} stroke="none" />
      <circle cx="83" cy="108" r="2.5" fill="#fff" stroke="none" />
      <circle cx="121" cy="108" r="2.5" fill="#fff" stroke="none" />
      <circle cx="78" cy="108" r="21" fill="none" stroke="#d9b24a" strokeWidth={5} />
      <circle cx="122" cy="108" r="21" fill="none" stroke="#d9b24a" strokeWidth={5} />
      <path d="M98 104 L102 104" stroke="#d9b24a" strokeWidth={5} />
      <path d="M92 126 L108 126 L100 142 Z" fill="#f2a43a" />
      <ellipse cx="100" cy="74" rx="66" ry="12" fill="#2b2f7a" />
      <path d="M58 72 Q84 60 94 8 Q100 -2 112 6 Q124 30 120 34 Q132 50 142 72 Q100 84 58 72 Z" fill="#2f3a9e" />
      <path d="M96 30 L99 38 L107 38 L101 43 L103 51 L96 46 L89 51 L91 43 L85 38 L93 38 Z" fill="#ffd84d" strokeWidth={2.5} />
      <path d="M120 54 A9 9 0 1 1 112 44 A7 7 0 1 0 120 54 Z" fill="#ffe9a0" strokeWidth={2.5} />
      <circle cx="78" cy="58" r="3" fill="#ffd84d" stroke="none" />
    </Art>
  );
}

export function FroschMascot({ head }: MascotProps) {
  return (
    <Art full="0 0 200 245" head="26 34 148 124" isHead={head} label="Glücksfrosch">
      {!head && (
        <>
          <ellipse cx="50" cy="214" rx="28" ry="17" fill="#4fb43e" />
          <ellipse cx="150" cy="214" rx="28" ry="17" fill="#4fb43e" />
          <ellipse cx="100" cy="184" rx="58" ry="46" fill="#5cc84a" />
          <ellipse cx="100" cy="194" rx="36" ry="30" fill="#e8f5a8" />
          <path d="M28 228 L40 220 L46 232 L56 222 L64 232" fill="none" strokeWidth={4} />
          <path d="M136 232 L144 222 L154 232 L160 220 L172 228" fill="none" strokeWidth={4} />
          <circle cx="146" cy="190" r="26" fill="#f2c14e" />
          <circle cx="146" cy="190" r="18" fill="#ffd866" strokeWidth={3} />
          <path d="M146 178 L149.5 186 L158 186.5 L151.5 192 L153.5 200 L146 195.5 L138.5 200 L140.5 192 L134 186.5 L142.5 186 Z" fill="#e0a020" strokeWidth={2} />
          <circle cx="124" cy="196" r="9" fill="#5cc84a" />
          <circle cx="168" cy="196" r="9" fill="#5cc84a" />
        </>
      )}
      <circle cx="64" cy="76" r="25" fill="#5cc84a" />
      <circle cx="136" cy="76" r="25" fill="#5cc84a" />
      <ellipse cx="100" cy="114" rx="68" ry="44" fill="#5cc84a" />
      <circle cx="64" cy="76" r="16" fill="#fff" />
      <circle cx="136" cy="76" r="16" fill="#fff" />
      <circle cx="67" cy="79" r="8" fill={O} stroke="none" />
      <circle cx="133" cy="79" r="8" fill={O} stroke="none" />
      <circle cx="70" cy="76" r="2.5" fill="#fff" stroke="none" />
      <circle cx="136" cy="76" r="2.5" fill="#fff" stroke="none" />
      <path d="M48 70 Q64 62 80 70 Z M120 70 Q136 62 152 70 Z" fill="#5cc84a" />
      <circle cx="84" cy="98" r="4" fill="#3f9a32" stroke="none" />
      <circle cx="118" cy="94" r="5" fill="#3f9a32" stroke="none" />
      <circle cx="60" cy="110" r="4" fill="#3f9a32" stroke="none" />
      <ellipse cx="46" cy="124" rx="9" ry="5" fill="#ff9fb4" stroke="none" opacity={0.8} />
      <ellipse cx="154" cy="124" rx="9" ry="5" fill="#ff9fb4" stroke="none" opacity={0.8} />
      <path d="M56 118 Q100 162 144 118 Q100 134 56 118 Z" fill="#7a1f3a" />
      <path d="M86 140 Q100 132 114 140 Q100 152 86 140 Z" fill="#ff7f97" strokeWidth={3} />
      <path d="M86 60 L90 44 L97 54 L100 40 L103 54 L110 44 L114 60 Z" fill="#f2c14e" strokeWidth={3.5} />
    </Art>
  );
}

export const MASCOTS = {
  kater: KaterMascot,
  baer: BaerMascot,
  pinguin: PinguinMascot,
  drache: DracheMascot,
  eule: EuleMascot,
  frosch: FroschMascot,
} as const;
export type MascotId = keyof typeof MASCOTS;
