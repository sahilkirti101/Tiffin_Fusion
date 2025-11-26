const fs = require('fs');
const path = require('path');

const projectRoot = path.join(__dirname, '..');

function walkDir(dir) {
  let files = [];
  if (!fs.existsSync(dir)) return files;
  
  const items = fs.readdirSync(dir);
  items.forEach(item => {
    if (item.startsWith('.') || item === 'node_modules' || item.endsWith('.bak')) return;
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      files = files.concat(walkDir(fullPath));
    } else if (['.html', '.css', '.js'].some(ext => fullPath.endsWith(ext))) {
      files.push(fullPath);
    }
  });
  return files;
}

const files = walkDir(projectRoot);
let changedCount = 0;

files.forEach(file => {
  try {
    let content = fs.readFileSync(file, 'utf-8');
    let original = content;

    // 1. Remove HTML comments for Contributors Link
    content = content.replace(/\s*\s*/g, '');

    // 2. Remove CSS rules for #contributorsBtn (multi-line blocks)
    content = content.replace(/\/\* Contributors Button \*\/[\s\S]*?#contributorsBtn[^{]*\{[\s\S]*?\}(?=\s*(?:\/\*|#|\.|\@))/g, '');
    content = content.replace(/\/\* Contributors Button \*\/[\s\S]*?#contributorsBtn[^{]*\{[\s\S]*?\}\s*/g, '');
    
    // More targeted: remove specific #contributorsBtn rules
    content = content.replace(/^[ \t]*#contributorsBtn\s*\{[\s\S]*?\}[\s\n]*/gm, '');
    content = content.replace(/^[ \t]*#contributorsBtn:[^{]*\{[\s\S]*?\}[\s\n]*/gm, '');
    content = content.replace(/^[ \t]*#contributorsBtn\s+[^{]*\{[\s\S]*?\}[\s\n]*/gm, '');
    
    // 3. Remove /contributors/ image paths (replace with empty or generic path)
    content = content.replace(/url\(['"]?\/contributors\/[^'")\]]*['"]?\)/g, 'url()');
    content = content.replace(/src=['"](\.\.\/)*contributors\/[^'"]*['"]/g, 'src=""');

    // 4. Remove any remaining "tiffin" references in image alt text (optional, be careful)
    // Only remove if it's in a path or filename context, not in body text
    content = content.replace(/alt=["']([^"']*\s)?Tiffin Fusion([^"']*)?["']/g, 'alt="$1Tomato$2"');

    if (content !== original) {
      fs.writeFileSync(file, content, 'utf-8');
      changedCount++;
      console.log(`✓ Cleaned: ${path.relative(projectRoot, file)}`);
    }
  } catch (err) {
    console.error(`Error processing ${file}:`, err.message);
  }
});

console.log(`\n✅ Cleanup complete. ${changedCount} files modified.`);
