const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'bookmarks.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

const DEFAULT_BOOKMARKS = [
  {
    id: 'b1a7f301-9c2d-4e8a-81a0-100000000001',
    title: 'GitHub TXON_03',
    url: 'https://github.com/txon/TXON_03',
    isFavorite: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'b1a7f301-9c2d-4e8a-81a0-100000000002',
    title: 'MDN Web Docs - Fetch API',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API',
    isFavorite: true,
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'b1a7f301-9c2d-4e8a-81a0-100000000003',
    title: 'Stack Overflow Help',
    url: 'https://stackoverflow.com/help',
    isFavorite: false,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'b1a7f301-9c2d-4e8a-81a0-100000000004',
    title: 'Express.js Official',
    url: 'https://expressjs.com/',
    isFavorite: true,
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'b1a7f301-9c2d-4e8a-81a0-100000000005',
    title: 'Dev.to Community',
    url: 'https://dev.to/',
    isFavorite: false,
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'b1a7f301-9c2d-4e8a-81a0-100000000006',
    title: 'CSS-Tricks Flexbox',
    url: 'https://css-tricks.com/snippets/css/a-guide-to-flexbox/',
    isFavorite: false,
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
  }
];

/**
 * Ensures the data directory and bookmarks.json file exist.
 */
function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_BOOKMARKS, null, 2), 'utf8');
  }
}

/**
 * Reads all bookmarks from JSON storage.
 * @returns {Array<Object>}
 */
function readBookmarks() {
  ensureDataFile();
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

/**
 * Persists the bookmarks array to JSON storage.
 * @param {Array<Object>} bookmarks
 */
function writeBookmarks(bookmarks) {
  ensureDataFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(bookmarks, null, 2), 'utf8');
}

/**
 * Normalizes and validates a bookmark URL, auto-prepending https:// if missing.
 * @param {string} rawUrl
 * @returns {string|null} Normalized URL string or null if invalid
 */
function normalizeAndValidateUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  let candidate = rawUrl.trim();
  if (!candidate) return null;

  if (!/^https?:\/\//i.test(candidate)) {
    if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(candidate)) {
      return null;
    }
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname || (parsed.hostname !== 'localhost' && !parsed.hostname.includes('.'))) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

app.use(express.json());
app.use(express.static(PUBLIC_DIR));

// GET /api/bookmarks — Return all saved bookmarks sorted by newest first
app.get('/api/bookmarks', (req, res) => {
  try {
    const bookmarks = readBookmarks().sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json(bookmarks);
  } catch (error) {
    res.status(500).json({ error: 'Failed to load bookmarks.' });
  }
});

// POST /api/bookmarks — Create a new bookmark with validation
app.post('/api/bookmarks', (req, res) => {
  try {
    const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';

    if (!rawTitle) {
      return res.status(400).json({ error: 'Bookmark title is required.' });
    }
    if (rawTitle.length > 120) {
      return res.status(400).json({ error: 'Bookmark title must be 120 characters or fewer.' });
    }

    const normalizedUrl = normalizeAndValidateUrl(rawUrl);
    if (!normalizedUrl) {
      return res.status(400).json({ error: 'Please enter a valid website URL (e.g., https://example.com).' });
    }

    const bookmarks = readBookmarks();
    const newBookmark = {
      id: crypto.randomUUID(),
      title: rawTitle,
      url: normalizedUrl,
      isFavorite: false,
      createdAt: new Date().toISOString()
    };

    bookmarks.unshift(newBookmark);
    writeBookmarks(bookmarks);

    return res.status(201).json(newBookmark);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to save bookmark.' });
  }
});

// PATCH /api/bookmarks/:id/favorite — Toggle isFavorite boolean status
app.patch('/api/bookmarks/:id/favorite', (req, res) => {
  try {
    const { id } = req.params;
    const bookmarks = readBookmarks();
    const index = bookmarks.findIndex((item) => item.id === id);

    if (index === -1) {
      return res.status(404).json({ error: 'Bookmark not found.' });
    }

    bookmarks[index].isFavorite = !Boolean(bookmarks[index].isFavorite);
    writeBookmarks(bookmarks);

    return res.json(bookmarks[index]);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to update favorite status.' });
  }
});

// DELETE /api/bookmarks/:id — Remove bookmark from storage
app.delete('/api/bookmarks/:id', (req, res) => {
  try {
    const { id } = req.params;
    const bookmarks = readBookmarks();
    const index = bookmarks.findIndex((item) => item.id === id);

    if (index === -1) {
      return res.status(404).json({ error: 'Bookmark not found.' });
    }

    const [removed] = bookmarks.splice(index, 1);
    writeBookmarks(bookmarks);

    return res.status(200).json({ message: 'Bookmark deleted.', id: removed.id });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete bookmark.' });
  }
});

// Serve index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

if (require.main === module) {
  ensureDataFile();
  app.listen(PORT, () => {
    console.log(`Web Bookmark Saver server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
