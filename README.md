![Web Bookmark Saver Banner](assets/banner.jpg)

# TXON_03 - Web Bookmark Saver (CRUD)

A full-stack **Web Bookmark Saver** built for the **TXON Full Stack Internship (Week 03, Task 03)** featuring a **Neo-Brutalist Swiss Utility** interface, RESTful Express.js backend, and lightweight JSON file persistence.

---

## Features

- **Full CRUD Link Management:** Create, read, toggle favorite status, and delete bookmarks via REST API endpoints.
- **Smart URL Normalization:** Automatically prepends `https://` when missing and validates URLs both client-side and server-side.
- **Pre-Seeded Developer Bookmarks:** Ships with 6 curated developer resources in `data/bookmarks.json` so the UI is populated on first run.
- **Interactive Filtering & Live Counts:** Switch seamlessly between **All Bookmarks**, **★ Favorites**, and **Recent** (last 7 days).
- **Auto-Favicon Fetching:** Automatically retrieves site favicons with a clean monogram fallback.
- **Tactile Neo-Brutalist UI:** Crisp `2px` borders, hard offset shadows, graph-paper grid background, and responsive 3 / 2 / 1 column grid layout.
- **Toast Feedback & Empty States:** Instant status toasts for save, favorite toggle, and delete actions.

---

## Tech Stack

- **Backend:** Node.js, Express.js (`server.js`)
- **Frontend:** Semantic HTML5, Vanilla CSS3, Vanilla JavaScript + Fetch API (`public/`)
- **Storage:** Local JSON persistence (`data/bookmarks.json`) using Node's built-in `fs` module

---

## Project Structure

```text
TXON_03/
├── assets/
│   └── banner.jpg          # Repository README banner
├── data/
│   └── bookmarks.json      # Pre-seeded local JSON storage
├── public/
│   ├── favicon.jpg         # App favicon
│   ├── index.html          # Semantic HTML5 layout
│   ├── style.css           # Neo-Brutalist Swiss Utility design system
│   └── app.js              # Frontend state, filtering & Fetch API calls
├── server.js               # Express server & REST API endpoints
├── package.json            # Dependencies and start script
└── README.md               # Project documentation
```

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/bookmarks` | Returns all saved bookmarks sorted by newest first |
| `POST` | `/api/bookmarks` | Validates `{ title, url }`, auto-prepends `https://` if needed, saves and returns `201 Created` |
| `PATCH` | `/api/bookmarks/:id/favorite` | Toggles `isFavorite` boolean and returns updated bookmark |
| `DELETE` | `/api/bookmarks/:id` | Deletes a bookmark from storage and returns `200 OK` |

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```

3. **Open in browser:**
   Navigate to `http://localhost:3000`.
