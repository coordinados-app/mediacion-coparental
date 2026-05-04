// Pantalla inicial de COOPAR.
// Ilustración SVG fiel a la imagen de referencia: niño + puente + burbujas.

function Ilustracion() {
  return (
    <svg
      viewBox="0 0 360 285"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: "100%", maxWidth: 310, height: "auto", display: "block", margin: "0 auto" }}
    >
      {/* ── Burbuja izquierda (azul) ── */}
      <ellipse cx="72" cy="218" rx="54" ry="52" fill="#B8CCE4"/>
      <path d="M50 260 Q34 284 62 268" fill="#B8CCE4"/>
      <circle cx="55"  cy="218" r="5.5" fill="#6E8EAE"/>
      <circle cx="72"  cy="218" r="5.5" fill="#6E8EAE"/>
      <circle cx="89"  cy="218" r="5.5" fill="#6E8EAE"/>

      {/* ── Burbuja derecha (verde) ── */}
      <ellipse cx="288" cy="218" rx="54" ry="52" fill="#C2CC9E"/>
      <path d="M310 260 Q326 284 298 268" fill="#C2CC9E"/>
      <circle cx="271" cy="218" r="5.5" fill="#848C5A"/>
      <circle cx="288" cy="218" r="5.5" fill="#848C5A"/>
      <circle cx="305" cy="218" r="5.5" fill="#848C5A"/>

      {/* ── Puente (arco ferroviario, estilo sketch) ── */}
      {/* Riel superior */}
      <path d="M22 256 Q180 190 338 256" stroke="#2D3A4A" strokeWidth="3"   fill="none" strokeLinecap="round"/>
      {/* Riel inferior */}
      <path d="M22 268 Q180 202 338 268" stroke="#2D3A4A" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
      {/* Travesaños */}
      <line x1="55"  y1="252" x2="55"  y2="264" stroke="#2D3A4A" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="86"  y1="240" x2="86"  y2="252" stroke="#2D3A4A" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="118" y1="230" x2="118" y2="242" stroke="#2D3A4A" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="149" y1="223" x2="149" y2="235" stroke="#2D3A4A" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="180" y1="221" x2="180" y2="233" stroke="#2D3A4A" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="211" y1="223" x2="211" y2="235" stroke="#2D3A4A" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="242" y1="230" x2="242" y2="242" stroke="#2D3A4A" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="274" y1="240" x2="274" y2="252" stroke="#2D3A4A" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="305" y1="252" x2="305" y2="264" stroke="#2D3A4A" strokeWidth="2.5" strokeLinecap="round"/>

      {/* ── Cara del niño ── */}
      {/* Cara */}
      <circle cx="180" cy="150" r="44" fill="#F5D0A0"/>
      <circle cx="180" cy="150" r="44" stroke="#2D3A4A" strokeWidth="1.8" fill="none"/>
      {/* Orejas */}
      <ellipse cx="137" cy="152" rx="9"  ry="11" fill="#F5D0A0" stroke="#2D3A4A" strokeWidth="1.5"/>
      <ellipse cx="223" cy="152" rx="9"  ry="11" fill="#F5D0A0" stroke="#2D3A4A" strokeWidth="1.5"/>
      {/* Pelo (forma general) */}
      <path d="M138 142 C140 110 158 104 180 104 C202 104 220 110 222 142 C219 118 200 112 180 113 C160 112 141 118 138 142 Z" fill="#2D3A4A"/>
      {/* Mechones del pelo */}
      <path d="M173 105 C170 95 177 91 180 105" fill="#2D3A4A"/>
      <path d="M186 106 C186 96 193 93 191 108" fill="#2D3A4A"/>
      {/* Ojos */}
      <circle cx="165" cy="148" r="5"   fill="#2D3A4A"/>
      <circle cx="195" cy="148" r="5"   fill="#2D3A4A"/>
      <circle cx="167" cy="146" r="1.8" fill="white"/>
      <circle cx="197" cy="146" r="1.8" fill="white"/>
      {/* Sonrisa */}
      <path d="M163 167 Q180 181 197 167" stroke="#2D3A4A" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
      {/* Cachetes */}
      <ellipse cx="151" cy="163" rx="11" ry="7.5" fill="#F0907A" opacity="0.38"/>
      <ellipse cx="209" cy="163" rx="11" ry="7.5" fill="#F0907A" opacity="0.38"/>

      {/* ── Corazón azul ── */}
      <path d="M180 200 C178 198 164 188 160 181 C155 173 158 162 165 162 C171 162 176 168 180 173 C184 168 189 162 195 162 C202 162 205 173 200 181 C196 188 182 198 180 200 Z" fill="#7AAED6"/>

      {/* ── Rayitas de energía ── */}
      <line x1="180" y1="104" x2="180" y2="88"  stroke="#7AAED6" strokeWidth="3.5" strokeLinecap="round"/>
      <line x1="162" y1="107" x2="154" y2="93"  stroke="#8EBA78" strokeWidth="3.5" strokeLinecap="round"/>
      <line x1="146" y1="127" x2="128" y2="123" stroke="#E8944A" strokeWidth="3.5" strokeLinecap="round"/>
      <line x1="198" y1="107" x2="206" y2="93"  stroke="#7AAED6" strokeWidth="3.5" strokeLinecap="round"/>
      <line x1="214" y1="127" x2="232" y2="123" stroke="#E8944A" strokeWidth="3.5" strokeLinecap="round"/>
    </svg>
  );
}

