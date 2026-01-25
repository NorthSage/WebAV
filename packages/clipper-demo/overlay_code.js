// --- CONFIGURATION ---
// I recommend installing "Oswald" or "Bebas Neue" from Google Fonts for this look.
// If not installed, it falls back to Impact/Arial.
const fontName = 'Oswald';

// --- 1. DATA SOURCE ---
const data = {
  segments: [
    {
      text: 'Later on you comin’ out your pants then',
      start: 0.319,
      end: 2.519,
      words: [
        { text: 'Later', start: 0.319, end: 0.62 },
        { text: 'on', start: 0.659, end: 0.779 },
        { text: 'you', start: 0.8, end: 0.939 },
        { text: 'comin’', start: 0.959, end: 1.24 },
        { text: 'out', start: 1.279, end: 1.459 },
        { text: 'your', start: 1.5, end: 1.659 },
        { text: 'pants', start: 1.779, end: 2.179 },
        { text: 'then', start: 2.24, end: 2.519 },
      ],
    },
    {
      text: 'We gonna have a good time just you and I',
      start: 2.519,
      end: 4.939,
      words: [
        { text: 'We', start: 2.519, end: 2.639 },
        { text: 'gonna', start: 2.659, end: 2.899 },
        { text: 'have', start: 2.98, end: 3.099 },
        { text: 'a', start: 3.179, end: 3.199 },
        { text: 'good', start: 3.259, end: 3.48 },
        { text: 'time', start: 3.539, end: 3.96 },
        { text: 'just', start: 4, end: 4.199 },
        { text: 'you', start: 4.239, end: 4.359 },
        { text: 'and', start: 4.399, end: 4.519 },
        { text: 'I', start: 4.619, end: 4.939 },
      ],
    },
    {
      text: 'Doing everything there is she’s a Gemini',
      start: 5,
      end: 7.059,
      words: [
        { text: 'Doing', start: 5, end: 5.279 },
        { text: 'everything', start: 5.319, end: 5.699 },
        { text: 'there', start: 5.719, end: 5.859 },
        { text: 'is', start: 5.9, end: 6.079 },
        { text: 'she’s', start: 6.119, end: 6.299 },
        { text: 'a', start: 6.359, end: 6.479 },
        { text: 'Gemini', start: 6.539, end: 7.059 },
      ],
    },
    {
      text: 'She got two sides and I’m one of a kind',
      start: 7.139,
      end: 9.5,
      words: [
        { text: 'She', start: 7.139, end: 7.279 },
        { text: 'got', start: 7.319, end: 7.539 },
        { text: 'two', start: 7.579, end: 7.719 },
        { text: 'sides', start: 7.839, end: 8.399 },
        { text: 'and', start: 8.44, end: 8.539 },
        { text: 'I’m', start: 8.599, end: 8.739 },
        { text: 'one', start: 8.78, end: 8.899 },
        { text: 'of', start: 8.92, end: 9.019 },
        { text: 'a', start: 9.039, end: 9.119 },
        { text: 'kind', start: 9.199, end: 9.5 },
      ],
    },
    {
      text: 'Now lemme tell you what’s on my mind',
      start: 9.739,
      end: 11.22,
      words: [
        { text: 'Now', start: 9.739, end: 9.84 },
        { text: 'lemme', start: 9.899, end: 10.139 },
        { text: 'tell', start: 10.179, end: 10.34 },
        { text: 'you', start: 10.359, end: 10.5 },
        { text: 'what’s', start: 10.539, end: 10.76 },
        { text: 'on', start: 10.8, end: 10.86 },
        { text: 'my', start: 10.9, end: 11 },
        { text: 'mind', start: 11.059, end: 11.22 },
      ],
    },
  ],
};

