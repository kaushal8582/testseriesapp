const fs = require('fs');
const path = require('path');

// Create a simple SVG icon and convert instructions
const iconSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <rect width="1024" height="1024" fill="#6366F1" rx="200"/>
  <text x="512" y="600" font-family="Arial, sans-serif" font-size="400" font-weight="bold" fill="white" text-anchor="middle">EZ</text>
</svg>`;

const splashSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1242" height="2436" viewBox="0 0 1242 2436" xmlns="http://www.w3.org/2000/svg">
  <rect width="1242" height="2436" fill="#6366F1"/>
  <text x="621" y="1200" font-family="Arial, sans-serif" font-size="200" font-weight="bold" fill="white" text-anchor="middle">ExamZen</text>
</svg>`;

const assetsDir = path.join(__dirname, 'assets');

// Ensure assets directory exists
if (!fs.existsSync(assetsDir)) {
  fs.mkdirSync(assetsDir, { recursive: true });
}

// Write SVG files
fs.writeFileSync(path.join(assetsDir, 'icon.svg'), iconSvg);
fs.writeFileSync(path.join(assetsDir, 'splash.svg'), splashSvg);

console.log('✅ Created SVG placeholder files in assets/');
console.log('');
console.log('⚠️  IMPORTANT: You need to convert these SVG files to PNG:');
console.log('   1. icon.svg → icon.png (1024x1024)');
console.log('   2. splash.svg → splash.png (1242x2436)');
console.log('');
console.log('You can use online tools like:');
console.log('   - https://cloudconvert.com/svg-to-png');
console.log('   - https://convertio.co/svg-png/');
console.log('');
console.log('Or use ImageMagick (if installed):');
console.log('   convert assets/icon.svg -resize 1024x1024 assets/icon.png');
console.log('   convert assets/splash.svg -resize 1242x2436 assets/splash.png');

