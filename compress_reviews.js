import { Jimp } from 'jimp';
import fs from 'fs';
import path from 'path';

const publicDir = './public';
const outputDir = './public/optimized_reviews';

// Ensure output directory exists
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// Ensure database directory exists
const dataDir = './src/data';
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

async function processReviews() {
  const files = fs.readdirSync(publicDir);
  const reviewFiles = files.filter(f => f.toLowerCase().startsWith('review') && (f.endsWith('.png') || f.endsWith('.jpeg') || f.endsWith('.jpg')));

  console.log(`Found ${reviewFiles.length} review files to process.`);
  
  const reviewsData = {
    google: [],
    linkedin: []
  };

  for (const file of reviewFiles) {
    const inputPath = path.join(publicDir, file);
    
    // Clean filename for URL safety
    const cleanName = file.toLowerCase().replace(/\s+/g, '_');
    const outputPath = path.join(outputDir, cleanName);
    const relativeUrl = `/optimized_reviews/${cleanName}`;

    try {
      console.log(`Processing ${file}...`);
      const image = await Jimp.read(inputPath);
      
      // Get dimensions
      const originalWidth = image.bitmap.width;
      const originalHeight = image.bitmap.height;
      
      // Calculate average brightness of top corner to classify theme (dark = Google, light = LinkedIn)
      // We sample a 10x10 block in the top left
      let totalR = 0, totalG = 0, totalB = 0, count = 0;
      const startX = Math.floor(originalWidth * 0.05);
      const startY = Math.floor(originalHeight * 0.05);
      
      for (let y = startY; y < startY + 10 && y < originalHeight; y++) {
        for (let x = startX; x < startX + 10 && x < originalWidth; x++) {
          const idx = (y * originalWidth + x) * 4;
          totalR += image.bitmap.data[idx];
          totalG += image.bitmap.data[idx + 1];
          totalB += image.bitmap.data[idx + 2];
          count++;
        }
      }
      
      const avgR = totalR / count;
      const avgG = totalG / count;
      const avgB = totalB / count;
      const brightness = (avgR + avgG + avgB) / 3;
      const isDark = brightness < 120; // Google dark reviews are usually dark, LinkedIn is white (255)
      
      // Determine category
      const category = isDark ? 'google' : 'linkedin';
      
      // Resize: set w to 450px, keep aspect ratio
      const targetWidth = 450;
      const targetHeight = Math.round((originalHeight / originalWidth) * targetWidth);
      image.resize({ w: targetWidth, h: targetHeight });
      
      await image.write(outputPath);
      const stats = fs.statSync(outputPath);
      const originalStats = fs.statSync(inputPath);
      
      console.log(`Saved ${cleanName} to ${relativeUrl} (${category.toUpperCase()})`);
      console.log(`  Size reduced from ${(originalStats.size / 1024 / 1024).toFixed(2)} MB to ${(stats.size / 1024).toFixed(1)} KB`);

      reviewsData[category].push({
        name: cleanName,
        url: relativeUrl,
        width: targetWidth,
        height: targetHeight,
        aspectRatio: targetWidth / targetHeight
      });
    } catch (err) {
      console.error(`Error processing ${file}:`, err);
    }
  }

  // Sort them so they display in a stable order
  reviewsData.google.sort((a, b) => a.name.localeCompare(b.name));
  reviewsData.linkedin.sort((a, b) => a.name.localeCompare(b.name));

  fs.writeFileSync('./src/data/reviews.json', JSON.stringify(reviewsData, null, 2));
  console.log('Reviews mapping JSON created at ./src/data/reviews.json successfully.');
}

processReviews().catch(console.error);