function BlobsDecoracion() {
  return (
    <svg
      viewBox="0 0 375 110"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: "auto", pointerEvents: "none" }}
    >
      {/* Blob izquierdo (azul) */}
      <path d="M-10 110 C-10 62 18 44 58 50 C88 54 102 76 82 98 C62 116 4 112 -10 110 Z" fill="#BFD0E8" opacity="0.55"/>
      {/* Hoja izquierda — tallo */}
      <line x1="28" y1="90" x2="28" y2="56" stroke="#A0B890" strokeWidth="1.6" strokeLinecap="round"/>
      {/* Hojas izquierda */}
      <path d="M28 80 C20 72 14 62 20 56 C26 62 28 74 28 80 Z" fill="#A0B890" opacity="0.75"/>
      <path d="M28 68 C36 60 42 50 36 44 C30 50 28 62 28 68 Z" fill="#A0B890" opacity="0.65"/>
      <path d="M28 58 C20 52 16 44 22 40 C26 46 28 54 28 58 Z" fill="#A0B890" opacity="0.55"/>

      {/* Blob derecho (verde) */}
      <path d="M385 110 C385 62 357 42 317 48 C287 52 272 76 294 98 C314 118 374 112 385 110 Z" fill="#C5CC9C" opacity="0.5"/>
      {/* Hoja derecha — tallo */}
      <line x1="347" y1="90" x2="347" y2="54" stroke="#A0B890" strokeWidth="1.6" strokeLinecap="round"/>
      {/* Hojas derecha */}
      <path d="M347 80 C355 72 361 62 355 56 C349 62 347 74 347 80 Z" fill="#A0B890" opacity="0.75"/>
      <path d="M347 68 C339 60 333 50 339 44 C345 50 347 62 347 68 Z" fill="#A0B890" opacity="0.65"/>
      <path d="M347 58 C355 52 359 44 353 40 C349 46 347 54 347 58 Z" fill="#A0B890" opacity="0.55"/>
    </svg>
  );
}

export default function LandingScreen({ onEmpezar }) {
  return (
    <div style={{
      minHeight: "100vh",
      background: "#F1F3F6",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "40px 28px 100px",
      position: "relative",
      overflow: "hidden",
    }}>

      <div style={{
        width: "100%",
        maxWidth: 360,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 32,
      }}>

        <Ilustracion />

        {/* Texto principal */}
        <div style={{ textAlign: "center" }}>
          <h1 style={{
            fontSize: 26,
            fontWeight: 700,
            color: "#1B2D4A",
            lineHeight: 1.3,
            margin: "0 0 14px",
            letterSpacing: -0.3,
          }}>
            Cuando la comunicación<br />mejora, ellos están mejor
          </h1>

          {/* Línea decorativa */}
          <div style={{
            width: 40, height: 3,
            background: "#7AAED6",
            borderRadius: 2,
            margin: "0 auto 14px",
          }} />

          <p style={{
            fontSize: 15,
            color: "#7A8594",
            lineHeight: 1.7,
            margin: 0,
          }}>
            Estamos para ayudarte<br />a hacerlo más simple.
          </p>
        </div>

        {/* Botón */}
        <button
          onClick={onEmpezar}
          style={{
            width: "100%",
            padding: "16px",
            borderRadius: 14,
            background: "#5080FF",
            color: "#fff",
            border: "none",
            fontSize: 17,
            fontWeight: 600,
            cursor: "pointer",
            fontFamily: "inherit",
            letterSpacing: 0.2,
          }}
        >
          Empezar →
        </button>

      </div>

      <BlobsDecoracion />
    </div>
  );
}
