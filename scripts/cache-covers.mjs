import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const libraryPath = path.join(projectRoot, 'src', 'data', 'library.json');
const coversDir = path.join(projectRoot, 'public', 'covers');

async function downloadOne(book) {
  if (!book.coverUrl) return { id: book.id, status: 'no-url' };
  const target = path.join(coversDir, `${book.id}.jpg`);
  if (fs.existsSync(target) && fs.statSync(target).size > 500) {
    return { id: book.id, status: 'cached' };
  }

  try {
    const res = await fetch(book.coverUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
      redirect: 'follow',
    });
    if (!res.ok) {
      return { id: book.id, status: `http-${res.status}` };
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 300) {
      return { id: book.id, status: 'too-small' };
    }
    fs.writeFileSync(target, buf);
    return { id: book.id, status: 'downloaded' };
  } catch (err) {
    return { id: book.id, status: 'error', message: err.message };
  }
}

async function main() {
  if (!fs.existsSync(libraryPath)) {
    console.error('library.json not found. Run `npm run sync` first.');
    process.exit(1);
  }
  fs.mkdirSync(coversDir, { recursive: true });
  const data = JSON.parse(fs.readFileSync(libraryPath, 'utf-8'));

  const concurrency = 10;
  let idx = 0;
  const results = { downloaded: 0, cached: 0, failed: 0 };

  async function worker() {
    while (idx < data.books.length) {
      const book = data.books[idx++];
      const r = await downloadOne(book);
      if (r.status === 'downloaded') results.downloaded++;
      else if (r.status === 'cached') results.cached++;
      else results.failed++;
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  // Update localCover fields in library.json
  let linked = 0;
  for (const book of data.books) {
    const target = path.join(coversDir, `${book.id}.jpg`);
    if (fs.existsSync(target) && fs.statSync(target).size > 500) {
      book.localCover = `./covers/${book.id}.jpg`;
      linked++;
    } else {
      book.localCover = '';
    }
  }
  fs.writeFileSync(libraryPath, JSON.stringify(data, null, 2), 'utf-8');

  console.log(
    `Cover cache complete: ${results.downloaded} downloaded, ${results.cached} already cached, ${results.failed} failed (${linked}/${data.books.length} linked)`
  );
}

main();
