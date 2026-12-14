// 16 more own cartoon mascots for the new slots (hand-drawn SVG, same bold style).
import { Art, O, type MascotProps } from "./mascotArt";

/** a thick limb or tentacle: dark outline with a coloured line on top */
function Limb({ d, color, w = 13 }: { d: string; color: string; w?: number }) {
  return (
    <>
      <path d={d} fill="none" strokeWidth={w + 9} />
      <path d={d} fill="none" stroke={color} strokeWidth={w} />
    </>
  );
}

/** simple round body below the head */
function Body({ fill, belly, feet }: { fill: string; belly?: string; feet?: string }) {
  return (
    <>
      <ellipse cx="78" cy="231" rx="20" ry="9" fill={feet ?? fill} />
      <ellipse cx="122" cy="231" rx="20" ry="9" fill={feet ?? fill} />
      <path d="M58 148 Q100 132 142 148 L150 222 Q100 238 50 222 Z" fill={fill} />
      {belly && <ellipse cx="100" cy="192" rx="28" ry="28" fill={belly} />}
    </>
  );
}

/** two cartoon eyes */
function Eyes({ y = 92, dx = 21, rx = 11, ry = 12, look = 2 }: { y?: number; dx?: number; rx?: number; ry?: number; look?: number }) {
  return (
    <>
      <ellipse cx={100 - dx} cy={y} rx={rx} ry={ry} fill="#fff" />
      <ellipse cx={100 + dx} cy={y} rx={rx} ry={ry} fill="#fff" />
      <circle cx={100 - dx + look} cy={y + 2} r={rx * 0.55} fill={O} stroke="none" />
      <circle cx={100 + dx + look} cy={y + 2} r={rx * 0.55} fill={O} stroke="none" />
      <circle cx={100 - dx + look + 2} cy={y - 1} r={2.2} fill="#fff" stroke="none" />
      <circle cx={100 + dx + look + 2} cy={y - 1} r={2.2} fill="#fff" stroke="none" />
    </>
  );
}

const Cheeks = ({ y = 114, dx = 38 }: { y?: number; dx?: number }) => (
  <>
    <ellipse cx={100 - dx} cy={y} rx="9" ry="5" fill="#ff9fb4" stroke="none" opacity={0.75} />
    <ellipse cx={100 + dx} cy={y} rx="9" ry="5" fill="#ff9fb4" stroke="none" opacity={0.75} />
  </>
);

export function KrakeMascot({ head }: MascotProps) {
  const c = "#b46bff";
  return (
    <Art full="0 0 200 245" head="26 2 148 146" isHead={head} label="Krake">
      {!head && (
        <>
          <Limb d="M62 126 Q32 158 46 190 Q56 214 34 226" color={c} />
          <Limb d="M82 134 Q68 180 82 206 Q90 224 76 236" color={c} />
          <Limb d="M100 138 Q104 190 98 234" color={c} />
          <Limb d="M118 134 Q132 180 118 206 Q110 224 124 236" color={c} />
          <Limb d="M138 126 Q168 158 154 190 Q144 214 166 226" color={c} />
          <circle cx="42" cy="196" r="4" fill="#f0d0ff" stroke="none" />
          <circle cx="160" cy="196" r="4" fill="#f0d0ff" stroke="none" />
          <circle cx="178" cy="214" r="13" fill="#f4f7fb" />
          <circle cx="174" cy="210" r="4" fill="#fff" stroke="none" />
        </>
      )}
      <path d="M36 116 Q30 28 100 24 Q170 28 164 116 Q150 142 100 142 Q50 142 36 116 Z" fill={c} />
      <circle cx="68" cy="50" r="7" fill="#d9a6ff" stroke="none" />
      <circle cx="128" cy="44" r="5" fill="#d9a6ff" stroke="none" />
      <circle cx="148" cy="74" r="6" fill="#d9a6ff" stroke="none" />
      <Eyes y={90} dx={22} rx={15} ry={17} />
      <Cheeks y={114} dx={42} />
      <path d="M84 118 Q100 132 116 118" fill="none" />
      <path d="M82 30 L86 10 L94 22 L100 6 L106 22 L114 10 L118 30 Z" fill="#f2c14e" strokeWidth={4} />
    </Art>
  );
}

