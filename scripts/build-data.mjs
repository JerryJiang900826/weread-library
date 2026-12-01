import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const DEFAULT_VAULT = 'd:\\AI Work\\Knowledge\\weread-vault';
const vaultDir = process.env.WEREAD_VAULT_DIR || DEFAULT_VAULT;
const booksDir = path.join(vaultDir, '书');
const coversDir = path.join(projectRoot, 'public', 'covers');
const outputPath = path.join(projectRoot, 'src', 'data', 'library.json');

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { meta: {}, body: raw };
  const fmText = match[1];
  const body = raw.slice(match[0].length);
  const meta = {};

  for (const line of fmText.split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].trim();
    let val = m[2].trim();
    if (val.startsWith('[') && val.endsWith(']')) {
      const inner = val.slice(1, -1).trim();
      meta[key] = inner
        ? inner
            .split(',')
            .map((s) => s.trim().replace(/^["']|["']$/g, ''))
            .filter(Boolean)
        : [];
    } else if (/^\d+$/.test(val)) {
      meta[key] = Number(val);
    } else {
      meta[key] = val.replace(/^["']|["']$/g, '');
    }
  }
  return { meta, body };
}

function splitSections(body) {
  const sections = {};
  const lines = body.split(/\r?\n/);
  let current = '_intro';
  sections[current] = [];

  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      current = h2[1].trim();
      if (!sections[current]) sections[current] = [];
    } else {
      sections[current].push(line);
    }
  }

  const out = {};
  for (const [k, v] of Object.entries(sections)) {
    out[k] = v.join('\n').trim();
  }
  return out;
}

function parseAbstract(introText) {
  if (!introText) return '';
  const lines = introText.split(/\r?\n/);
  const parts = [];
  let inAbs = false;
  for (const line of lines) {
    const start = line.match(/^>\s*\[!abstract\]\s*(.*)$/i);
    if (start) {
      inAbs = true;
      if (start[1].trim()) parts.push(start[1].trim());
      continue;
    }
    if (inAbs) {
      if (line.startsWith('>')) {
        parts.push(line.replace(/^>\s?/, '').trim());
      } else {
        break;
      }
    }
  }
  return parts.join(' ').trim();
}

function parseProseAndBullets(sectionText) {
  if (!sectionText) return { summary: '', points: [] };
  const paragraphs = [];
  const points = [];
  for (const rawLine of sectionText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^\*.*\*$/.test(line)) continue; // skip italic model disclaimer
    if (line.startsWith('- ')) {
      points.push(line.slice(2).trim());
    } else {
      paragraphs.push(line);
    }
  }
  const summary = paragraphs.join('\n').trim();
  if (summary === '我对这本书不够了解' && points.length === 0) {
    return { summary: '', points: [] };
  }
  return { summary, points };
}

function parseOutline(sectionText) {
  if (!sectionText) return [];
  const lines = sectionText.split(/\r?\n/);
  const nodes = [];
  let inTextVersion = false;
  let current = null;

  for (const rawLine of lines) {
    if (/^>\s*\[!note\]-?\s*文字版/.test(rawLine)) {
      inTextVersion = true;
      continue;
    }
    if (!inTextVersion) continue;
    if (!rawLine.startsWith('>')) {
      if (rawLine.trim() === '') continue;
      break;
    }
    const content = rawLine.replace(/^>\s?/, '');
    const topItem = content.match(/^-\s+\*\*(.+?)\*\*(?:\s*[—–-]\s*(.+))?$/);
    if (topItem) {
      current = {
        title: topItem[1].trim(),
        summary: topItem[2] ? topItem[2].trim() : '',
        children: [],
      };
      nodes.push(current);
      continue;
    }
    const subItem = content.match(/^\s+-\s+(.+)$/);
    if (subItem && current) {
      current.children.push(subItem[1].trim());
    } else {
      const plainTop = content.match(/^-\s+(.+)$/);
      if (plainTop) {
        current = { title: plainTop[1].trim(), summary: '', children: [] };
        nodes.push(current);
      }
    }
  }
  return nodes;
}

function parseReview(sectionText) {
  if (!sectionText) return '';
  return sectionText
    .split(/\r?\n/)
    .map((l) => l.replace(/^>\s?/, '').trim())
    .filter(Boolean)
    .join('\n');
}

