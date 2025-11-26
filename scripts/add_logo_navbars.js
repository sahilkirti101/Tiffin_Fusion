const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

function walk(dir) {
  let files = [];
  const items = fs.readdirSync(dir);
  for (const it of items) {
    if (it.startsWith('.') || it === 'node_modules') continue;
    const full = path.join(dir, it);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) files = files.concat(walk(full));
    else if (full.endsWith('.html')) files.push(full);
  }
  return files;
}

const files = walk(root);
let changed = 0;

files.forEach(file => {
  let s = fs.readFileSync(file, 'utf8');
  const original = s;

  // Find all occurrences of <a ...class="...navbar-brand..."> ... </a>
  // We'll use a regex to capture the full anchor (non-greedy)
  const anchorRegex = /<a[^>]*class=["'][^"']*navbar-brand[^"']*["'][^>]*>[\s\S]*?<\/?a>/gi;

  s = s.replace(anchorRegex, (match) => {
    // If there's already an <img inside this anchor, leave it unchanged
    if (/<img\s+[^>]*src=/i.test(match)) return match;

    // Determine href attribute if present to keep it
    const hrefMatch = match.match(/href=["']([^"']*)["']/i);
    const href = hrefMatch ? hrefMatch[1] : './index.html';

    // Build standardized logo snippet. Use absolute path to logo so it works site-wide.
    const logoSnippet = `    <a class="navbar-brand text-black" href="${href}">\n      <img src="/logo.svg" alt="Tomato Logo" style="height: 40px; margin-right: 8px;">\n      Tomato\n    </a>`;

    return logoSnippet;
  });

  if (s !== original) {
    // backup
    fs.writeFileSync(file + '.bak', original, 'utf8');
    fs.writeFileSync(file, s, 'utf8');
    changed++;
    console.log('Updated:', path.relative(root, file));
  }
});

console.log(`\nDone. ${changed} files updated.`);