export function MaulwurfMascot({ head }: MascotProps) {
  const fur = "#6b5a6e";
  return (
    <Art full="0 0 200 245" head="24 0 152 150" isHead={head} label="Maulwurf Gustav">
      {!head && (
        <>
          <Body fill={fur} belly="#8f7f92" feet="#ff9fbf" />
          <path d="M150 172 L184 98" stroke={O} strokeWidth={13} />
          <path d="M150 172 L184 98" stroke="#a0622d" strokeWidth={6} />
          <path d="M160 92 Q186 76 200 104" fill="none" stroke={O} strokeWidth={12} />
          <path d="M160 92 Q186 76 200 104" fill="none" stroke="#c9d3dc" strokeWidth={6} />
          <circle cx="150" cy="172" r="12" fill="#ff9fbf" />
          <circle cx="52" cy="182" r="12" fill="#ff9fbf" />
          <circle cx="40" cy="214" r="10" fill="#f2c14e" />
        </>
      )}
      <ellipse cx="100" cy="98" rx="58" ry="52" fill={fur} />
      <ellipse cx="100" cy="118" rx="36" ry="24" fill="#a89aa9" />
      <circle cx="78" cy="92" r="13" fill="#cfe8ff" />
      <circle cx="122" cy="92" r="13" fill="#cfe8ff" />
      <path d="M91 92 L109 92" fill="none" strokeWidth={4} />
      <circle cx="80" cy="94" r="4.5" fill={O} stroke="none" />
      <circle cx="124" cy="94" r="4.5" fill={O} stroke="none" />
      <ellipse cx="100" cy="112" rx="15" ry="11" fill="#ff8fb1" />
      <path d="M86 128 Q100 138 114 128" fill="none" />
      <rect x="95" y="130" width="10" height="8" rx="2" fill="#fff" strokeWidth={3} />
      <path d="M70 116 L46 112 M70 122 L46 126 M130 116 L154 112 M130 122 L154 126" fill="none" strokeWidth={3} />
      <path d="M42 72 Q44 24 100 22 Q156 24 158 72 Z" fill="#ffc93c" />
      <rect x="34" y="66" width="132" height="12" rx="6" fill="#e0a020" />
      <circle cx="100" cy="44" r="12" fill="#fff6c2" />
      <path d="M100 26 L100 16 M84 30 L78 22 M116 30 L122 22" fill="none" stroke="#fff3a0" strokeWidth={4} />
    </Art>
  );
}

export function SchweinMascot({ head }: MascotProps) {
  const pink = "#ff9fbf";
  return (
    <Art full="0 0 200 245" head="26 8 148 140" isHead={head} label="Sparschwein Sepp">
      {!head && (
        <>
          <Body fill={pink} belly="#ffc7da" feet="#e2789c" />
          <path d="M146 206 Q178 206 170 186 Q162 176 172 168" fill="none" strokeWidth={5} />
          <circle cx="52" cy="182" r="12" fill={pink} />
          <circle cx="156" cy="166" r="18" fill="#f2c14e" />
          <circle cx="156" cy="166" r="11" fill="#ffd866" stroke="#c9961f" strokeWidth={3} />
          <circle cx="146" cy="178" r="11" fill={pink} />
          <path d="M84 150 L100 162 L116 150 L116 166 L100 160 L84 166 Z" fill="#2fb36b" strokeWidth={4} />
        </>
      )}
      <path d="M52 64 L44 20 L86 44 Z" fill={pink} />
      <path d="M148 64 L156 20 L114 44 Z" fill={pink} />
      <path d="M56 54 L52 32 L72 44 Z" fill="#e2789c" stroke="none" />
      <path d="M144 54 L148 32 L128 44 Z" fill="#e2789c" stroke="none" />
      <ellipse cx="100" cy="96" rx="60" ry="52" fill={pink} />
      <rect x="88" y="46" width="24" height="7" rx="3" fill="#a23a5c" strokeWidth={3} />
      <Eyes y={86} dx={24} rx={10} ry={11} />
      <ellipse cx="100" cy="112" rx="23" ry="16" fill="#ff7fa8" />
      <ellipse cx="92" cy="112" rx="4" ry="6" fill="#a23a5c" stroke="none" />
      <ellipse cx="108" cy="112" rx="4" ry="6" fill="#a23a5c" stroke="none" />
      <Cheeks y={116} dx={44} />
      <path d="M86 132 Q100 142 114 132" fill="none" />
    </Art>
  );
}

