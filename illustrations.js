/**
 * illustrations.js
 * =====================================================================
 * ชุดภาพประกอบ SVG สไตล์หนังสือนิทานฤดูหนาวของ Usahana
 * โทนสีอ้างอิงตามคาแรกเตอร์แท้ของ Usahana เพื่อให้กลมกลืนกับโมเดล 3D:
 *   - หน้าครีมอ่อน:      #FFF8C8
 *   - หูซ้ายพับสีฟ้า:    #007ED6
 *   - หูขวาตั้งสีชมพู:    #F04286
 *   - ดอกไม้ส้ม 5 กลีบ:  #FA900C  + หัวใจกลางสีเหลือง #FFE430
 *   - ตาวงรีสีฟ้า / จมูกและรอยยิ้มสีชมพู
 *   - ตัวสีฟ้าอ่อน:      #6CCCF8  | แขนซ้ายเหลือง | แขนขวาม่วงลาเวนเดอร์
 *   - ขาซ้ายส้ม:         #FA900C  | ขาขวาเขียว #58C062
 * =====================================================================
 */

(function () {
  const OUTLINE = "#59443A";

  // Helper: 5-petal orange flower with golden-yellow heart center
  function flowerMarkup(cx, cy, scale = 1, rotateDeg = -10) {
    return `
      <g transform="translate(${cx} ${cy}) rotate(${rotateDeg}) scale(${scale})">
        <g fill="#FA900C" stroke="${OUTLINE}" stroke-width="1.7" stroke-linejoin="round">
          <ellipse cx="0" cy="-10.5" rx="6.2" ry="7.4"/>
          <ellipse cx="10" cy="-3.2" rx="6.2" ry="7.4" transform="rotate(72 10 -3.2)"/>
          <ellipse cx="6.2" cy="8.5" rx="6.2" ry="7.4" transform="rotate(144 6.2 8.5)"/>
          <ellipse cx="-6.2" cy="8.5" rx="6.2" ry="7.4" transform="rotate(216 -6.2 8.5)"/>
          <ellipse cx="-10" cy="-3.2" rx="6.2" ry="7.4" transform="rotate(288 -10 -3.2)"/>
        </g>
        <g fill="#FA900C">
          <ellipse cx="0" cy="-10.2" rx="4.9" ry="6"/>
          <ellipse cx="9.6" cy="-3.1" rx="4.9" ry="6" transform="rotate(72 9.6 -3.1)"/>
          <ellipse cx="5.9" cy="8.1" rx="4.9" ry="6" transform="rotate(144 5.9 8.1)"/>
          <ellipse cx="-5.9" cy="8.1" rx="4.9" ry="6" transform="rotate(216 -5.9 8.1)"/>
          <ellipse cx="-9.6" cy="-3.1" rx="4.9" ry="6" transform="rotate(288 -9.6 -3.1)"/>
          <circle cx="0" cy="0" r="6.2"/>
        </g>
        <circle cx="-1.5" cy="-11.5" r="1.5" fill="#FFBD59" opacity="0.75"/>
        <path d="M0 5.1 C-3.2 2.9 -6.2 0.2 -6.2 -2.6 C-6.2 -4.7 -4.6 -6.1 -2.8 -6.1 C-1.4 -6.1 -0.4 -5.3 0 -4.2 C0.4 -5.3 1.4 -6.1 2.8 -6.1 C4.6 -6.1 6.2 -4.7 6.2 -2.6 C6.2 0.2 3.2 2.9 0 5.1 Z"
              fill="#FFE430" stroke="${OUTLINE}" stroke-width="1.3" stroke-linejoin="round"/>
        <ellipse cx="-2.4" cy="-3.4" rx="1.2" ry="0.8" fill="#FFFBE0" opacity="0.85" transform="rotate(-20 -2.4 -3.4)"/>
      </g>
    `;
  }

  // Helper: 4-point warm twinkle star
  function star4(cx, cy, r, fill = "#FFE9A8", opacity = 0.9) {
    const ir = r * 0.26;
    return `<path d="M${cx} ${cy - r} L${cx + ir} ${cy - ir} L${cx + r} ${cy} L${cx + ir} ${cy + ir} L${cx} ${cy + r} L${cx - ir} ${cy + ir} L${cx - r} ${cy} L${cx - ir} ${cy - ir} Z" fill="${fill}" opacity="${opacity}"/>`;
  }

  // Helper: soft falling snowflake dot or crystal
  function snowDot(cx, cy, r, opacity = 0.8) {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFDF5" opacity="${opacity}"/>`;
  }

  // Helper: reusable cute Usahana Santa Hat tilting charmingly left (clear of pink ear & flower!)
  function usahanaSantaHat(cx, cy, scale = 1, rotDeg = -10) {
    return `
      <g transform="translate(${cx} ${cy}) rotate(${rotDeg}) scale(${scale})">
        <!-- Hat cone sloping gracefully left -->
        <path d="M28 5 C24 -24 2 -44 -26 -34 C-38 -30 -45 -18 -42 -6 C-34 -16 -22 -19 -12 -12 C-18 -5 -22 1 -24 6 Z"
              fill="#E44355" stroke="${OUTLINE}" stroke-width="2.1" stroke-linejoin="round"/>
        <!-- Soft highlight & shadow -->
        <path d="M18 0 C15 -19 -2 -34 -22 -29 C-8 -23 3 -12 7 3 Z" fill="#F26978" opacity="0.48"/>
        <!-- Fluffy pom-pom on left side -->
        <circle cx="-41" cy="-5" r="8.2" fill="#FFF9F0" stroke="${OUTLINE}" stroke-width="1.9"/>
        <circle cx="-43" cy="-7.5" r="2.8" fill="#FFFFFF" opacity="0.88"/>
        <!-- Fluffy trim cuff -->
        <path d="M-31 4 C-31 -3 -23 -7 -15 -5 C-10 -9 -1 -9 5 -5 C13 -9 22 -7 27 -2 C32 2 32 10 24 12 C18 14 10 12 4 13 C-4 15 -14 14 -22 12 C-29 12 -31 8 -31 4 Z"
              fill="#FFF9F0" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M-20 1.5 Q-9 -2 3 1 Q13 -2 22 2" fill="none" stroke="#F0E4D6" stroke-width="1.6" stroke-linecap="round"/>
      </g>
    `;
  }

  // Helper: cute Usahana face features (eyes, cheeks, nose, w-mouth)
  function usahanaFace(cx, cy, options = {}) {
    const { blush = true, happy = false, shy = false } = options;
    const eyeY = cy - 1;
    const leftEye = happy
      ? `<path d="M${cx - 21} ${eyeY + 3} Q${cx - 15} ${eyeY - 8} ${cx - 9} ${eyeY + 3}" fill="none" stroke="#007ED6" stroke-width="3.6" stroke-linecap="round"/>`
      : shy
        ? `<ellipse cx="${cx - 14.5}" cy="${eyeY + 1}" rx="4.6" ry="7.2" fill="#007ED6"/>
           <circle cx="${cx - 16}" cy="${eyeY - 2}" r="1.9" fill="#FFFFFF"/>
           <circle cx="${cx - 13.5}" cy="${eyeY + 3}" r="1.0" fill="#A6DCFF"/>`
        : `<ellipse cx="${cx - 15}" cy="${eyeY}" rx="4.7" ry="7.8" fill="#007ED6"/>
           <circle cx="${cx - 16.4}" cy="${eyeY - 2.8}" r="1.9" fill="#FFFFFF"/>
           <circle cx="${cx - 13.8}" cy="${eyeY + 2.6}" r="1.0" fill="#A6DCFF"/>`;
    const rightEye = happy
      ? `<path d="M${cx + 9} ${eyeY + 3} Q${cx + 15} ${eyeY - 8} ${cx + 21} ${eyeY + 3}" fill="none" stroke="#007ED6" stroke-width="3.6" stroke-linecap="round"/>`
      : shy
        ? `<ellipse cx="${cx + 14.5}" cy="${eyeY + 1}" rx="4.6" ry="7.2" fill="#007ED6"/>
           <circle cx="${cx + 13}" cy="${eyeY - 2}" r="1.9" fill="#FFFFFF"/>
           <circle cx="${cx + 15.5}" cy="${eyeY + 3}" r="1.0" fill="#A6DCFF"/>`
        : `<ellipse cx="${cx + 15}" cy="${eyeY}" rx="4.7" ry="7.8" fill="#007ED6"/>
           <circle cx="${cx + 13.6}" cy="${eyeY - 2.8}" r="1.9" fill="#FFFFFF"/>
           <circle cx="${cx + 16.2}" cy="${eyeY + 2.6}" r="1.0" fill="#A6DCFF"/>`;

    return `
      ${
        blush
          ? `<ellipse cx="${cx - 25}" cy="${cy + 9}" rx="7.2" ry="4.4" fill="#F99CC0" opacity="${shy ? 0.62 : 0.42}"/>
             <ellipse cx="${cx + 25}" cy="${cy + 9}" rx="7.2" ry="4.4" fill="#F99CC0" opacity="${shy ? 0.62 : 0.42}"/>`
          : ""
      }
      ${leftEye}
      ${rightEye}
      <ellipse cx="${cx}" cy="${cy + 6.5}" rx="4.2" ry="3.1" fill="#F04286"/>
      <ellipse cx="${cx - 1.2}" cy="${cy + 5.4}" rx="1.3" ry="0.8" fill="#FFA8CA" opacity="0.85"/>
      <path d="M${cx - 6.8} ${cy + 12.2} Q${cx - 3.4} ${cy + 16.2} ${cx} ${cy + 11.4} Q${cx + 3.4} ${cy + 16.2} ${cx + 6.8} ${cy + 12.2}"
            fill="none" stroke="#E83A7E" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
    `;
  }

  // Helper: cute knit scarf around Usahana's neck
  function cozyScarf(cx, cy, scale = 1) {
    return `
      <g transform="translate(${cx} ${cy}) scale(${scale})">
        <!-- Hanging tail -->
        <path d="M10 4 C14 14 17 24 14 33 L26 30 C27 21 24 11 20 2 Z"
              fill="#E44355" stroke="${OUTLINE}" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="M13 18 L24 15.5 M14 25 L25 22.5" stroke="#FFF6E5" stroke-width="2.6" stroke-linecap="round"/>
        <!-- Fringe -->
        <path d="M15 33 L14 37 M19 32 L19 36.5 M23.5 31 L24 35" stroke="#FFF6E5" stroke-width="2" stroke-linecap="round"/>
        <!-- Neck wrap -->
        <path d="M-24 -2 C-12 6 12 6 24 -2 C27 4 24 11 16 12 C4 14 -6 14 -16 12 C-24 11 -27 4 -24 -2 Z"
              fill="#E44355" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M-17 4.5 C-6 8.5 6 8.5 17 4.5" fill="none" stroke="#FFF6E5" stroke-width="2.6" stroke-dasharray="5 5" stroke-linecap="round"/>
      </g>
    `;
  }

  window.USAHANA_ART = {
    /* ================================================================
     * 1. wax-seal (80x80) — ตราประทับครั่งสีแดงอมชมพูอุ่น ปั๊มดอกไม้ส้ม Usahana
     * ================================================================ */
    "wax-seal": `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ตราประทับดอกไม้ Usahana">
      <defs>
        <radialGradient id="ws-outer" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#F27993"/>
          <stop offset="55%" stop-color="#CE3F63"/>
          <stop offset="100%" stop-color="#8E2242"/>
        </radialGradient>
        <radialGradient id="ws-inner" cx="42%" cy="36%" r="62%">
          <stop offset="0%" stop-color="#DC5272"/>
          <stop offset="100%" stop-color="#A62B4C"/>
        </radialGradient>
        <filter id="ws-drop" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2.5" flood-color="#3C1020" flood-opacity="0.45"/>
        </filter>
      </defs>
      <!-- Organic scalloped wax edge -->
      <path d="M40 5 C48 4 54 9 61 12 C68 16 74 23 74 32 C74 39 77 45 73 53 C70 61 63 68 54 71 C46 74 39 76 31 73 C22 70 14 66 10 58 C6 50 5 42 7 34 C9 25 13 17 21 12 C27 8 33 6 40 5 Z"
            fill="url(#ws-outer)" filter="url(#ws-drop)"/>
      <!-- Inner pressed rim -->
      <circle cx="40" cy="40" r="27" fill="url(#ws-inner)" stroke="#F6A2B5" stroke-width="1.2" opacity="0.92"/>
      <circle cx="40" cy="40" r="24" fill="none" stroke="#7A1834" stroke-width="1.4" opacity="0.55"/>
      <!-- Warm glossy highlight arc -->
      <path d="M18 30 C21 18 32 11 45 12" fill="none" stroke="#FFD6E0" stroke-width="2.2" stroke-linecap="round" opacity="0.5"/>
      <!-- Embossed Usahana 5-petal orange flower + yellow heart -->
      ${flowerMarkup(40, 40.5, 1.05, -6)}
      <!-- Delicate tiny golden sparkle -->
      ${star4(58, 22, 4.2, "#FFE9A8", 0.9)}
      ${star4(22, 57, 3.0, "#FFE9A8", 0.72)}
    </svg>`,

    /* ================================================================
     * 2. mini-usahana (80x80) — ตราน้อง Usahana ตัวจิ๋วสำหรับแถบความคืบหน้า
     * ================================================================ */
    "mini-usahana": `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Usahana badge">
      <defs>
        <radialGradient id="mu-cream" cx="44%" cy="34%" r="68%">
          <stop offset="0%" stop-color="#FFFCE0"/>
          <stop offset="100%" stop-color="#F7EA9F"/>
        </radialGradient>
      </defs>
      <!-- Floppy cerulean-blue left ear -->
      <path d="M24 30 C16 26 7 32 7 43 C7 53 15 58 21 53 C25 49 23 39 27 34 Z"
            fill="#007ED6" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M13 38 C11 43 13 48 16 49" fill="none" stroke="#6AC4FF" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
      <!-- Perked hot-pink right ear -->
      <path d="M51 28 C53 14 60 6 66 9 C72 12 70 26 61 36 Z"
            fill="#F04286" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M62 14 C64 17 63 23 59 27" fill="none" stroke="#FF9CC0" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
      <!-- Wide oval creamy head -->
      <ellipse cx="40" cy="46" rx="23" ry="18.5" fill="url(#mu-cream)" stroke="${OUTLINE}" stroke-width="2.2"/>
      <!-- 5-petal orange flower at pink ear base -->
      ${flowerMarkup(55, 29, 0.72, 16)}
      <!-- Eyes, blush, nose & w smile -->
      <ellipse cx="31.5" cy="45" rx="2.8" ry="4.6" fill="#007ED6"/>
      <circle cx="30.8" cy="43.5" r="1.1" fill="#FFFFFF"/>
      <ellipse cx="48.5" cy="45" rx="2.8" ry="4.6" fill="#007ED6"/>
      <circle cx="47.8" cy="43.5" r="1.1" fill="#FFFFFF"/>
      <ellipse cx="25.5" cy="50.5" rx="4.2" ry="2.6" fill="#F99CC0" opacity="0.5"/>
      <ellipse cx="54.5" cy="50.5" rx="4.2" ry="2.6" fill="#F99CC0" opacity="0.5"/>
      <ellipse cx="40" cy="49.5" rx="2.5" ry="1.9" fill="#F04286"/>
      <path d="M36 53 Q38 55.6 40 52.6 Q42 55.6 44 53" fill="none" stroke="#E83A7E" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`,

    /* ================================================================
     * 3. usahana-lantern (320x260) — Usahana หมวกซานต้าถือโคมไฟอุ่นกลางหิมะ
     * ================================================================ */
    "usahana-lantern": `<svg viewBox="0 0 320 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Usahana ถือโคมไฟสีทองท่ามกลางหิมะ">
      <defs>
        <linearGradient id="ul-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#111A36"/>
          <stop offset="55%" stop-color="#222244"/>
          <stop offset="100%" stop-color="#33284A"/>
        </linearGradient>
        <radialGradient id="ul-aura" cx="50%" cy="54%" r="45%">
          <stop offset="0%" stop-color="#FFD88A" stop-opacity="0.55"/>
          <stop offset="48%" stop-color="#F7A88C" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#FFD88A" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="ul-lantern-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFF7CE" stop-opacity="0.95"/>
          <stop offset="35%" stop-color="#FFD36E" stop-opacity="0.52"/>
          <stop offset="100%" stop-color="#FFB347" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="ul-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FAF4EC"/>
          <stop offset="100%" stop-color="#DBD5E8"/>
        </linearGradient>
        <radialGradient id="ul-cream" cx="46%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#FFFCE2"/>
          <stop offset="100%" stop-color="#F8EBA0"/>
        </radialGradient>
      </defs>
      <!-- Cozy starry winter backdrop -->
      <rect width="320" height="260" rx="20" fill="url(#ul-sky)"/>
      <!-- Distant snowy hills -->
      <path d="M0 198 Q75 168 165 186 Q245 198 320 172 L320 260 L0 260 Z" fill="#283154" opacity="0.65"/>
      <!-- Soft distant pine silhouettes -->
      <g fill="#1E2A4A" opacity="0.72">
        <path d="M40 190 L52 152 L64 190 Z M44 172 L52 142 L60 172 Z"/>
        <path d="M258 186 L273 142 L288 186 Z M262 164 L273 130 L284 164 Z"/>
        <path d="M284 192 L295 162 L306 192 Z"/>
      </g>
      <!-- Foreground soft snow mound -->
      <path d="M0 210 Q85 188 165 196 Q248 202 320 189 L320 260 L0 260 Z" fill="url(#ul-snow)"/>
      <!-- Warm lantern cast light on snow -->
      <ellipse cx="195" cy="212" rx="68" ry="22" fill="#FFD88A" opacity="0.32"/>
      <!-- Golden aura behind Usahana -->
      <circle cx="164" cy="136" r="108" fill="url(#ul-aura)"/>

      <!-- Twinkling stars -->
      ${star4(54, 42, 6.5, "#FFE9A8", 0.92)}
      ${star4(268, 48, 5.5, "#FFE9A8", 0.85)}
      ${star4(222, 34, 3.6, "#FFF6D1", 0.8)}
      ${star4(94, 70, 3.8, "#F9BDD5", 0.78)}
      ${star4(288, 98, 4.0, "#BCE6FF", 0.75)}
      <!-- Soft falling snowflakes -->
      ${snowDot(32, 82, 2.4, 0.75)}
      ${snowDot(78, 118, 2.0, 0.65)}
      ${snowDot(112, 36, 1.8, 0.7)}
      ${snowDot(246, 86, 2.3, 0.78)}
      ${snowDot(296, 134, 1.9, 0.6)}
      ${snowDot(48, 162, 1.8, 0.65)}
      ${snowDot(228, 160, 2.1, 0.65)}
      ${snowDot(18, 136, 1.7, 0.55)}

      <!-- Ground shadow under Usahana -->
      <ellipse cx="144" cy="214" rx="46" ry="11" fill="#A69CB8" opacity="0.45"/>

      <!-- Usahana body & limbs -->
      <g>
        <!-- Left leg (orange) -->
        <ellipse cx="129" cy="204" rx="11.5" ry="14" transform="rotate(-8 129 204)" fill="#FA900C" stroke="${OUTLINE}" stroke-width="2.1"/>
        <!-- Right leg (green) -->
        <ellipse cx="159" cy="204" rx="11.5" ry="14" transform="rotate(8 159 204)" fill="#58C062" stroke="${OUTLINE}" stroke-width="2.1"/>
        <!-- Cute fluffy tail peeking -->
        <circle cx="114" cy="190" r="8" fill="#FFFAC8" stroke="${OUTLINE}" stroke-width="1.8"/>
        <!-- Left arm (yellow) waving warmly -->
        <path d="M116 158 C100 162 93 175 100 183 C106 189 117 183 123 172 Z"
              fill="#FFE430" stroke="${OUTLINE}" stroke-width="2.1" stroke-linejoin="round"/>
        <!-- Sky-blue torso -->
        <ellipse cx="144" cy="176" rx="28" ry="26" fill="#6CCCF8" stroke="${OUTLINE}" stroke-width="2.2"/>
        <ellipse cx="144" cy="178" rx="16" ry="14" fill="#9EE0FC" opacity="0.55"/>
        <!-- Right arm (lavender) reaching to hold lantern handle -->
        <path d="M167 159 C182 157 195 151 200 144 C205 137 196 131 189 136 C181 142 174 146 165 149 Z"
              fill="#A292D0" stroke="${OUTLINE}" stroke-width="2.1" stroke-linejoin="round"/>
        <!-- Cozy knit scarf -->
        ${cozyScarf(144, 150, 0.96)}

        <!-- Floppy cerulean-blue left ear -->
        <path d="M107 104 C91 96 72 108 71 131 C70 151 85 162 97 152 C106 144 103 124 111 113 Z"
              fill="#007ED6" stroke="${OUTLINE}" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M84 119 C79 130 82 141 88 144" fill="none" stroke="#6AC4FF" stroke-width="3" stroke-linecap="round" opacity="0.72"/>

        <!-- Perked hot-pink right ear -->
        <path d="M165 92 C169 64 185 45 198 51 C211 57 206 86 187 106 Z"
              fill="#F04286" stroke="${OUTLINE}" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M189 63 C194 70 191 82 183 90" fill="none" stroke="#FF9EC2" stroke-width="3" stroke-linecap="round" opacity="0.72"/>

        <!-- Creamy pale-yellow wide oval head -->
        <ellipse cx="144" cy="116" rx="43" ry="34" fill="url(#ul-cream)" stroke="${OUTLINE}" stroke-width="2.3"/>
        <!-- Cozy tilted Santa hat -->
        ${usahanaSantaHat(142, 82, 0.96, -8)}
        <!-- Signature 5-petal orange flower + yellow heart -->
        ${flowerMarkup(176, 88, 0.98, 16)}
        <!-- Warm sweet face -->
        ${usahanaFace(144, 118, { blush: true })}
      </g>

      <!-- Glowing golden winter lantern held in right hand -->
      <g>
        <circle cx="209" cy="167" r="46" fill="url(#ul-lantern-glow)"/>
        <!-- Curved handle -->
        <path d="M198 142 C202 128 216 128 220 142" fill="none" stroke="#C79248" stroke-width="2.6" stroke-linecap="round"/>
        <!-- Lantern cap -->
        <path d="M193 145 L225 145 L220 139 L198 139 Z" fill="#8C5930" stroke="${OUTLINE}" stroke-width="1.8" stroke-linejoin="round"/>
        <!-- Lantern glass body -->
        <rect x="195" y="145" width="28" height="36" rx="9" fill="#FFF2B2" stroke="${OUTLINE}" stroke-width="2"/>
        <!-- Inner candle glow & tiny heart flame -->
        <ellipse cx="209" cy="163" rx="10" ry="13" fill="#FFD369" opacity="0.75"/>
        <path d="M209 170 C205 166 205 160 209 154 C213 160 213 166 209 170 Z" fill="#FFFDF0"/>
        <circle cx="209" cy="165" r="2.2" fill="#FF9E44"/>
        <!-- Crossbars -->
        <path d="M203 145 L203 181 M215 145 L215 181" stroke="#A66D3D" stroke-width="1.1" opacity="0.6"/>
        <!-- Lantern base -->
        <path d="M192 181 L226 181 L222 187 L196 187 Z" fill="#8C5930" stroke="${OUTLINE}" stroke-width="1.8" stroke-linejoin="round"/>
        <!-- Warm floating sparkles around lantern -->
        ${star4(236, 146, 5.2, "#FFE9A8", 0.95)}
        ${star4(182, 168, 3.6, "#FFF6D1", 0.85)}
        ${star4(228, 190, 3.2, "#FFD88A", 0.8)}
      </g>
    </svg>`,

    /* ================================================================
     * 4. starry-walk (320x260) — เดินใต้แสงดาว เสี้ยวพระจันทร์ และออโรร่า
     * ================================================================ */
    "starry-walk": `<svg viewBox="0 0 320 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Usahana เดินชมดาวและออโรร่า">
      <defs>
        <linearGradient id="sw-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0D142B"/>
          <stop offset="48%" stop-color="#1E1F47"/>
          <stop offset="100%" stop-color="#31244E"/>
        </linearGradient>
        <linearGradient id="sw-aurora1" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stop-color="#6CCCF8" stop-opacity="0"/>
          <stop offset="30%" stop-color="#6CCCF8" stop-opacity="0.34"/>
          <stop offset="60%" stop-color="#F9A8C9" stop-opacity="0.36"/>
          <stop offset="100%" stop-color="#FFE4A3" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="sw-aurora2" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#F08AB6" stop-opacity="0"/>
          <stop offset="50%" stop-color="#9BE2FA" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#F9A8C9" stop-opacity="0"/>
        </linearGradient>
        <radialGradient id="sw-moon-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFF2B8" stop-opacity="0.65"/>
          <stop offset="100%" stop-color="#FFF2B8" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="sw-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FBF6F0"/>
          <stop offset="100%" stop-color="#D2CEE6"/>
        </linearGradient>
        <radialGradient id="sw-cream" cx="46%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#FFFCE2"/>
          <stop offset="100%" stop-color="#F8EBA0"/>
        </radialGradient>
      </defs>
      <rect width="320" height="260" rx="20" fill="url(#sw-sky)"/>
      <!-- Dreamy winter aurora ribbons -->
      <path d="M-10 86 Q60 32 140 72 Q220 110 330 44 L330 112 Q225 162 136 116 Q58 76 -10 132 Z" fill="url(#sw-aurora1)"/>
      <path d="M-10 120 Q85 68 180 96 Q255 118 330 74 L330 122 Q250 156 175 130 Q80 100 -10 150 Z" fill="url(#sw-aurora2)"/>

      <!-- Glowing crescent moon -->
      <circle cx="242" cy="58" r="46" fill="url(#sw-moon-glow)"/>
      <path d="M248 34 A22 22 0 1 0 264 70 A17 17 0 1 1 248 34 Z" fill="#FFF3C2" stroke="#FFE196" stroke-width="1"/>

      <!-- Starry sky sparkles -->
      ${star4(58, 44, 6.2, "#FFE9A8", 0.95)}
      ${star4(114, 30, 4.0, "#FFF5CF", 0.85)}
      ${star4(168, 52, 5.2, "#F9BDD5", 0.88)}
      ${star4(202, 26, 3.2, "#BCE6FF", 0.82)}
      ${star4(34, 88, 3.4, "#FFF5CF", 0.78)}
      ${star4(288, 92, 4.2, "#FFE9A8", 0.84)}
      ${snowDot(88, 68, 1.8, 0.72)}
      ${snowDot(144, 84, 1.6, 0.65)}
      ${snowDot(216, 102, 2.0, 0.68)}
      ${snowDot(276, 134, 1.8, 0.7)}
      ${snowDot(44, 146, 2.1, 0.65)}

      <!-- Distant snowy mountain ridge & glowing tiny path -->
      <path d="M0 184 Q70 152 146 178 Q232 142 320 176 L320 260 L0 260 Z" fill="#2A3158" opacity="0.72"/>
      <!-- Soft sparkling pine trees -->
      <g fill="#233252">
        <path d="M28 196 L42 152 L56 196 Z M32 174 L42 142 L52 174 Z"/>
        <path d="M258 194 L274 146 L290 194 Z M262 170 L274 132 L286 170 Z"/>
      </g>
      <!-- Snow ground -->
      <path d="M0 206 Q92 184 185 198 Q258 206 320 190 L320 260 L0 260 Z" fill="url(#sw-snow)"/>
      <!-- Soft golden footprint trail -->
      <g fill="#D5C8E0" opacity="0.75">
        <ellipse cx="92" cy="222" rx="7" ry="3.2" transform="rotate(-12 92 222)"/>
        <ellipse cx="108" cy="232" rx="7" ry="3.2" transform="rotate(-8 108 232)"/>
        <ellipse cx="74" cy="234" rx="6.5" ry="2.8" transform="rotate(-15 74 234)"/>
      </g>

      <!-- Tiny soft pink/gold floating hearts -->
      <path d="M204 128 C200 124 195 127 195 131 C195 135 204 140 204 140 C204 140 213 135 213 131 C213 127 208 124 204 128 Z" fill="#F9A8C9" opacity="0.88"/>
      <path d="M110 100 C107.5 97.5 104.5 99.5 104.5 102 C104.5 104.5 110 107.5 110 107.5 C110 107.5 115.5 104.5 115.5 102 C115.5 99.5 112.5 97.5 110 100 Z" fill="#FFE28F" opacity="0.85"/>

      <!-- Usahana gazing happily at the starry night -->
      <ellipse cx="160" cy="216" rx="44" ry="10.5" fill="#A69CB8" opacity="0.42"/>
      <g transform="translate(0 4)">
        <!-- Legs -->
        <ellipse cx="145" cy="204" rx="11" ry="13.5" transform="rotate(-10 145 204)" fill="#FA900C" stroke="${OUTLINE}" stroke-width="2.1"/>
        <ellipse cx="175" cy="204" rx="11" ry="13.5" transform="rotate(10 175 204)" fill="#58C062" stroke="${OUTLINE}" stroke-width="2.1"/>
        <!-- Arms lifted happily outward -->
        <path d="M132 162 C116 164 105 170 109 179 C112 186 125 182 135 171 Z"
              fill="#FFE430" stroke="${OUTLINE}" stroke-width="2.1" stroke-linejoin="round"/>
        <path d="M188 161 C204 156 214 146 208 138 C203 132 192 139 185 151 Z"
              fill="#A292D0" stroke="${OUTLINE}" stroke-width="2.1" stroke-linejoin="round"/>
        <!-- Sky-blue torso -->
        <ellipse cx="160" cy="177" rx="27" ry="25" fill="#6CCCF8" stroke="${OUTLINE}" stroke-width="2.2"/>
        <ellipse cx="160" cy="179" rx="15" ry="13" fill="#9EE0FC" opacity="0.52"/>
        <!-- Scarf -->
        ${cozyScarf(160, 152, 0.94)}

        <!-- Ears -->
        <path d="M123 108 C106 102 88 114 87 136 C86 155 101 165 113 155 C121 148 119 128 127 117 Z"
              fill="#007ED6" stroke="${OUTLINE}" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M99 124 C95 135 98 144 103 147" fill="none" stroke="#6AC4FF" stroke-width="2.8" stroke-linecap="round" opacity="0.72"/>
        <path d="M181 95 C185 68 201 49 214 55 C227 61 222 90 203 109 Z"
              fill="#F04286" stroke="${OUTLINE}" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M205 66 C210 73 207 85 199 93" fill="none" stroke="#FF9EC2" stroke-width="2.8" stroke-linecap="round" opacity="0.72"/>

        <!-- Creamy head tilted slightly upward -->
        <ellipse cx="160" cy="120" rx="42" ry="33" fill="url(#sw-cream)" stroke="${OUTLINE}" stroke-width="2.3"/>
        <!-- 5-petal orange flower -->
        ${flowerMarkup(191, 96, 1.0, 15)}
        <!-- Happy smiling eyes looking up -->
        ${usahanaFace(160, 120, { blush: true, happy: true })}
      </g>
    </svg>`,

    /* ================================================================
     * 5. cozy-cocoa (320x260) — โกโก้อุ่น ๆ กับมาร์ชเมลโลว์รูปหัวใจ
     * ================================================================ */
    "cozy-cocoa": `<svg viewBox="0 0 320 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Usahana จิบโกโก้อุ่น ๆ กับมาร์ชเมลโลว์หัวใจ">
      <defs>
        <linearGradient id="cc-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2D1E34"/>
          <stop offset="55%" stop-color="#4A2E3F"/>
          <stop offset="100%" stop-color="#6B4249"/>
        </linearGradient>
        <radialGradient id="cc-warm" cx="50%" cy="56%" r="52%">
          <stop offset="0%" stop-color="#FFD89B" stop-opacity="0.52"/>
          <stop offset="100%" stop-color="#FFD89B" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="cc-table" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#8B5E4A"/>
          <stop offset="100%" stop-color="#5E3C31"/>
        </linearGradient>
        <radialGradient id="cc-cream" cx="46%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#FFFCE2"/>
          <stop offset="100%" stop-color="#F8EBA0"/>
        </radialGradient>
      </defs>
      <rect width="320" height="260" rx="20" fill="url(#cc-bg)"/>
      <!-- Cozy frosted window peeking at snowy night -->
      <g>
        <rect x="24" y="24" width="84" height="96" rx="12" fill="#17213E" stroke="#F4DEC8" stroke-width="5"/>
        <path d="M66 24 L66 120 M24 72 L108 72" stroke="#F4DEC8" stroke-width="4"/>
        ${snowDot(44, 48, 2.2, 0.85)}
        ${snowDot(88, 56, 1.8, 0.8)}
        ${snowDot(52, 92, 2.0, 0.75)}
        ${snowDot(86, 102, 2.3, 0.75)}
        ${star4(42, 38, 3.2, "#FFE9A8", 0.9)}
      </g>
      <!-- String fairy lights across top -->
      <path d="M0 16 Q80 44 160 22 Q240 48 320 18" fill="none" stroke="#E5CBA8" stroke-width="1.4" opacity="0.65"/>
      <g>
        <circle cx="54" cy="30" r="4.2" fill="#FFE8A3"/>
        <circle cx="112" cy="30" r="4.2" fill="#FFB3CE"/>
        <circle cx="164" cy="24" r="4.2" fill="#FFE8A3"/>
        <circle cx="222" cy="36" r="4.2" fill="#9CE0FF"/>
        <circle cx="278" cy="28" r="4.2" fill="#FFE8A3"/>
      </g>
      <!-- Candlelight warmth halo -->
      <circle cx="166" cy="148" r="108" fill="url(#cc-warm)"/>

      <!-- Cozy wooden tabletop -->
      <rect x="0" y="198" width="320" height="62" fill="url(#cc-table)"/>
      <path d="M0 198 L320 198" stroke="#B68466" stroke-width="3"/>
      <!-- Soft lace doily -->
      <ellipse cx="160" cy="212" rx="88" ry="16" fill="#FFF7EB" opacity="0.88"/>

      <!-- Usahana cozy behind the warm cocoa mug -->
      <g transform="translate(0 -2)">
        <!-- Floppy blue left ear -->
        <path d="M121 98 C104 92 86 104 85 126 C84 146 99 156 111 146 C120 138 117 119 125 108 Z"
              fill="#007ED6" stroke="${OUTLINE}" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M97 114 C93 125 96 135 101 138" fill="none" stroke="#6AC4FF" stroke-width="2.8" stroke-linecap="round" opacity="0.72"/>
        <!-- Perked pink right ear -->
        <path d="M179 86 C183 59 199 41 212 47 C225 53 220 82 201 101 Z"
              fill="#F04286" stroke="${OUTLINE}" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M203 58 C208 65 205 77 197 85" fill="none" stroke="#FF9EC2" stroke-width="2.8" stroke-linecap="round" opacity="0.72"/>

        <!-- Sky-blue shoulders -->
        <ellipse cx="160" cy="176" rx="34" ry="26" fill="#6CCCF8" stroke="${OUTLINE}" stroke-width="2.2"/>
        <!-- Scarf -->
        ${cozyScarf(160, 146, 0.96)}
        <!-- Creamy wide oval head -->
        <ellipse cx="160" cy="112" rx="43" ry="34" fill="url(#cc-cream)" stroke="${OUTLINE}" stroke-width="2.3"/>
        <!-- Signature 5-petal orange flower -->
        ${flowerMarkup(191, 88, 0.98, 16)}
        <!-- Cozy happy face -->
        ${usahanaFace(160, 113, { blush: true, happy: true })}

        <!-- Oversized cozy cream mug of hot cocoa -->
        <g transform="translate(0 4)">
          <!-- Mug handle -->
          <path d="M193 166 C210 164 212 190 193 189" fill="none" stroke="#FFF4E4" stroke-width="8" stroke-linecap="round"/>
          <path d="M193 166 C210 164 212 190 193 189" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
          <!-- Mug body -->
          <path d="M127 158 L193 158 C194 188 184 205 160 205 C136 205 126 188 127 158 Z"
                fill="#FFF4E4" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
          <!-- Festive knit band pattern on mug -->
          <path d="M128 176 Q160 183 192 176 L190 188 Q160 195 130 188 Z" fill="#F49CB8"/>
          <path d="M135 182 L141 180 L147 183 L153 180 L159 183 L165 180 L171 183 L177 180 L183 182"
                fill="none" stroke="#FFF9F0" stroke-width="1.8" stroke-linecap="round"/>
          <!-- Hot cocoa rim & liquid -->
          <ellipse cx="160" cy="158" rx="33" ry="8" fill="#6E3B2B" stroke="${OUTLINE}" stroke-width="2"/>
          <!-- Heart marshmallows floating on top -->
          <path d="M150 157 C147.5 154 143 155.5 144 159 C145 161.5 150 163 150 163 C150 163 155 161.5 156 159 C157 155.5 152.5 154 150 157 Z" fill="#FFFDF8"/>
          <path d="M169 156 C166.8 153.2 162.8 154.5 163.8 157.8 C164.6 160 169 161.5 169 161.5 C169 161.5 173.4 160 174.2 157.8 C175.2 154.5 171.2 153.2 169 156 Z" fill="#FFE6EF"/>
          <!-- Cute yellow left paw & lavender right paw hugging the mug -->
          <ellipse cx="129" cy="176" rx="11" ry="9" transform="rotate(-14 129 176)" fill="#FFE430" stroke="${OUTLINE}" stroke-width="2"/>
          <ellipse cx="191" cy="176" rx="11" ry="9" transform="rotate(14 191 176)" fill="#A292D0" stroke="${OUTLINE}" stroke-width="2"/>
        </g>

        <!-- Cozy curly steam wisps rising gracefully from mug sides -->
        <g fill="none" stroke="#FFF6E8" stroke-width="2.4" stroke-linecap="round" opacity="0.82">
          <path d="M140 152 C133 144 139 137 134 129"/>
          <path d="M181 151 C188 143 182 136 187 128"/>
        </g>
      </g>

      <!-- Tiny warm cinnamon cookie & glowing candle beside mug -->
      <g transform="translate(244 186)">
        <rect x="0" y="6" width="24" height="24" rx="5" fill="#FFF4D8" stroke="${OUTLINE}" stroke-width="1.8"/>
        <path d="M12 4 C8 -2 8 -8 12 -14 C16 -8 16 -2 12 4 Z" fill="#FFD369"/>
        <circle cx="12" cy="-2" r="2.2" fill="#FFFDF2"/>
        <circle cx="12" cy="-4" r="18" fill="#FFD88A" opacity="0.24"/>
      </g>
      <g transform="translate(76 208)">
        <ellipse cx="0" cy="0" rx="16" ry="8" fill="#D99B58" stroke="${OUTLINE}" stroke-width="1.8"/>
        <circle cx="-6" cy="-1" r="1.4" fill="#6E3B2B"/>
        <circle cx="4" cy="1" r="1.5" fill="#6E3B2B"/>
        <circle cx="1" cy="-3" r="1.2" fill="#6E3B2B"/>
      </g>
      ${star4(268, 86, 5.2, "#FFE9A8", 0.9)}
      ${star4(240, 128, 3.6, "#F9BDD5", 0.8)}
    </svg>`,

    /* ================================================================
     * 6. shy-usahana (320x260) — แอบมองระหว่างหูฟ้า-ชมพูสุดน่ารัก (สำหรับโหมด Peek!)
     * ================================================================ */
    "shy-usahana": `<svg viewBox="0 0 320 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Usahana แอบเขินน่ารัก">
      <defs>
        <radialGradient id="su-bg" cx="50%" cy="46%" r="65%">
          <stop offset="0%" stop-color="#4A2E52"/>
          <stop offset="60%" stop-color="#2D2042"/>
          <stop offset="100%" stop-color="#19162F"/>
        </radialGradient>
        <radialGradient id="su-glow" cx="50%" cy="54%" r="45%">
          <stop offset="0%" stop-color="#FFB6D5" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#FFB6D5" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="su-cream" cx="46%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#FFFCE2"/>
          <stop offset="100%" stop-color="#F8EBA0"/>
        </radialGradient>
      </defs>
      <rect width="320" height="260" rx="20" fill="url(#su-bg)"/>
      <!-- Soft pastel bokeh circles -->
      <circle cx="62" cy="64" r="22" fill="#F9A8C9" opacity="0.16"/>
      <circle cx="264" cy="72" r="28" fill="#6CCCF8" opacity="0.16"/>
      <circle cx="242" cy="186" r="18" fill="#FFE488" opacity="0.14"/>
      <circle cx="72" cy="178" r="20" fill="#FFE488" opacity="0.12"/>
      <circle cx="160" cy="138" r="102" fill="url(#su-glow)"/>

      <!-- Playful floating sparkles & shy blush hearts -->
      ${star4(74, 88, 6.5, "#FFE9A8", 0.92)}
      ${star4(248, 84, 5.5, "#FFE9A8", 0.88)}
      ${star4(110, 48, 3.8, "#F9BDD5", 0.85)}
      ${star4(218, 52, 4.0, "#BCE6FF", 0.85)}
      <path d="M74 114 C69 108 60 112 61 119 C62 125 74 133 74 133 C74 133 86 125 87 119 C88 112 79 108 74 114 Z" fill="#FF92BC" opacity="0.9"/>
      <path d="M236 124 C232 119 225 122 226 128 C227 133 236 139 236 139 C236 139 245 133 246 128 C247 122 240 119 236 124 Z" fill="#FFD873" opacity="0.9"/>

      <!-- Usahana peeking playfully up over a soft scalloped cloud/blanket -->
      <g transform="translate(0 12)">
        <!-- Floppy cerulean-blue left ear -->
        <path d="M119 114 C99 108 79 124 81 150 C83 171 101 180 112 167 C120 158 117 136 125 124 Z"
              fill="#007ED6" stroke="${OUTLINE}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M95 132 C92 144 95 154 101 157" fill="none" stroke="#6AC4FF" stroke-width="3" stroke-linecap="round" opacity="0.72"/>
        <!-- Perked hot-pink right ear -->
        <path d="M185 96 C191 66 209 45 223 52 C237 59 231 92 210 112 Z"
              fill="#F04286" stroke="${OUTLINE}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M213 64 C218 72 214 86 206 94" fill="none" stroke="#FF9EC2" stroke-width="3" stroke-linecap="round" opacity="0.72"/>

        <!-- Head -->
        <ellipse cx="160" cy="136" rx="48" ry="38" fill="url(#su-cream)" stroke="${OUTLINE}" stroke-width="2.4"/>
        <!-- Flower -->
        ${flowerMarkup(196, 102, 1.08, 14)}
        <!-- Extra rosy shy face -->
        ${usahanaFace(160, 136, { blush: true, shy: true })}
      </g>

      <!-- Soft cozy cream blanket edge Usahana is peeking over -->
      <path d="M-4 198 Q46 176 98 188 Q160 170 222 188 Q274 176 324 198 L324 264 L-4 264 Z"
            fill="#FFF7EE" stroke="#E5D1CE" stroke-width="2"/>
      <!-- Soft pastel stripes on blanket -->
      <path d="M-4 218 Q80 202 160 212 Q240 202 324 218" fill="none" stroke="#F8BDD3" stroke-width="6" opacity="0.55"/>
      <path d="M-4 238 Q80 222 160 232 Q240 222 324 238" fill="none" stroke="#A6DCFA" stroke-width="6" opacity="0.5"/>

      <!-- Cute peeking paws resting on top of the blanket (yellow left, lavender right) -->
      <ellipse cx="122" cy="186" rx="14" ry="11" transform="rotate(-12 122 186)" fill="#FFE430" stroke="${OUTLINE}" stroke-width="2.2"/>
      <ellipse cx="198" cy="186" rx="14" ry="11" transform="rotate(12 198 186)" fill="#A292D0" stroke="${OUTLINE}" stroke-width="2.2"/>
    </svg>`,

    /* ================================================================
     * 7. snowglobe (320x260) — ลูกแก้วหิมะคริสต์มาสเรืองแสง พร้อมต้นสนจิ๋วและ Usahana
     * ================================================================ */
    "snowglobe": `<svg viewBox="0 0 320 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ลูกแก้วหิมะ Usahana วันคริสต์มาส">
      <defs>
        <radialGradient id="sg-bg" cx="50%" cy="46%" r="65%">
          <stop offset="0%" stop-color="#27244A"/>
          <stop offset="100%" stop-color="#111329"/>
        </radialGradient>
        <radialGradient id="sg-halo" cx="50%" cy="45%" r="48%">
          <stop offset="0%" stop-color="#FFE09C" stop-opacity="0.46"/>
          <stop offset="55%" stop-color="#F7A8C9" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#FFE09C" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="sg-glass-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#19254A"/>
          <stop offset="55%" stop-color="#2A3260"/>
          <stop offset="100%" stop-color="#4B4374"/>
        </linearGradient>
        <linearGradient id="sg-base" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#6B3D32"/>
          <stop offset="45%" stop-color="#9A5948"/>
          <stop offset="100%" stop-color="#5E332B"/>
        </linearGradient>
        <radialGradient id="sg-cream" cx="46%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#FFFCE2"/>
          <stop offset="100%" stop-color="#F8EBA0"/>
        </radialGradient>
        <clipPath id="sg-globe-clip">
          <circle cx="160" cy="116" r="88"/>
        </clipPath>
      </defs>
      <rect width="320" height="260" rx="20" fill="url(#sg-bg)"/>
      <!-- Ambient glowing stars outside the snowglobe -->
      <circle cx="160" cy="116" r="118" fill="url(#sg-halo)"/>
      ${star4(44, 52, 5.2, "#FFE9A8", 0.85)}
      ${star4(278, 66, 6.0, "#FFE9A8", 0.9)}
      ${star4(58, 178, 4.0, "#F9BDD5", 0.78)}
      ${star4(268, 170, 4.2, "#BCE6FF", 0.78)}

      <!-- Soft table reflection under base -->
      <ellipse cx="160" cy="236" rx="86" ry="12" fill="#0A0A1A" opacity="0.52"/>

      <!-- Inside the glass globe -->
      <g clip-path="url(#sg-globe-clip)">
        <rect x="68" y="24" width="184" height="184" fill="url(#sg-glass-sky)"/>
        <!-- Soft glowing aurora band -->
        <ellipse cx="160" cy="76" rx="88" ry="26" fill="#F9A8C9" opacity="0.18"/>
        <!-- Mini decorated Christmas tree inside globe -->
        <g transform="translate(206 124) scale(0.92)">
          <rect x="-5" y="34" width="10" height="14" fill="#7C4D3A"/>
          <path d="M0 -30 L-22 2 L22 2 Z" fill="#2F7E62"/>
          <path d="M0 -14 L-28 20 L28 20 Z" fill="#296D56"/>
          <path d="M0 4 L-32 38 L32 38 Z" fill="#225B4A"/>
          <!-- Golden star atop mini tree -->
          ${star4(0, -34, 8.5, "#FFE37A", 0.98)}
          <!-- Mini pastel ornaments -->
          <circle cx="-10" cy="8" r="3.4" fill="#F04286"/>
          <circle cx="12" cy="12" r="3.4" fill="#FFE430"/>
          <circle cx="-15" cy="28" r="3.6" fill="#6CCCF8"/>
          <circle cx="6" cy="26" r="3.6" fill="#FA900C"/>
          <circle cx="18" cy="30" r="3" fill="#F9A8C9"/>
        </g>

        <!-- Snowy floor inside snowglobe -->
        <path d="M68 176 Q125 160 176 168 Q218 164 252 178 L252 214 L68 214 Z" fill="#FAF4EE"/>

        <!-- Tiny floating golden hearts & snowflakes inside globe -->
        ${snowDot(100, 62, 2.4, 0.92)}
        ${snowDot(134, 48, 2.0, 0.85)}
        ${snowDot(168, 56, 2.6, 0.9)}
        ${snowDot(224, 72, 2.2, 0.85)}
        ${snowDot(90, 118, 2.1, 0.82)}
        ${snowDot(234, 128, 2.2, 0.8)}
        ${snowDot(112, 152, 1.8, 0.78)}
        ${star4(114, 74, 4.2, "#FFE9A8", 0.92)}
        ${star4(154, 70, 3.6, "#F9BDD5", 0.88)}

        <!-- Cute Usahana in Santa hat standing beside mini tree -->
        <g transform="translate(138 112) scale(0.76)">
          <!-- Legs -->
          <ellipse cx="-14" cy="64" rx="11" ry="13.5" transform="rotate(-8 -14 64)" fill="#FA900C" stroke="${OUTLINE}" stroke-width="2.2"/>
          <ellipse cx="14" cy="64" rx="11" ry="13.5" transform="rotate(8 14 64)" fill="#58C062" stroke="${OUTLINE}" stroke-width="2.2"/>
          <!-- Arms -->
          <path d="M-26 22 C-42 18 -49 30 -40 39 C-34 45 -24 38 -19 28 Z" fill="#FFE430" stroke="${OUTLINE}" stroke-width="2.2"/>
          <path d="M26 22 C42 18 49 30 40 39 C34 45 24 38 19 28 Z" fill="#A292D0" stroke="${OUTLINE}" stroke-width="2.2"/>
          <!-- Body -->
          <ellipse cx="0" cy="38" rx="26" ry="24" fill="#6CCCF8" stroke="${OUTLINE}" stroke-width="2.3"/>
          <!-- Scarf -->
          ${cozyScarf(0, 14, 0.94)}
          <!-- Ears -->
          <path d="M-34 -26 C-50 -32 -67 -20 -68 2 C-69 20 -55 30 -43 20 C-35 13 -37 -6 -30 -16 Z"
                fill="#007ED6" stroke="${OUTLINE}" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M20 -38 C24 -64 39 -82 52 -76 C64 -70 59 -42 41 -24 Z"
                fill="#F04286" stroke="${OUTLINE}" stroke-width="2.5" stroke-linejoin="round"/>
          <!-- Head -->
          <ellipse cx="0" cy="-14" rx="42" ry="33" fill="url(#sg-cream)" stroke="${OUTLINE}" stroke-width="2.5"/>
          <!-- Santa hat -->
          ${usahanaSantaHat(-2, -47, 0.95, -7)}
          <!-- Flower -->
          ${flowerMarkup(33, -38, 1.0, 16)}
          <!-- Face -->
          ${usahanaFace(0, -12, { blush: true, happy: true })}
        </g>

        <!-- Glass inner rim sheen -->
        <circle cx="160" cy="116" r="87" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.22"/>
      </g>

      <!-- Outer crisp glass outline & glossy specular arcs -->
      <circle cx="160" cy="116" r="88" fill="none" stroke="#E4EEFF" stroke-width="2.6" opacity="0.72"/>
      <path d="M98 76 C106 54 128 40 152 38" fill="none" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round" opacity="0.34"/>
      <path d="M92 94 C93 88 94 84 96 81" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.28"/>

      <!-- Wooden snowglobe pedestal base with golden plaque -->
      <path d="M96 196 L224 196 L236 226 C236 232 212 236 160 236 C108 236 84 232 84 226 Z"
            fill="url(#sg-base)" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
      <ellipse cx="160" cy="196" rx="64" ry="8" fill="#B6765E" stroke="${OUTLINE}" stroke-width="2"/>
      <!-- Golden commemorative plaque -->
      <rect x="122" y="206" width="76" height="19" rx="5" fill="#F8D888" stroke="#9C6F32" stroke-width="1.5"/>
      <text x="160" y="219.5" text-anchor="middle" font-family="'Noto Sans Thai', sans-serif" font-size="10.2" font-weight="700" fill="#5D3A24">24 • 25 Dec ♡</text>
    </svg>`,
  };
})();
