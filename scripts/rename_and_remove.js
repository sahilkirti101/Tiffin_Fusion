const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const exts = ['.html', '.js', '.css'];

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      // skip node_modules and .git
      if (file === 'node_modules' || file === '.git') return;
      results = results.concat(walk(filePath));
    } else {
      if (exts.includes(path.extname(file).toLowerCase())) results.push(filePath);
    }
  });
  return results;
}

function replaceContent(content) {
  let out = content;

  // 1) Remove contributor anchor tags that link to contributors/contributor.html (handles ../, ./, or /)
  out = out.replace(/<a[^>]*href\s*=\s*["'][^"']*contributors\/contributor\.html[^"']*["'][^>]*>.*?<\/a>/gis, '');

  // 2) Replace various forms of "Tomato" with "Tomato"
  // Replace exact phrase with capitalization
  out = out.replace(/Tomato/g, 'Tomato');
  out = out.replace(/tomato/g, 'tomato');

  // 3) Replace hyphenated and concatenated forms
  out = out.replace(/tiffin[-_ ]?fusion/gi, function(m) {
    // preserve capitalization if starts with uppercase T
    if (/^[A-Z]/.test(m)) return 'Tomato';
    return 'tomato';
  });

  // 4) Replace occurrences in alt/text like "Tomato Logo" -> "Tomato Logo"
  out = out.replace(/Tomato Logo/g, 'Tomato Logo'); // noop to normalize

  // 5) Replace copyright lines
  out = out.replace(/©\s*\d{4}\s*Tomato/gi, match => match.replace(/Tomato/gi, 'Tomato'));
  out = out.replace(/©\s*\d{4}\s*tomato/gi, match => match.replace(/tomato/gi, 'tomato'));

  // 6) Replace occurrences of tomato (no space) -> tomato
  out = out.replace(/tomato/gi, function(m){ return /^[A-Z]/.test(m) ? 'Tomato' : 'tomato'; });

  return out;
}

const files = walk(root);
let changed = [];
files.forEach(fp => {
  const content = fs.readFileSync(fp, 'utf8');
  const newContent = replaceContent(content);
  if (newContent !== content) {
    // backup original
    fs.writeFileSync(fp + '.bak', content, 'utf8');
    fs.writeFileSync(fp, newContent, 'utf8');
    changed.push(fp);
  }
});

console.log('Files changed:', changed.length);
changed.forEach(f => console.log(' -', path.relative(root, f)));
console.log('Backups created with .bak extension next to modified files.');