export function FuchsMascot({ head }: MascotProps) {
  const fox = "#f07a2a";
  return (
    <Art full="0 0 200 245" head="22 4 156 150" isHead={head} label="Fuchs Ferdinand">
      {!head && (
        <>
          <path d="M144 214 C196 206 200 150 174 126 C186 170 168 196 140 196 Z" fill={fox} />
          <path d="M184 140 C192 152 190 166 182 174 C178 160 176 150 184 140 Z" fill="#fff4e6" strokeWidth={4} />
          <Body fill="#d9bd7a" feet="#3a2b45" />
          <path d="M100 150 L100 222" fill="none" strokeWidth={3} />
          <rect x="80" y="168" width="16" height="20" rx="5" fill="#3a2b45" />
          <rect x="104" y="168" width="16" height="20" rx="5" fill="#3a2b45" />
          <path d="M72 150 Q100 166 128 150" fill="none" strokeWidth={3} />
          <circle cx="54" cy="182" r="12" fill={fox} />
          <circle cx="148" cy="182" r="12" fill={fox} />
          <path d="M68 140 Q100 158 132 140 L128 154 Q100 166 72 154 Z" fill="#e23b4b" />
        </>
      )}
      <path d="M50 78 L24 28 L78 54 Z" fill={fox} />
      <path d="M150 78 L176 28 L122 54 Z" fill={fox} />
      <path d="M50 66 L38 44 L62 56 Z" fill="#3a2b45" stroke="none" />
      <path d="M150 66 L162 44 L138 56 Z" fill="#3a2b45" stroke="none" />
      <path d="M100 150 Q60 146 44 112 Q36 84 52 64 Q76 50 100 52 Q124 50 148 64 Q164 84 156 112 Q140 146 100 150 Z" fill={fox} />
      <path d="M100 150 Q68 146 52 116 Q78 122 100 110 Q122 122 148 116 Q132 146 100 150 Z" fill="#fff4e6" />
      <Eyes y={92} dx={23} rx={10} ry={11} look={1} />
      <path d="M66 76 Q78 70 90 78 M110 78 Q122 70 134 76" fill="none" strokeWidth={4} />
      <ellipse cx="100" cy="114" rx="9" ry="7" fill={O} />
      <path d="M88 128 Q100 136 112 128" fill="none" />
      <path d="M60 60 Q62 20 100 18 Q138 20 140 60 Z" fill="#e8d29a" />
      <rect x="62" y="46" width="76" height="9" rx="3" fill="#8a5a3c" />
      <ellipse cx="100" cy="61" rx="56" ry="9" fill="#d9bd7a" />
    </Art>
  );
}

export function FledermausMascot({ head }: MascotProps) {
  const fur = "#6b5a9a";
  return (
    <Art full="0 0 200 245" head="30 0 140 150" isHead={head} label="Fledermaus Frieda">
      {!head && (
        <>
          <path d="M64 150 Q22 128 4 160 Q22 168 22 188 Q38 178 44 198 Q56 184 66 198 Z" fill="#4a3a78" />
          <path d="M136 150 Q178 128 196 160 Q178 168 178 188 Q162 178 156 198 Q144 184 134 198 Z" fill="#4a3a78" />
          <Body fill={fur} belly="#c9b6ff" feet="#4a3a78" />
        </>
      )}
      <path d="M58 72 L40 6 L94 54 Z" fill={fur} />
      <path d="M142 72 L160 6 L106 54 Z" fill={fur} />
      <path d="M60 58 L50 24 L80 50 Z" fill="#ff9fd0" stroke="none" />
      <path d="M140 58 L150 24 L120 50 Z" fill="#ff9fd0" stroke="none" />
      <ellipse cx="100" cy="98" rx="54" ry="48" fill={fur} />
      <ellipse cx="100" cy="110" rx="36" ry="28" fill="#c9b6ff" />
      <Eyes y={92} dx={21} rx={13} ry={14} />
      <path d="M72 74 L82 78 M128 74 L118 78" fill="none" strokeWidth={4} />
      <ellipse cx="100" cy="110" rx="6" ry="4" fill={O} />
      <path d="M86 122 Q100 132 114 122" fill="none" />
      <path d="M91 125 L94 134 L97 127 Z M103 127 L106 134 L109 125 Z" fill="#fff" strokeWidth={2.5} />
      <Cheeks y={118} dx={30} />
      <path d="M134 44 L150 34 L150 54 Z M134 44 L118 34 L118 54 Z" fill="#ff6fb5" strokeWidth={3.5} />
      <circle cx="134" cy="44" r="5" fill="#ff6fb5" strokeWidth={3} />
    </Art>
  );
}

export function GeistMascot({ head }: MascotProps) {
  return (
    <Art full="0 0 200 245" head="30 14 140 136" isHead={head} label="Geist Gerda">
      {!head && (
        <>
          <ellipse cx="34" cy="144" rx="14" ry="9" fill="#f4f2ff" />
          <ellipse cx="166" cy="134" rx="14" ry="9" fill="#f4f2ff" />
          <path d="M176 104 L176 124" strokeWidth={3} />
          <rect x="164" y="124" width="24" height="30" rx="6" fill="#ffd66b" />
          <ellipse cx="176" cy="139" rx="6" ry="8" fill="#fff6c2" stroke="none" />
        </>
      )}
      <path d="M44 100 Q44 30 100 28 Q156 30 156 100 L160 196 Q150 218 138 202 Q128 226 114 206 Q100 230 86 206 Q72 226 62 202 Q50 218 40 196 Z" fill="#f4f2ff" />
      <path d="M58 70 Q66 44 92 36" fill="none" stroke="#fff" strokeWidth={7} />
      <ellipse cx="78" cy="88" rx="12" ry="16" fill={O} />
      <ellipse cx="122" cy="88" rx="12" ry="16" fill={O} />
      <circle cx="82" cy="82" r="4" fill="#fff" stroke="none" />
      <circle cx="126" cy="82" r="4" fill="#fff" stroke="none" />
      <Cheeks y={110} dx={36} />
      <path d="M88 112 Q100 132 112 112 Z" fill="#7a1f3a" strokeWidth={4} />
      <path d="M93 120 Q100 128 107 120 Q100 116 93 120 Z" fill="#ff7f97" stroke="none" />
      <path d="M124 38 L140 28 L140 48 Z M124 38 L108 28 L108 48 Z" fill="#b597ff" strokeWidth={3.5} />
      <circle cx="124" cy="38" r="5" fill="#b597ff" strokeWidth={3} />
    </Art>
  );
}