// --- 2. HELPERS ---
// Cinematic "Ease Out Expo" for sharp, professional movement
function easeOutExpo(x) {
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

// Editorial Sizing Logic
function getWordScale(word) {
  // Make nouns/verbs HUGE, fillers tiny
  if (word.length <= 3 && !['TWO', 'ONE'].includes(word)) return 0.7; // Filler
  if (['PANTS', 'GEMINI', 'KIND', 'MIND', 'TIME', 'SIDES'].includes(word))
    return 1.8; // Hero Words
  return 1.1; // Standard
}

// --- 3. RENDER LOGIC ---
ctx.clearRect(0, 0, width, height);
ctx.textBaseline = 'middle';
ctx.textAlign = 'center'; // Centered relative to the calculated anchor

// Identify Active Segment (Buffer 0.8s)
const activeSegmentIndex = data.segments.findIndex(
  (seg) => time >= seg.start && time <= seg.end + 0.8,
);

if (activeSegmentIndex !== -1) {
  const segment = data.segments[activeSegmentIndex];
  const rawWords = segment.words;

  // --- STEP A: POSITIONING ---
  // Centered in the video frame
  const startY = height * 0.5; // Center Y
  const anchorX = width * 0.5; // Center X

  // --- STEP B: LAYOUT MEASUREMENT ---
  const baseFontSize = width * 0.2; // Much Larger Font Size (20% of width)
  const lineHeight = baseFontSize * 1.1; // Line height for multi-line
  const maxLineWidth = width * 0.8; // Max width for text block

  let currentLineWidth = 0;
  let currentLineIndex = 0;
  const lines = [[]]; // Array of lines, each line is an array of words

  // Logic to break words into lines
  rawWords.forEach((w, i) => {
    const text = w.text.toUpperCase();
    // Scale Logic
    const sizeMod = getWordScale(text);
    // Fallback font stack if Oswald isn't installed
    const currentFont = `900 ${baseFontSize * sizeMod}px "${fontName}", "Impact", "Arial Black", sans-serif`;

    ctx.font = currentFont;
    const metrics = ctx.measureText(text);
    const wordWidth = metrics.width;

    // Check if word fits on current line
    if (
      currentLineWidth + wordWidth > maxLineWidth &&
      lines[currentLineIndex].length > 0
    ) {
      // Move to next line
      currentLineIndex++;
      lines[currentLineIndex] = [];
      currentLineWidth = 0;
    }

    // Editorial Stagger (Vertical offset) - simplified for centered block
    const yOffset = 0;

    const wObj = {
      ...w,
      width: wordWidth,
      display: text,
      font: currentFont,
      yOffset: yOffset,
      sizeMod: sizeMod,
    };

    lines[currentLineIndex].push(wObj);
    // Add spacing (approximate space width)
    currentLineWidth += wordWidth + baseFontSize * 0.3;
  });

  // Calculate total block height to center vertically
  const totalBlockHeight = lines.length * lineHeight;
  const blockStartY = startY - totalBlockHeight / 2 + lineHeight / 2; // Adjust to start drawing from first line baseline approx

  // --- STEP C: DRAW LOOP ---
  lines.forEach((line, lineIndex) => {
    // Calculate total width of the line to center it horizontally
    let lineWidth = 0;
    line.forEach((w) => (lineWidth += w.width + baseFontSize * 0.15)); // consistent spacing
    lineWidth -= baseFontSize * 0.15; // remove last space

    let currentX = anchorX - lineWidth / 2;
    const lineY = blockStartY + lineIndex * lineHeight;

    line.forEach((wordObj, i) => {
      const animDur = 0.4; // Slower, smoother entry
      let p = (time - wordObj.start) / animDur;
      if (p > 1) p = 1;
      if (p < 0) p = 0;

      if (p > 0) {
        ctx.save();

        // --- TRANSFORM: PERSPECTIVE SKEW ---
        const wordCenterX = currentX + wordObj.width / 2;
        const wordCenterY = lineY + wordObj.yOffset;

        // 1. Position
        ctx.translate(wordCenterX, wordCenterY);

        // 2. Skew & Rotate (The "Depth" Effect)
        // Shear X by -0.2 to lean it back slightly, Rotate -3deg to match perspective
        ctx.transform(1, 0, -0.2, 1, 0, 0);
        ctx.rotate((-3 * Math.PI) / 180);

        // 3. Animation: Slide Up + Opacity
        const ease = easeOutExpo(p);
        const slideUp = (1 - ease) * (baseFontSize * 1.5);
        ctx.translate(0, slideUp);

        // Scale Settle
        const scaleAnim = 1 * (0.8 + 0.2 * ease);
        ctx.scale(scaleAnim, scaleAnim);

        // --- STYLE: HIGH END EDITORIAL ---
        ctx.font = wordObj.font;
        ctx.textAlign = 'center';

        // A. Heavy Drop Shadow (Atmospheric Depth)
        ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
        ctx.shadowBlur = 15;
        ctx.shadowOffsetX = 5;
        ctx.shadowOffsetY = 5;

        // B. Text Fill (Pure White)
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = ease; // Fade in
        ctx.fillText(wordObj.display, 0, 0);

        // C. Optional: Subtle Highlight for "3D Edge" feel (if word is big)
        if (wordObj.sizeMod > 1.2) {
          ctx.shadowBlur = 0;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
          ctx.strokeText(wordObj.display, 0, 0);
        }

        ctx.restore();
      }
      // Advance Cursor for next word in line
      currentX += wordObj.width + baseFontSize * 0.15;
    });
  });
}
