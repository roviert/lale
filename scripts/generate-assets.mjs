import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const publicDir = path.join(projectRoot, "public");

const TULIP_PATHS = `
  <path d="M16 27.5C9.4 24.6 5.4 18.3 5.6 8.2c4.2 1.3 8 4.4 10 9.2l.4 10.1Z" fill="#f4efe6"/>
  <path d="M16 27.5c6.6-2.9 10.6-9.2 10.4-19.3-4.2 1.3-8 4.4-10 9.2l-.4 10.1Z" fill="#f4efe6" opacity="0.72"/>
  <path d="M16 27.5c-3.7-5.2-3.8-13 0-20 3.8 7 3.7 14.8 0 20Z" fill="#ff775e"/>
  <path d="M16 27.5v4.2" stroke="#f4efe6" stroke-width="2.2" stroke-linecap="round"/>
`;

const roundedFaviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="2" y="2" width="60" height="60" rx="16" fill="#14271e"/>
  <g transform="translate(10.4 6.5) scale(1.35)">${TULIP_PATHS}</g>
</svg>`;

const squareIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="#14271e"/>
  <g transform="translate(12.8 8.5) scale(1.2)">${TULIP_PATHS}</g>
</svg>`;

const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="glowA" cx="0.86" cy="0.28" r="0.6">
      <stop offset="0" stop-color="#de563e" stop-opacity="0.20"/>
      <stop offset="1" stop-color="#de563e" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowB" cx="0.08" cy="0.92" r="0.55">
      <stop offset="0" stop-color="#1d8079" stop-opacity="0.18"/>
      <stop offset="1" stop-color="#1d8079" stop-opacity="0"/>
    </radialGradient>
    <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.4" fill="#14221b" opacity="0.14"/>
    </pattern>
    <linearGradient id="tealCard" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#23857c"/>
      <stop offset="1" stop-color="#17625e"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="#f4efe6"/>
  <rect width="1200" height="630" fill="url(#glowA)"/>
  <rect width="1200" height="630" fill="url(#glowB)"/>
  <rect x="700" y="0" width="500" height="630" fill="url(#dots)" opacity="0.55"/>

  <!-- Logo -->
  <g transform="translate(72 58) scale(0.95)">
    <g transform="translate(0 2)">${TULIP_PATHS.replaceAll("#f4efe6", "#14221b").replaceAll("#ff775e", "#de563e")}</g>
    <text x="46" y="29" font-family="Arial, 'Segoe UI', sans-serif" font-size="38" font-weight="700" letter-spacing="-2" fill="#14221b">lale</text>
    <circle cx="128" cy="27" r="4.5" fill="#de563e"/>
  </g>

  <!-- Eyebrow pill -->
  <g transform="translate(72 122)">
    <rect width="434" height="46" rx="23" fill="#fffdf8" stroke="#14221b" stroke-opacity="0.13"/>
    <circle cx="25" cy="23" r="5" fill="#de563e"/>
    <text x="42" y="30" font-family="Arial, 'Segoe UI', sans-serif" font-size="19" font-weight="700" fill="#33443a">84 карточки · 7 тем · без регистрации</text>
  </g>

  <!-- Headline -->
  <g font-family="Arial, 'Segoe UI', sans-serif" font-weight="700" fill="#14221b" letter-spacing="-3">
    <text x="68" y="276" font-size="76">Турецкий,</text>
    <text x="68" y="358" font-size="76">который остаётся</text>
    <text x="68" y="440" font-size="76" fill="#de563e">в голове.</text>
  </g>
  <path d="M72 458 C 190 450, 340 450, 472 456" fill="none" stroke="#de563e" stroke-opacity="0.42" stroke-width="7" stroke-linecap="round"/>

  <!-- Subcopy -->
  <g font-family="Arial, 'Segoe UI', sans-serif" font-size="23" fill="#5d6d63">
    <text x="72" y="518">Короткие подходы, интервальное повторение</text>
    <text x="72" y="550">и прогресс, который остаётся с вами.</text>
  </g>

  <!-- Back card -->
  <g transform="rotate(6 1012 308)">
    <rect x="866" y="94" width="292" height="428" rx="34" fill="url(#tealCard)"/>
    <text x="896" y="138" font-family="Arial, 'Segoe UI', sans-serif" font-size="12" font-weight="700" letter-spacing="2.2" fill="#ffffff" opacity="0.72">BUGÜNÜN KELİMESİ</text>
    <g transform="translate(1038 388) scale(3.1)" opacity="0.20">${TULIP_PATHS}</g>
    <text x="896" y="474" font-family="Arial, 'Segoe UI', sans-serif" font-size="20" font-weight="700" fill="#ffffff" opacity="0.88">Маленькими шагами —</text>
    <text x="896" y="500" font-family="Arial, 'Segoe UI', sans-serif" font-size="20" font-weight="700" fill="#ffffff" opacity="0.88">далеко.</text>
  </g>

  <!-- Front flashcard -->
  <g transform="rotate(-3 942 338)">
    <rect x="784" y="132" width="316" height="412" rx="32" fill="#fffdf8" stroke="#14221b" stroke-opacity="0.12"/>
    <text x="812" y="174" font-family="Arial, 'Segoe UI', sans-serif" font-size="11" font-weight="700" letter-spacing="1.8" fill="#5d6d63">КАРТОЧКА 01 / 84</text>
    <rect x="986" y="154" width="90" height="28" rx="14" fill="#f9dfd7"/>
    <text x="1031" y="173" text-anchor="middle" font-family="Arial, 'Segoe UI', sans-serif" font-size="12" font-weight="700" fill="#be3f28">Новое слово</text>

    <text x="812" y="264" font-family="Arial, 'Segoe UI', sans-serif" font-size="52" font-weight="700" letter-spacing="-2.2" fill="#14221b">merhaba</text>
    <text x="812" y="300" font-family="Arial, 'Segoe UI', sans-serif" font-size="21" font-weight="700" fill="#de563e">привет, здравствуйте</text>

    <line x1="812" y1="330" x2="1072" y2="330" stroke="#14221b" stroke-opacity="0.16" stroke-dasharray="5 5"/>
    <text x="812" y="360" font-family="Arial, 'Segoe UI', sans-serif" font-size="11" font-weight="700" letter-spacing="1.8" fill="#de563e">ПРИМЕР</text>
    <text x="812" y="392" font-family="Arial, 'Segoe UI', sans-serif" font-size="20" font-weight="700" fill="#14221b">Merhaba, nasılsın?</text>
    <text x="812" y="420" font-family="Arial, 'Segoe UI', sans-serif" font-size="18" fill="#5d6d63">Привет, как дела?</text>

    <line x1="812" y1="472" x2="1072" y2="472" stroke="#14221b" stroke-opacity="0.12"/>
    <circle cx="819" cy="500" r="5" fill="#de563e"/>
    <text x="832" y="506" font-family="Arial, 'Segoe UI', sans-serif" font-size="15" font-weight="700" fill="#33443a">Колода 01 · Приветствия</text>
  </g>

  <!-- Floating badge -->
  <g transform="rotate(3 1030 92)">
    <rect x="886" y="62" width="214" height="58" rx="20" fill="#fffdf8" stroke="#14221b" stroke-opacity="0.12"/>
    <circle cx="916" cy="91" r="17" fill="#f9dfd7"/>
    <circle cx="916" cy="91" r="8" fill="none" stroke="#de563e" stroke-width="2.4"/>
    <path d="M916 86.5V91l3.2 2" fill="none" stroke="#de563e" stroke-width="2.2" stroke-linecap="round"/>
    <text x="944" y="98" font-family="Arial, 'Segoe UI', sans-serif" font-size="20" font-weight="700" fill="#14221b">5 минут в день</text>
  </g>
</svg>`;

await mkdir(publicDir, { recursive: true });
await writeFile(path.join(publicDir, "icon.svg"), roundedFaviconSvg, "utf8");

const iconBuffer = Buffer.from(squareIconSvg);

await Promise.all([
  sharp(iconBuffer).resize(192, 192).png().toFile(path.join(publicDir, "icon-192.png")),
  sharp(iconBuffer).resize(512, 512).png().toFile(path.join(publicDir, "icon-512.png")),
  sharp(iconBuffer).resize(180, 180).png().toFile(path.join(publicDir, "apple-icon.png")),
  sharp(Buffer.from(ogSvg)).png().toFile(path.join(publicDir, "og.png")),
]);

console.log("Assets generated in ./public");