export function AffeMascot({ head }: MascotProps) {
  const fur = "#8a5a3c";
  return (
    <Art full="0 0 200 245" head="22 0 156 150" isHead={head} label="Affe Zappelino">
      {!head && (
        <>
          <path d="M146 212 Q190 214 186 178 Q182 154 162 162 Q174 172 166 182" fill="none" strokeWidth={14} />
          <path d="M146 212 Q190 214 186 178 Q182 154 162 162 Q174 172 166 182" fill="none" stroke={fur} strokeWidth={6} />
          <Body fill="#d23b4b" feet={fur} />
          <path d="M84 146 L100 176 L116 146" fill="#fff" />
          <circle cx="100" cy="186" r="4" fill="#f2c14e" strokeWidth={2} />
          <circle cx="100" cy="202" r="4" fill="#f2c14e" strokeWidth={2} />
          <circle cx="52" cy="180" r="12" fill="#f2cfa0" />
          <circle cx="150" cy="180" r="12" fill="#f2cfa0" />
        </>
      )}
      <circle cx="46" cy="98" r="20" fill={fur} />
      <circle cx="154" cy="98" r="20" fill={fur} />
      <circle cx="46" cy="98" r="10" fill="#f2cfa0" stroke="none" />
      <circle cx="154" cy="98" r="10" fill="#f2cfa0" stroke="none" />
      <ellipse cx="100" cy="96" rx="52" ry="50" fill={fur} />
      <path d="M100 142 Q60 140 58 110 Q56 82 80 78 Q92 76 100 86 Q108 76 120 78 Q144 82 142 110 Q140 140 100 142 Z" fill="#f2cfa0" />
      <Eyes y={98} dx={17} rx={9} ry={10} />
      <circle cx="96" cy="114" r="2.5" fill={O} stroke="none" />
      <circle cx="104" cy="114" r="2.5" fill={O} stroke="none" />
      <path d="M80 122 Q100 142 120 122 Q100 130 80 122 Z" fill="#7a1f3a" strokeWidth={4} />
      <path d="M70 54 L74 6 L126 6 L130 54 Z" fill="#2a1f33" />
      <rect x="72" y="40" width="56" height="9" fill="#d23b4b" strokeWidth={4} />
      <ellipse cx="100" cy="56" rx="46" ry="8" fill="#2a1f33" />
    </Art>
  );
}

export function RoboterMascot({ head }: MascotProps) {
  const metal = "#a9c8e8";
  return (
    <Art full="0 0 200 245" head="24 0 152 150" isHead={head} label="Robo Rolf">
      {!head && (
        <>
          <rect x="72" y="206" width="20" height="24" rx="4" fill="#6b8fb4" />
          <rect x="108" y="206" width="20" height="24" rx="4" fill="#6b8fb4" />
          <ellipse cx="82" cy="232" rx="18" ry="8" fill="#3a4a66" />
          <ellipse cx="118" cy="232" rx="18" ry="8" fill="#3a4a66" />
          <Limb d="M60 166 Q40 176 42 200" color="#6b8fb4" w={9} />
          <Limb d="M140 166 Q168 160 176 136" color="#6b8fb4" w={9} />
          <rect x="56" y="146" width="88" height="66" rx="14" fill={metal} />
          <rect x="74" y="160" width="52" height="30" rx="6" fill="#2a3a55" />
          <circle cx="88" cy="175" r="5" fill="#ff5a6e" strokeWidth={2} />
          <circle cx="100" cy="175" r="5" fill="#ffd23f" strokeWidth={2} />
          <circle cx="112" cy="175" r="5" fill="#6ff07f" strokeWidth={2} />
          <circle cx="42" cy="204" r="10" fill="#c9d3dc" />
          <circle cx="178" cy="130" r="10" fill="#c9d3dc" />
        </>
      )}
      <path d="M100 46 L100 18" fill="none" />
      <circle cx="100" cy="14" r="8" fill="#ff5a6e" />
      <rect x="30" y="78" width="16" height="32" rx="5" fill="#6b8fb4" />
      <rect x="154" y="78" width="16" height="32" rx="5" fill="#6b8fb4" />
      <rect x="42" y="44" width="116" height="96" rx="24" fill={metal} />
      <rect x="56" y="60" width="88" height="66" rx="14" fill="#1d2b44" />
      <rect x="70" y="74" width="20" height="24" rx="8" fill="#6ff0ff" stroke="none" />
      <rect x="110" y="74" width="20" height="24" rx="8" fill="#6ff0ff" stroke="none" />
      <path d="M78 108 Q100 122 122 108" fill="none" stroke="#6ff0ff" strokeWidth={5} />
      <circle cx="54" cy="52" r="3" fill="#6b8fb4" stroke="none" />
      <circle cx="146" cy="52" r="3" fill="#6b8fb4" stroke="none" />
    </Art>
  );
}

