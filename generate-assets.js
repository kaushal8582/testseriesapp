const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const assetsDir = path.join(__dirname, 'assets');

// Ensure assets directory exists
if (!fs.existsSync(assetsDir)) {
  fs.mkdirSync(assetsDir, { recursive: true });
}

// Create icon (1024x1024)
async function createIcon() {
  const svgIcon = `
    <svg width="1024" height="1024" xmlns="http://www.w3.org/2000/svg">
      <rect width="1024" height="1024" fill="#6366F1" rx="200"/>
      <text x="512" y="600" font-family="Arial, sans-serif" font-size="400" font-weight="bold" fill="white" text-anchor="middle">EZ</text>
    </svg>
  `;
  
  await sharp(Buffer.from(svgIcon))
    .resize(1024, 1024)
    .png()
    .toFile(path.join(assetsDir, 'icon.png'));
  
  console.log('✅ Created icon.png (1024x1024)');
}

// Create splash (1242x2436)
async function createSplash() {
  const svgSplash = `
    <svg width="1242" height="2436" xmlns="http://www.w3.org/2000/svg">
      <rect width="1242" height="2436" fill="#6366F1"/>
      <text x="621" y="1200" font-family="Arial, sans-serif" font-size="200" font-weight="bold" fill="white" text-anchor="middle">ExamZen</text>
    </svg>
  `;
  
  await sharp(Buffer.from(svgSplash))
    .resize(1242, 2436)
    .png()
    .toFile(path.join(assetsDir, 'splash.png'));
  
  console.log('✅ Created splash.png (1242x2436)');
}

// Create adaptive icon (1024x1024)
async function createAdaptiveIcon() {
  const svgAdaptive = `
    <svg width="1024" height="1024" xmlns="http://www.w3.org/2000/svg">
      <rect width="1024" height="1024" fill="#6366F1" rx="200"/>
      <text x="512" y="600" font-family="Arial, sans-serif" font-size="400" font-weight="bold" fill="white" text-anchor="middle">EZ</text>
    </svg>
  `;
  
  await sharp(Buffer.from(svgAdaptive))
    .resize(1024, 1024)
    .png()
    .toFile(path.join(assetsDir, 'adaptive-icon.png'));
  
  console.log('✅ Created adaptive-icon.png (1024x1024)');
}

async function main() {
  try {
    await createIcon();
    await createSplash();
    await createAdaptiveIcon();
    console.log('\n✅ All assets created successfully!');
  } catch (error) {
    console.error('❌ Error creating assets:', error.message);
    console.log('\n💡 Alternative: Use online tools to create PNG files:');
    console.log('   1. Go to https://www.canva.com or https://www.figma.com');
    console.log('   2. Create icon.png (1024x1024) with ExamZen logo');
    console.log('   3. Create splash.png (1242x2436) with ExamZen branding');
    console.log('   4. Save them in the assets/ folder');
  }
}

main();

