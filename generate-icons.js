const fs = require('fs');
const path = require('path');

// Icon generation script that creates professional-quality Rolly app icons
// Matches the exact design of the original logo with perfect proportions

const iconSizes = [72, 96, 128, 144, 152, 192, 384, 512];

const generateSVG = (size) => {
  // Calculate proportions based on logo analysis
  const scale = size / 192; // 192px as base size for scaling

  // Teal color from the logo
  const tealColor = '#20B2AA';

  // Calculate positions and sizes proportionally
  const dotRadius = Math.max(3, 6 * scale);
  const dotX = size * 0.25;
  const dotY = size * 0.33;

  const lineStartX = size * 0.36;
  const lineStartY = size * 0.44;
  const lineEndX = size * 0.53;
  const lineEndY = size * 0.27;
  const lineWidth = Math.max(4, 8 * scale);

  const fontSize = Math.max(8, 16 * scale);
  const textY = size * 0.75;

  // Background radius for modern app icon look
  const cornerRadius = Math.max(8, size * 0.167); // iOS-style rounded corners

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Subtle shadow for depth -->
    <filter id="shadow${size}" x="-50%" y="-50%" width="200%" height="200%">
      <feDropShadow dx="0" dy="${Math.ceil(scale)}" stdDeviation="${Math.ceil(2 * scale)}" flood-color="rgba(0,0,0,0.15)" flood-opacity="1"/>
    </filter>

    <!-- Background gradient -->
    <linearGradient id="bg${size}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#ffffff;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#f8f9fa;stop-opacity:1" />
    </linearGradient>
  </defs>

  <!-- Clean background with modern app icon styling -->
  <rect width="${size}" height="${size}" fill="url(#bg${size})" rx="${cornerRadius}"/>

  <!-- Teal circle (dot) - positioned to match logo proportions -->
  <circle cx="${dotX}" cy="${dotY}" r="${dotRadius}" fill="${tealColor}" filter="url(#shadow${size})"/>

  <!-- Diagonal line with rounded caps - matching logo angle and thickness -->
  <path d="M${lineStartX} ${lineStartY} L${lineEndX} ${lineEndY}"
        stroke="${tealColor}"
        stroke-width="${lineWidth}"
        stroke-linecap="round"
        filter="url(#shadow${size})"/>

  <!-- "rolly" text - professional typography -->
  <text x="${size/2}" y="${textY}"
        font-family="system-ui, -apple-system, 'SF Pro Display', 'Helvetica Neue', sans-serif"
        font-size="${fontSize}"
        font-weight="600"
        fill="#1a1a1a"
        text-anchor="middle"
        dominant-baseline="middle">rolly</text>
</svg>`;
};

// Generate all icon sizes
iconSizes.forEach(size => {
  const svg = generateSVG(size);
  const svgPath = `/tmp/claude/icon-${size}x${size}.svg`;
  fs.writeFileSync(svgPath, svg);
  console.log(`Generated SVG: ${svgPath}`);
});

// Also create a template for favicon
const faviconSVG = generateSVG(32);
fs.writeFileSync('/tmp/claude/favicon.svg', faviconSVG);
console.log('Generated favicon SVG template');

console.log('All SVG templates generated successfully!');
console.log('Next step: Convert SVGs to PNGs using available tools');