export function HamsterMascot({ head }: MascotProps) {
  const fur = "#e8a860";
  return (
    <Art full="0 0 200 245" head="18 2 164 148" isHead={head} label="Hamster Harald">
      {!head && (
        <>
          <Body fill={fur} belly="#fff1dd" feet="#ff9fbf" />
          <circle cx="52" cy="182" r="11" fill="#ff9fbf" />
          <circle cx="156" cy="174" r="24" fill="#c0392b" />
          <circle cx="156" cy="174" r="15" fill="#e8c66a" strokeWidth={3} />
          <circle cx="156" cy="174" r="5" fill="#8a96a3" strokeWidth={3} />
        </>
      )}
      <circle cx="44" cy="74" r="13" fill={fur} />
      <circle cx="156" cy="74" r="13" fill={fur} />
      <ellipse cx="100" cy="100" rx="62" ry="52" fill={fur} />
      <ellipse cx="64" cy="118" rx="24" ry="19" fill="#fff1dd" />
      <ellipse cx="136" cy="118" rx="24" ry="19" fill="#fff1dd" />
      <circle cx="82" cy="96" r="7" fill={O} stroke="none" />
      <circle cx="118" cy="96" r="7" fill={O} stroke="none" />
      <circle cx="84" cy="93" r="2.2" fill="#fff" stroke="none" />
      <circle cx="120" cy="93" r="2.2" fill="#fff" stroke="none" />
      <ellipse cx="100" cy="110" rx="7" ry="5" fill="#ff7f97" />
      <path d="M90 118 Q100 126 110 118" fill="none" strokeWidth={4} />
      <rect x="95" y="121" width="10" height="9" rx="2" fill="#fff" strokeWidth={3} />
      <Cheeks y={122} dx={36} />
      <path d="M54 54 Q24 46 24 10 Q40 34 62 38 Z" fill="#f4ead8" />
      <path d="M146 54 Q176 46 176 10 Q160 34 138 38 Z" fill="#f4ead8" />
      <path d="M52 72 Q54 24 100 22 Q146 24 148 72 Z" fill="#b8c4d0" />
      <rect x="46" y="64" width="108" height="12" rx="6" fill="#8a96a3" />
      <rect x="95" y="64" width="10" height="26" rx="3" fill="#8a96a3" />
      <circle cx="66" cy="70" r="2.5" fill={O} stroke="none" />
      <circle cx="134" cy="70" r="2.5" fill={O} stroke="none" />
    </Art>
  );
}

export function AxolotlMascot({ head }: MascotProps) {
  const pink = "#ffa3c4";
  return (
    <Art full="0 0 200 245" head="26 18 148 148" isHead={head} label="Astro Axolotl">
      {!head && (
        <>
          <Limb d="M140 212 Q186 214 190 180" color={pink} w={12} />
          <Body fill="#eef2f8" feet="#9aa7b8" />
          <rect x="80" y="168" width="40" height="28" rx="6" fill="#9aa7b8" />
          <circle cx="92" cy="182" r="4" fill="#ff5a6e" strokeWidth={2} />
          <circle cx="108" cy="182" r="4" fill="#6ff0ff" strokeWidth={2} />
          <circle cx="52" cy="182" r="12" fill="#eef2f8" />
          <circle cx="150" cy="182" r="12" fill="#eef2f8" />
          <rect x="62" y="150" width="76" height="12" rx="6" fill="#9aa7b8" />
        </>
      )}
      <Limb d="M58 86 Q34 72 24 52" color="#ff6fa5" w={8} />
      <Limb d="M54 100 Q32 100 18 92" color="#ff6fa5" w={8} />
      <Limb d="M58 114 Q36 124 26 140" color="#ff6fa5" w={8} />
      <Limb d="M142 86 Q166 72 176 52" color="#ff6fa5" w={8} />
      <Limb d="M146 100 Q168 100 182 92" color="#ff6fa5" w={8} />
      <Limb d="M142 114 Q164 124 174 140" color="#ff6fa5" w={8} />
      <ellipse cx="100" cy="102" rx="50" ry="40" fill={pink} />
      <circle cx="80" cy="96" r="6" fill={O} stroke="none" />
      <circle cx="120" cy="96" r="6" fill={O} stroke="none" />
      <circle cx="82" cy="94" r="2" fill="#fff" stroke="none" />
      <circle cx="122" cy="94" r="2" fill="#fff" stroke="none" />
      <path d="M78 112 Q100 128 122 112" fill="none" />
      <Cheeks y={112} dx={32} />
      <circle cx="100" cy="96" r="70" fill="rgba(190, 232, 255, 0.22)" />
      <path d="M50 64 Q66 38 96 30" fill="none" stroke="#fff" strokeWidth={6} opacity={0.85} />
    </Art>
  );
}

