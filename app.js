(function () {
  const posts = window.FARAED_POSTS || [];
  const postsGrid = document.getElementById('posts-grid');
  const emptyState = document.getElementById('empty-state');
  const searchInput = document.getElementById('search-input');
  const clearSearchBtn = document.getElementById('clear-search');
  const issueFilter = document.getElementById('issue-filter');
  const resultsCount = document.getElementById('results-count');
  const statsBadge = document.getElementById('stats-badge');

  // Modal elements
  const modal = document.getElementById('article-modal');
  const modalBackdrop = document.getElementById('modal-backdrop');
  const closeModalBtn = document.getElementById('close-modal');
  const modalIssue = document.getElementById('modal-issue');
  const modalTitle = document.getElementById('modal-title');
  const modalAuthor = document.getElementById('modal-author');
  const modalDate = document.getElementById('modal-date');
  const modalBody = document.getElementById('modal-body');
  const copyLinkBtn = document.getElementById('copy-link-btn');
  const copyFeedback = document.getElementById('copy-feedback');

  let activePostId = null;

  // Normalize Persian/Arabic characters for better search matching
  function normalizeText(str) {
    if (!str) return '';
    return str
      .replace(/ي/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/ة/g, 'ه')
      .replace(/[\u064B-\u065F]/g, '') // remove diacritics
      .trim();
  }

  const normalizedPosts = posts.map((p) => ({
    ...p,
    _title: normalizeText(p.title),
    _author: normalizeText(p.author),
    _content: normalizeText(p.content),
  }));

  // Initialize Fuse.js for fuzzy + partial search
  const fuse = new Fuse(normalizedPosts, {
    keys: [
      { name: '_title', weight: 0.5 },
      { name: '_author', weight: 0.3 },
      { name: '_content', weight: 0.2 },
    ],
    threshold: 0.4, // Allows similar/fuzzy matches
    ignoreLocation: true,
    minMatchCharLength: 2,
  });

  // Populate issues dropdown & stats
  const uniqueIssues = [...new Set(posts.map((p) => p.issue))];
  uniqueIssues.forEach((issue) => {
    const opt = document.createElement('option');
    opt.value = issue;
    opt.textContent = issue;
    issueFilter.appendChild(opt);
  });
  statsBadge.textContent = `${posts.length} نوشته در ${uniqueIssues.length} شماره`;

  function renderPosts() {
    const query = normalizeText(searchInput.value);
    const selectedIssue = issueFilter.value;

    clearSearchBtn.hidden = query.length === 0;

    let filtered = normalizedPosts;
    if (query.length > 0) {
      filtered = fuse.search(query).map((res) => res.item);
    }

    if (selectedIssue !== 'all') {
      filtered = filtered.filter((p) => p.issue === selectedIssue);
    }

    postsGrid.innerHTML = '';
    resultsCount.textContent = `نمایش ${filtered.length} نوشته`;

    if (filtered.length === 0) {
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;
    filtered.forEach((post) => {
      const card = document.createElement('div');
      card.className = 'post-card';
      card.innerHTML = `
        <span class="badge">${post.issue}</span>
        <h3 class="post-title">${post.title}</h3>
        <div class="post-author">${post.author}</div>
        <p class="post-excerpt">${post.content}</p>
        <span class="read-more">مطالعه کامل ←</span>
      `;
      card.addEventListener('click', () => openModal(post.id));
      postsGrid.appendChild(card);
    });
  }

  function openModal(id) {
    const post = posts.find((p) => p.id === id);
    if (!post) return;

    activePostId = id;
    modalIssue.textContent = post.issue;
    modalTitle.textContent = post.title;
    modalAuthor.textContent = post.author;
    modalDate.textContent = post.date ? `تاریخ انتشار: ${post.date}` : '';
    modalBody.textContent = post.content;
    copyFeedback.hidden = true;

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    history.replaceState(null, '', `#post-${id}`);
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
    activePostId = null;
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  // Event listeners
  searchInput.addEventListener('input', renderPosts);
  issueFilter.addEventListener('change', renderPosts);
  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    renderPosts();
    searchInput.focus();
  });

  closeModalBtn.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  copyLinkBtn.addEventListener('click', () => {
    const url = `${window.location.origin}${window.location.pathname}#post-${activePostId}`;
    navigator.clipboard.writeText(url).then(() => {
      copyFeedback.hidden = false;
      setTimeout(() => (copyFeedback.hidden = true), 2500);
    });
  });

  // Open post directly if URL has #post-ID
  function checkHash() {
    const hash = window.location.hash;
    if (hash.startsWith('#post-')) {
      const id = hash.replace('#post-', '');
      openModal(id);
    }
  }

  renderPosts();
  checkHash();
})();