function parseNotesSection(sectionText, bookId) {
  if (!sectionText) return [];
  const lines = sectionText.split(/\r?\n/);
  const chapters = [];
  let currentChapter = { name: '摘录与想法', tips: [], items: [] };
  let hasExplicitChapter = false;

  // Group contiguous blockquote blocks
  let i = 0;
  let itemCounter = 0;

  while (i < lines.length) {
    const line = lines[i];
    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) {
      if (hasExplicitChapter || currentChapter.items.length > 0 || currentChapter.tips.length > 0) {
        chapters.push(currentChapter);
      }
      hasExplicitChapter = true;
      currentChapter = { name: h3[1].trim(), tips: [], items: [] };
      i++;
      continue;
    }

    if (line.startsWith('>')) {
      const blockLines = [];
      while (i < lines.length && lines[i].startsWith('>')) {
        blockLines.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      const first = blockLines[0]?.trim() || '';
      if (/^\[!tip\]/i.test(first)) {
        for (const bl of blockLines.slice(1)) {
          const t = bl.trim().replace(/^-\s+/, '');
          if (t) currentChapter.tips.push(t);
        }
      } else if (/^\[!note\]/i.test(first)) {
        const thoughtText = blockLines
          .slice(1)
          .map((s) => s.trim())
          .filter(Boolean)
          .join('\n');
        if (thoughtText) {
          const prev = currentChapter.items[currentChapter.items.length - 1];
          if (prev && prev.quote && !prev.thought) {
            prev.thought = thoughtText;
          } else {
            itemCounter++;
            currentChapter.items.push({
              id: `${bookId}-n-${itemCounter}`,
              chapter: currentChapter.name,
              quote: '',
              thought: thoughtText,
            });
          }
        }
      } else {
        const quoteText = blockLines
          .map((s) => s.trim())
          .filter(Boolean)
          .join('\n');
        if (quoteText) {
          itemCounter++;
          currentChapter.items.push({
            id: `${bookId}-n-${itemCounter}`,
            chapter: currentChapter.name,
            quote: quoteText,
            thought: '',
          });
        }
      }
      continue;
    }

    i++;
  }

  if (hasExplicitChapter || currentChapter.items.length > 0 || currentChapter.tips.length > 0) {
    chapters.push(currentChapter);
  }

  return chapters.filter((ch) => ch.items.length > 0 || ch.tips.length > 0);
}

function parseMyNotes(sectionText) {
  if (!sectionText) return '';
  const marker = '%% MY-NOTES-BELOW %%';
  const idx = sectionText.indexOf(marker);
  if (idx === -1) return '';
  return sectionText.slice(idx + marker.length).trim();
}

function main() {
  if (!fs.existsSync(booksDir)) {
    console.error(`Books directory not found: ${booksDir}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(booksDir)
    .filter((f) => f.endsWith('.md'))
    .sort((a, b) => a.localeCompare(b, 'zh-CN'));

  const books = [];
  const yearCounts = {};
  const tagCounts = {};
  let totalHighlights = 0;
  let totalThoughts = 0;
  let totalReviews = 0;
  let totalRated = 0;

  for (const filename of files) {
    const fullPath = path.join(booksDir, filename);
    const raw = fs.readFileSync(fullPath, 'utf-8');
    const { meta, body } = parseFrontmatter(raw);
    const sections = splitSections(body);

    const slug = filename.replace(/\.md$/, '');
    const wereadId = String(meta.weread_id || slug).replace(/[^a-zA-Z0-9_-]/g, '_');
    const title = String(meta.title || slug);
    const author = String(meta.author || '佚名').trim() || '佚名';
    const tags = Array.isArray(meta.tags) ? meta.tags : [];
    const highlightsCount = Number(meta.highlights || 0);
    const thoughtsCount = Number(meta.thoughts || 0);
    const rating = meta.rating ? Number(meta.rating) : null;
    const lastNote = meta.last_note ? String(meta.last_note) : '';
    const year = lastNote && /^\d{4}/.test(lastNote) ? lastNote.slice(0, 4) : '';
    const coverUrl = String(meta.cover || '');

    const localCoverFile = path.join(coversDir, `${wereadId}.jpg`);
    const localCover = fs.existsSync(localCoverFile) ? `./covers/${wereadId}.jpg` : '';

    const abstract = parseAbstract(sections._intro);
    const overviewParsed = parseProseAndBullets(sections['全书概览']);
    const takeawayParsed = parseProseAndBullets(sections['我读到的重点']);
    const outline = parseOutline(sections['全书导图']);
    const review = parseReview(sections['书评']);
    const chapters = parseNotesSection(sections['划线与想法'], wereadId);
    const myNotes = parseMyNotes(sections['我的笔记']);

    totalHighlights += highlightsCount;
    totalThoughts += thoughtsCount;
    if (review) totalReviews++;
    if (rating) totalRated++;
    if (year) yearCounts[year] = (yearCounts[year] || 0) + 1;
    for (const tag of tags) {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    }

    books.push({
      id: wereadId,
      slug,
      title,
      author,
      coverUrl,
      localCover,
      tags,
      highlightsCount,
      thoughtsCount,
      rating,
      lastNote,
      year,
      abstract,
      overview: overviewParsed.summary,
      overviewPoints: overviewParsed.points,
      keyTakeaway: takeawayParsed.summary,
      keyPoints: takeawayParsed.points,
      outline,
      review,
      chapters,
      myNotes,
    });
  }

  books.sort((a, b) => {
    if (a.lastNote && b.lastNote) return b.lastNote.localeCompare(a.lastNote);
    if (a.lastNote) return -1;
    if (b.lastNote) return 1;
    return b.highlightsCount + b.thoughtsCount - (a.highlightsCount + a.thoughtsCount);
  });

  const sortedYears = Object.keys(yearCounts).sort();
  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count }));

  const data = {
    generatedAt: new Date().toISOString(),
    stats: {
      totalBooks: books.length,
      totalHighlights,
      totalThoughts,
      totalReviews,
      totalRated,
      minYear: sortedYears[0] || '',
      maxYear: sortedYears[sortedYears.length - 1] || '',
      yearCounts,
      topTags,
    },
    books,
  };

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(data, null, 2), 'utf-8');

  const parsedItems = books.reduce(
    (sum, b) => sum + b.chapters.reduce((cs, ch) => cs + ch.items.length, 0),
    0
  );
  console.log(
    `Synced ${books.length} books | ${totalHighlights} highlights | ${totalThoughts} thoughts | ${totalReviews} reviews | ${parsedItems} note blocks -> ${outputPath}`
  );
}

main();