export function KojoteMascot({ head }: MascotProps) {
  const fur = "#c9a26b";
  return (
    <Art full="0 0 200 245" head="24 8 152 146" isHead={head} label="Sheriff Kojote">
      {!head && (
        <>
          <Body fill="#e8dcc4" feet="#6b4428" />
          <path d="M58 148 Q76 140 86 146 L84 224 Q66 222 52 218 Z" fill="#8a5a3c" />
          <path d="M142 148 Q124 140 114 146 L116 224 Q134 222 148 218 Z" fill="#8a5a3c" />
          <path d="M128 170 L131 178 L140 178 L133 183 L136 192 L128 186 L120 192 L123 183 L116 178 L125 178 Z" fill="#ffd23f" strokeWidth={3} />
          <path d="M74 142 L100 166 L126 142 Z" fill="#e23b4b" />
          <circle cx="52" cy="182" r="12" fill={fur} />
          <circle cx="150" cy="182" r="12" fill={fur} />
        </>
      )}
      <path d="M58 84 L26 56 L72 66 Z" fill={fur} />
      <path d="M142 84 L174 56 L128 66 Z" fill={fur} />
      <path d="M100 150 Q66 148 54 120 Q44 92 58 72 Q78 58 100 60 Q122 58 142 72 Q156 92 146 120 Q134 148 100 150 Z" fill={fur} />
      <ellipse cx="100" cy="122" rx="27" ry="22" fill="#f2e4c8" />
      <Eyes y={92} dx={21} rx={10} ry={10} look={1} />
      <path d="M68 86 L92 86 M108 86 L132 86" fill="none" strokeWidth={4} />
      <ellipse cx="100" cy="112" rx="9" ry="6" fill={O} />
      <path d="M88 130 Q100 136 114 128" fill="none" />
      <path d="M64 60 Q66 22 100 28 Q134 22 136 60 Z" fill="#8a5a3c" />
      <path d="M90 30 Q100 40 110 30" fill="none" strokeWidth={4} />
      <rect x="66" y="48" width="68" height="8" fill="#3a2b45" strokeWidth={3} />
      <path d="M28 62 Q100 44 172 62 Q164 76 100 68 Q36 76 28 62 Z" fill="#6b4428" />
    </Art>
  );
}

export function PandaMascot({ head }: MascotProps) {
  const black = "#2a2433";
  return (
    <Art full="0 0 200 245" head="26 18 148 140" isHead={head} label="Panda Pao">
      {!head && (
        <>
          <Body fill={black} belly="#f8f8f8" feet={black} />
          <path d="M150 182 L182 92" stroke={O} strokeWidth={14} />
          <path d="M150 182 L182 92" stroke="#6fd36f" strokeWidth={7} />
          <path d="M160 152 L170 156 M168 128 L178 132 M175 108 L184 111" fill="none" strokeWidth={3} />
          <path d="M184 96 Q196 84 196 100 Z" fill="#6fd36f" strokeWidth={3} />
          <circle cx="152" cy="176" r="12" fill={black} />
          <circle cx="52" cy="182" r="12" fill={black} />
        </>
      )}
      <circle cx="54" cy="54" r="20" fill={black} />
      <circle cx="146" cy="54" r="20" fill={black} />
      <ellipse cx="100" cy="98" rx="60" ry="52" fill="#f8f8f8" />
      <path d="M62 96 Q62 74 82 78 Q96 86 90 104 Q76 116 62 96 Z" fill={black} />
      <path d="M138 96 Q138 74 118 78 Q104 86 110 104 Q124 116 138 96 Z" fill={black} />
      <circle cx="80" cy="92" r="6" fill="#fff" stroke="none" />
      <circle cx="120" cy="92" r="6" fill="#fff" stroke="none" />
      <circle cx="81" cy="93" r="3" fill={O} stroke="none" />
      <circle cx="119" cy="93" r="3" fill={O} stroke="none" />
      <ellipse cx="100" cy="114" rx="9" ry="6" fill={O} />
      <path d="M90 124 Q100 132 110 124" fill="none" />
      <Cheeks y={120} dx={38} />
      <path d="M44 74 Q100 54 156 74 L154 86 Q100 66 46 86 Z" fill="#e23b4b" />
      <path d="M152 78 L174 70 L168 84 Z M152 80 L172 92 L158 94 Z" fill="#e23b4b" strokeWidth={3.5} />
    </Art>
  );
}

