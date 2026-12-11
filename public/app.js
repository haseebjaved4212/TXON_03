(() => {
  const API_BASE = '/api/bookmarks';
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

  const state = {
    bookmarks: [],
    activeFilter: 'all',
    isLoading: true
  };

  // DOM Elements
  const bookmarkForm = document.getElementById('bookmarkForm');
  const titleInput = document.getElementById('titleInput');
  const urlInput = document.getElementById('urlInput');
  const saveBtn = document.getElementById('saveBtn');
  const formError = document.getElementById('formError');
  const filterTabs = document.querySelectorAll('.filter-tab');
  const bookmarksGrid = document.getElementById('bookmarksGrid');
  const countAll = document.getElementById('countAll');
  const countFavorites = document.getElementById('countFavorites');
  const countRecent = document.getElementById('countRecent');
  const toastRegion = document.getElementById('toastRegion');

  /**
   * Displays a Neo-Brutalist toast notification in the bottom-right corner.
   * @param {string} message
   * @param {'success'|'favorite'|'delete'|'error'} variant
   */
  function showToast(message, variant = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast--${variant}`;
    toast.setAttribute('role', 'status');
    toast.textContent = message;

    toastRegion.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 2800);
  }

  /**
   * Shows or hides inline validation error on the form card.
   * @param {string} message
   */
  function setFormError(message) {
    if (!message) {
      formError.textContent = '';
      formError.hidden = true;
      return;
    }
    formError.textContent = message;
    formError.hidden = false;
  }

  /**
   * Checks if a bookmark was created within the last 7 days.
   * @param {string} createdAt
   * @returns {boolean}
   */
  function isWithinLastSevenDays(createdAt) {
    const createdMs = new Date(createdAt).getTime();
    if (Number.isNaN(createdMs)) return false;
    return Date.now() - createdMs <= SEVEN_DAYS_MS;
  }

  /**
   * Formats an ISO date into compact uppercase relative badge text.
   * @param {string} createdAt
   * @returns {string}
   */
  function formatAddedBadge(createdAt) {
    const created = new Date(createdAt);
    if (Number.isNaN(created.getTime())) return 'ADDED RECENTLY';

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfCreated = new Date(
      created.getFullYear(),
      created.getMonth(),
      created.getDate()
    ).getTime();

    const diffDays = Math.max(0, Math.round((startOfToday - startOfCreated) / (24 * 60 * 60 * 1000)));
    if (diffDays === 0) return 'ADDED TODAY';
    return `ADDED ${diffDays}D AGO`;
  }

  /**
   * Extracts hostname and clean display path from a URL string.
   * @param {string} rawUrl
   * @returns {{ hostname: string, displayUrl: string }}
   */
  function parseUrlDisplay(rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      const cleanPath = parsed.pathname === '/' ? '' : parsed.pathname;
      const cleanSearch = parsed.search || '';
      const displayUrl = `${parsed.hostname}${cleanPath}${cleanSearch}`.replace(/\/$/, '');
      return {
        hostname: parsed.hostname,
        displayUrl: displayUrl || parsed.hostname
      };
    } catch {
      return {
        hostname: '',
        displayUrl: rawUrl
      };
    }
  }

  /**
   * Validates a URL client-side matching backend auto-prepend rules.
   * @param {string} rawUrl
   * @returns {string|null}
   */
  function normalizeClientUrl(rawUrl) {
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

  /**
   * Updates filter tab counts and active tab state.
   */
  function updateCountsAndTabs() {
    const total = state.bookmarks.length;
    const favorites = state.bookmarks.filter((b) => b.isFavorite).length;
    const recent = state.bookmarks.filter((b) => isWithinLastSevenDays(b.createdAt)).length;

    countAll.textContent = total;
    countFavorites.textContent = favorites;
    countRecent.textContent = recent;

    filterTabs.forEach((tab) => {
      const isActive = tab.dataset.filter === state.activeFilter;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-pressed', String(isActive));
    });
  }

  /**
   * Returns bookmarks matching the active filter.
   * @returns {Array<Object>}
   */
  function getFilteredBookmarks() {
    if (state.activeFilter === 'favorites') {
      return state.bookmarks.filter((b) => b.isFavorite);
    }
    if (state.activeFilter === 'recent') {
      return state.bookmarks.filter((b) => isWithinLastSevenDays(b.createdAt));
    }
    return state.bookmarks;
  }

  /**
   * Builds a single bookmark card DOM node safely without innerHTML injection.
   * @param {Object} bookmark
   * @returns {HTMLElement}
   */
  function createBookmarkCard(bookmark) {
    const { hostname, displayUrl } = parseUrlDisplay(bookmark.url);

    const card = document.createElement('article');
    card.className = 'bookmark-card';
    card.dataset.id = bookmark.id;

    // Top Section (Header + URL)
    const top = document.createElement('div');
    top.className = 'bookmark-card__top';

    const header = document.createElement('div');
    header.className = 'bookmark-card__header';

    // Favicon Box with fallback monogram
    const faviconBox = document.createElement('div');
    faviconBox.className = 'favicon-box';

    const fallbackText = (hostname || bookmark.title || '?').replace(/^www\./, '').charAt(0).toUpperCase();
    const fallbackSpan = document.createElement('span');
    fallbackSpan.className = 'favicon-fallback';
    fallbackSpan.textContent = fallbackText || '?';

    if (hostname) {
      const img = document.createElement('img');
      img.className = 'favicon-img';
      img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`;
      img.alt = '';
      img.loading = 'lazy';
      img.addEventListener('error', () => {
        img.remove();
        faviconBox.appendChild(fallbackSpan);
      });
      faviconBox.appendChild(img);
    } else {
      faviconBox.appendChild(fallbackSpan);
    }

    const titleLink = document.createElement('a');
    titleLink.className = 'bookmark-title';
    titleLink.href = bookmark.url;
    titleLink.target = '_blank';
    titleLink.rel = 'noopener noreferrer';
    titleLink.textContent = bookmark.title;
    titleLink.title = bookmark.title;

    header.append(faviconBox, titleLink);

    const urlLink = document.createElement('a');
    urlLink.className = 'bookmark-url';
    urlLink.href = bookmark.url;
    urlLink.target = '_blank';
    urlLink.rel = 'noopener noreferrer';
    urlLink.textContent = displayUrl;
    urlLink.title = bookmark.url;

    top.append(header, urlLink);

    // Footer Section (Favorite toggle, Delete button, Timestamp badge)
    const footer = document.createElement('div');
    footer.className = 'bookmark-card__footer';

    const actions = document.createElement('div');
    actions.className = 'bookmark-card__actions';

    // Accessible Favorite Checkbox styled as Neo-Brutalist button
    const favLabel = document.createElement('label');
    favLabel.className = `fav-toggle${bookmark.isFavorite ? ' is-favorite' : ''}`;

    const favCheckbox = document.createElement('input');
    favCheckbox.type = 'checkbox';
    favCheckbox.className = 'sr-only';
    favCheckbox.checked = Boolean(bookmark.isFavorite);
    favCheckbox.setAttribute('aria-label', `Toggle favorite for ${bookmark.title}`);
    favCheckbox.addEventListener('change', () => handleToggleFavorite(bookmark.id, favCheckbox));

    const favStar = document.createElement('span');
    favStar.className = 'fav-star';
    favStar.setAttribute('aria-hidden', 'true');
    favStar.textContent = bookmark.isFavorite ? '★' : '☆';

    const favText = document.createElement('span');
    favText.textContent = 'FAVORITE';

    favLabel.append(favCheckbox, favStar, favText);

    // Delete Button
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn--delete';
    deleteBtn.textContent = 'DELETE ✕';
    deleteBtn.setAttribute('aria-label', `Delete ${bookmark.title}`);
    deleteBtn.addEventListener('click', () => handleDeleteBookmark(bookmark.id, deleteBtn));

    actions.append(favLabel, deleteBtn);

    const timestampBadge = document.createElement('span');
    timestampBadge.className = 'timestamp-badge';
    timestampBadge.textContent = formatAddedBadge(bookmark.createdAt);

    footer.append(actions, timestampBadge);
    card.append(top, footer);

    return card;
  }

  /**
   * Renders an empty-state card when the active filter has 0 bookmarks.
   * @returns {HTMLElement}
   */
  function createEmptyState() {
    const empty = document.createElement('div');
    empty.className = 'empty-state';

    const badge = document.createElement('span');
    badge.className = 'empty-state__badge';

    const title = document.createElement('h2');
    title.className = 'empty-state__title';

    const desc = document.createElement('p');
    desc.className = 'empty-state__desc';

    if (state.activeFilter === 'favorites') {
      badge.textContent = 'NO FAVORITES YET';
      title.textContent = 'STAR YOUR TOP LINKS';
      desc.textContent = 'Click ★ FAVORITE on any bookmark card to pin your essential resources here.';
    } else if (state.activeFilter === 'recent') {
      badge.textContent = 'NO RECENT LINKS';
      title.textContent = 'NOTHING ADDED IN THE LAST 7 DAYS';
      desc.textContent = 'Save a new link above and it will appear under Recent automatically.';
    } else {
      badge.textContent = 'EMPTY ARCHIVE';
      title.textContent = 'NO BOOKMARKS SAVED';
      desc.textContent = 'Use the form above to save your first developer link.';
    }

    empty.append(badge, title, desc);
    return empty;
  }

  /**
   * Renders the bookmarks grid and updates counts.
   */
  function render() {
    updateCountsAndTabs();
    bookmarksGrid.innerHTML = '';

    if (state.isLoading) {
      const loadingCard = document.createElement('div');
      loadingCard.className = 'empty-state';
      loadingCard.innerHTML = '<span class="empty-state__badge">LOADING</span><p class="empty-state__desc">Fetching saved bookmarks...</p>';
      bookmarksGrid.appendChild(loadingCard);
      return;
    }

    const visibleBookmarks = getFilteredBookmarks();
    if (visibleBookmarks.length === 0) {
      bookmarksGrid.appendChild(createEmptyState());
      return;
    }

    const fragment = document.createDocumentFragment();
    visibleBookmarks.forEach((bookmark) => {
      fragment.appendChild(createBookmarkCard(bookmark));
    });
    bookmarksGrid.appendChild(fragment);
  }

  /**
   * Fetches all bookmarks from the backend API.
   */
  async function loadBookmarks() {
    state.isLoading = true;
    render();
    try {
      const response = await fetch(API_BASE);
      if (!response.ok) {
        throw new Error('Failed to fetch bookmarks');
      }
      const data = await response.json();
      state.bookmarks = Array.isArray(data) ? data : [];
    } catch (error) {
      showToast('Could not load bookmarks from server.', 'error');
    } finally {
      state.isLoading = false;
      render();
    }
  }

  /**
   * Handles form submission to create a new bookmark.
   * @param {SubmitEvent} event
   */
  async function handleCreateBookmark(event) {
    event.preventDefault();
    setFormError('');

    const title = titleInput.value.trim();
    const rawUrl = urlInput.value.trim();

    if (!title) {
      setFormError('Please enter a bookmark title.');
      titleInput.focus();
      return;
    }

    const validUrl = normalizeClientUrl(rawUrl);
    if (!validUrl) {
      setFormError('Please enter a valid URL (e.g., https://github.com/txon/TXON_03).');
      urlInput.focus();
      return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = 'SAVING...';

    try {
      const response = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, url: rawUrl })
      });

      const data = await response.json();
      if (!response.ok) {
        setFormError(data.error || 'Could not save bookmark.');
        showToast(data.error || 'Failed to save bookmark.', 'error');
        return;
      }

      state.bookmarks.unshift(data);
      bookmarkForm.reset();
      if (state.activeFilter === 'favorites') {
        state.activeFilter = 'all';
      }
      render();
      showToast('Bookmark saved!', 'success');
    } catch (error) {
      setFormError('Server error while saving bookmark. Please try again.');
      showToast('Server error while saving bookmark.', 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = '+ SAVE LINK';
    }
  }

  /**
   * Toggles the favorite status of a bookmark via PATCH API.
   * @param {string} id
   * @param {HTMLInputElement} checkboxEl
   */
  async function handleToggleFavorite(id, checkboxEl) {
    checkboxEl.disabled = true;
    try {
      const response = await fetch(`${API_BASE}/${encodeURIComponent(id)}/favorite`, {
        method: 'PATCH'
      });
      const updated = await response.json();
      if (!response.ok) {
        throw new Error(updated.error || 'Failed to update favorite');
      }

      state.bookmarks = state.bookmarks.map((item) => (item.id === id ? updated : item));
      render();
      showToast(
        updated.isFavorite ? 'Added to favorites' : 'Removed from favorites',
        updated.isFavorite ? 'favorite' : 'success'
      );
    } catch (error) {
      checkboxEl.checked = !checkboxEl.checked;
      checkboxEl.disabled = false;
      showToast('Could not update favorite status.', 'error');
    }
  }

  /**
   * Deletes a bookmark via DELETE API.
   * @param {string} id
   * @param {HTMLButtonElement} deleteBtn
   */
  async function handleDeleteBookmark(id, deleteBtn) {
    deleteBtn.disabled = true;
    try {
      const response = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete bookmark');
      }

      state.bookmarks = state.bookmarks.filter((item) => item.id !== id);
      render();
      showToast('Bookmark deleted', 'delete');
    } catch (error) {
      deleteBtn.disabled = false;
      showToast('Could not delete bookmark.', 'error');
    }
  }

  // Event Listeners
  bookmarkForm.addEventListener('submit', handleCreateBookmark);

  [titleInput, urlInput].forEach((input) => {
    input.addEventListener('input', () => {
      if (!formError.hidden) setFormError('');
    });
  });

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const nextFilter = tab.dataset.filter;
      if (!nextFilter || nextFilter === state.activeFilter) return;
      state.activeFilter = nextFilter;
      render();
    });
  });

  // Initial Load
  loadBookmarks();
})();