export function LamaMascot({ head }: MascotProps) {
  const wool = "#f4e6cc";
  return (
    <Art full="0 0 200 245" head="34 0 132 150" isHead={head} label="Disco Lama">
      {!head && (
        <>
          <rect x="66" y="206" width="16" height="28" rx="5" fill="#d9c7a4" />
          <rect x="118" y="206" width="16" height="28" rx="5" fill="#d9c7a4" />
          <ellipse cx="100" cy="194" rx="58" ry="36" fill={wool} />
          <rect x="82" y="134" width="36" height="50" rx="12" fill={wool} />
          <path d="M80 152 Q100 164 120 152 L122 166 Q100 178 78 166 Z" fill="#ff4fd8" />
          <path d="M150 180 Q168 172 172 186" fill="none" strokeWidth={4} />
          <circle cx="58" cy="194" r="4" fill="#ffd23f" stroke="none" />
          <circle cx="140" cy="200" r="4" fill="#6ff0ff" stroke="none" />
          <circle cx="110" cy="214" r="4" fill="#ff4fd8" stroke="none" />
        </>
      )}
      <path d="M70 58 Q54 18 66 6 Q82 22 84 52 Z" fill={wool} />
      <path d="M130 58 Q146 18 134 6 Q118 22 116 52 Z" fill={wool} />
      <ellipse cx="100" cy="94" rx="42" ry="50" fill={wool} />
      <circle cx="84" cy="50" r="12" fill="#fff8ea" />
      <circle cx="100" cy="44" r="14" fill="#fff8ea" />
      <circle cx="116" cy="50" r="12" fill="#fff8ea" />
      <ellipse cx="100" cy="124" rx="28" ry="20" fill="#fff8ea" />
      <rect x="60" y="78" width="34" height="22" rx="9" fill="#ff4fd8" />
      <rect x="106" y="78" width="34" height="22" rx="9" fill="#ff4fd8" />
      <path d="M94 86 L106 86" fill="none" strokeWidth={4} />
      <path d="M66 84 L76 84 M112 84 L122 84" stroke="#fff" strokeWidth={3} opacity={0.85} />
      <ellipse cx="92" cy="118" rx="3" ry="4" fill={O} stroke="none" />
      <ellipse cx="108" cy="118" rx="3" ry="4" fill={O} stroke="none" />
      <path d="M88 132 Q100 140 112 132" fill="none" />
    </Art>
  );
}

export function YetiMascot({ head }: MascotProps) {
  const fur = "#f2f6ff";
  return (
    <Art full="0 0 200 245" head="26 6 148 146" isHead={head} label="Yeti Yuki">
      {!head && (
        <>
          <Body fill={fur} belly="#dbe9ff" feet="#8fc4ff" />
          <path d="M62 170 L56 160 M70 206 L62 198 M138 172 L146 162 M132 206 L140 198" fill="none" strokeWidth={3} />
          <circle cx="50" cy="180" r="13" fill="#8fc4ff" />
          <circle cx="152" cy="180" r="13" fill="#8fc4ff" />
          <circle cx="174" cy="208" r="14" fill="#fff" />
        </>
      )}
      <path d="M66 42 Q58 18 74 12 Q72 30 82 36 Z" fill="#c9b6ff" />
      <path d="M134 42 Q142 18 126 12 Q128 30 118 36 Z" fill="#c9b6ff" />
      <path d="M40 110 L32 92 L44 78 L38 58 L58 52 L64 34 L82 38 L100 26 L118 38 L136 34 L142 52 L162 58 L156 78 L168 92 L160 110 Q150 146 100 148 Q50 146 40 110 Z" fill={fur} />
      <ellipse cx="100" cy="104" rx="38" ry="33" fill="#8fc4ff" />
      <Eyes y={96} dx={15} rx={8} ry={9} />
      <path d="M76 82 L92 86 M124 82 L108 86" fill="none" strokeWidth={4} />
      <ellipse cx="100" cy="109" rx="6" ry="4" fill={O} />
      <path d="M80 118 Q100 138 120 118 Q100 126 80 118 Z" fill="#2a3a6a" strokeWidth={4} />
      <path d="M86 121 L89 129 L92 122 Z M108 122 L111 129 L114 121 Z" fill="#fff" strokeWidth={2.5} />
    </Art>
  );
}

export function PapageiMascot({ head }: MascotProps) {
  const red = "#e8423a";
  return (
    <Art full="0 0 200 245" head="30 4 140 146" isHead={head} label="Papagei Paula">
      {!head && (
        <>
          <path d="M84 218 L76 244 L92 244 Z" fill="#3a9bff" />
          <path d="M100 220 L100 246 L114 240 Z" fill="#ffd23f" />
          <path d="M58 150 Q26 172 36 216 Q56 200 68 176 Z" fill="#2fb36b" />
          <path d="M142 150 Q174 172 164 216 Q144 200 132 176 Z" fill="#3a9bff" />
          <Body fill={red} belly="#ffd23f" feet="#3a2b45" />
        </>
      )}
      <path d="M90 52 Q82 26 96 12 Q98 32 104 42 Q108 22 124 16 Q114 38 112 52 Z" fill="#ffd23f" />
      <ellipse cx="100" cy="96" rx="54" ry="52" fill={red} />
      <ellipse cx="78" cy="90" rx="19" ry="18" fill="#fff" />
      <ellipse cx="122" cy="90" rx="19" ry="18" fill="#fff" />
      <circle cx="80" cy="92" r="7" fill={O} stroke="none" />
      <circle cx="120" cy="92" r="7" fill={O} stroke="none" />
      <circle cx="82" cy="89" r="2.2" fill="#fff" stroke="none" />
      <circle cx="122" cy="89" r="2.2" fill="#fff" stroke="none" />
      <path d="M82 106 Q100 94 118 106 Q122 128 104 140 Q108 124 100 118 Q88 116 82 106 Z" fill="#f2c14e" />
      <path d="M88 120 Q96 132 104 126" fill="none" strokeWidth={4} />
      <circle cx="140" cy="50" r="9" fill="#ff6fb5" />
      <circle cx="152" cy="44" r="8" fill="#ff6fb5" />
      <circle cx="150" cy="58" r="8" fill="#ff6fb5" />
      <circle cx="146" cy="51" r="4" fill="#ffd23f" strokeWidth={2} />
    </Art>
  );
}

const MANE = Array.from({ length: 32 }, (_, i) => {
  const a = (i / 32) * Math.PI * 2;
  const r = i % 2 ? 62 : 78;
  return `${(100 + Math.cos(a) * r).toFixed(1)},${(98 + Math.sin(a) * r).toFixed(1)}`;
}).join(" ");

export function LoeweMascot({ head }: MascotProps) {
  const gold = "#f2b33d";
  return (
    <Art full="0 0 200 245" head="18 12 164 166" isHead={head} label="Löwe Leo">
      {!head && (
        <>
          <path d="M146 214 Q186 214 184 178" fill="none" strokeWidth={12} />
          <path d="M146 214 Q186 214 184 178" fill="none" stroke={gold} strokeWidth={5} />
          <circle cx="184" cy="172" r="10" fill="#c8602a" />
          <Body fill={gold} belly="#ffe0a0" feet="#d9952a" />
          <circle cx="52" cy="184" r="12" fill={gold} />
          <circle cx="150" cy="184" r="12" fill={gold} />
        </>
      )}
      <polygon points={MANE} fill="#c8602a" />
      <circle cx="64" cy="62" r="12" fill={gold} />
      <circle cx="136" cy="62" r="12" fill={gold} />
      <ellipse cx="100" cy="102" rx="48" ry="44" fill={gold} />
      <Eyes y={94} dx={19} rx={9} ry={10} />
      <path d="M72 80 Q82 74 92 80 M108 80 Q118 74 128 80" fill="none" strokeWidth={4} />
      <ellipse cx="100" cy="122" rx="25" ry="17" fill="#ffe0a0" />
      <path d="M91 110 L109 110 L100 119 Z" fill="#6b3a1a" />
      <path d="M100 119 L100 126 M88 130 Q100 136 112 130" fill="none" strokeWidth={4} />
      <path d="M76 40 L80 14 L90 28 L100 8 L110 28 L120 14 L124 40 Z" fill="#ffd23f" />
      <circle cx="100" cy="30" r="4" fill="#e23b4b" strokeWidth={2.5} />
    </Art>
  );
}

export const MORE_MASCOTS = {
  krake: KrakeMascot,
  maulwurf: MaulwurfMascot,
  schwein: SchweinMascot,
  fuchs: FuchsMascot,
  fledermaus: FledermausMascot,
  geist: GeistMascot,
  affe: AffeMascot,
  roboter: RoboterMascot,
  hamster: HamsterMascot,
  axolotl: AxolotlMascot,
  kojote: KojoteMascot,
  panda: PandaMascot,
  lama: LamaMascot,
  yeti: YetiMascot,
  papagei: PapageiMascot,
  loewe: LoeweMascot,
} as const;
