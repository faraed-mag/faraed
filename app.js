(function () {
  const posts = window.FARAED_POSTS || [];
  const postsGrid = document.getElementById('posts-grid');
  const emptyState = document.getElementById('empty-state');
  const searchInput = document.getElementById('search-input');
  const clearSearchBtn = document.getElementById('clear-search');
  const resultsCount = document.getElementById('results-count');

  // Modal elements
  const modal = document.getElementById('article-modal');
  const modalBackdrop = document.getElementById('modal-backdrop');
  const closeModalBtn = document.getElementById('close-modal');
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

  function renderPosts() {
    const query = normalizeText(searchInput.value);

    clearSearchBtn.hidden = query.length === 0;

    let filtered = normalizedPosts;
    if (query.length > 0) {
      filtered = fuse.search(query).map((res) => res.item);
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

  // Issues Modal ("معرفی اجمالی شماره‌های فرائد")
  const issues = window.FARAED_ISSUES || [];
  const issuesModal = document.getElementById('issues-modal');
  const issuesBackdrop = document.getElementById('issues-modal-backdrop');
  const closeIssuesBtn = document.getElementById('close-issues-modal');
  const openIssuesBtn = document.getElementById('open-issues-btn');
  const openIssuesBannerBtn = document.getElementById('open-issues-banner-btn');
  const issuesBackBtn = document.getElementById('issues-back-btn');
  const issuesModalTitle = document.getElementById('issues-modal-title');
  const issuesListView = document.getElementById('issues-list-view');
  const issueDetailView = document.getElementById('issue-detail-view');

  function showIssuesList() {
    issuesModalTitle.textContent = 'معرفی اجمالی شماره‌های فرائد';
    issuesBackBtn.hidden = true;
    issueDetailView.hidden = true;
    issuesListView.hidden = false;
    issuesListView.innerHTML = '';

    issues.forEach((issue) => {
      const card = document.createElement('div');
      card.className = 'issue-card';
      card.innerHTML = `
        <img src="${issue.image}" alt="${issue.title}" class="issue-card-img" loading="lazy" />
        <div class="issue-card-body">
          <div class="issue-card-title">${issue.title}</div>
          <div class="issue-card-count">${issue.articles.length} نوشتار پژوهشی</div>
        </div>
      `;
      card.addEventListener('click', () => showIssueDetail(issue.number));
      issuesListView.appendChild(card);
    });
  }

  function showIssueDetail(issueNumber) {
    const issue = issues.find((i) => i.number === issueNumber);
    if (!issue) return;

    issuesModalTitle.textContent = issue.title;
    issuesBackBtn.hidden = false;
    issuesListView.hidden = true;
    issueDetailView.hidden = false;

    const articlesHtml = issue.articles
      .map(
        (art) => `
      <div class="issue-article-item">
        <div class="issue-article-question">🔹 ${art.question}</div>
        ${art.summary ? `<p class="issue-article-summary">${art.summary}</p>` : ''}
        <div class="issue-article-meta">
          <span class="issue-article-author">✍️ ${art.author}</span>
          <div class="issue-article-links">
            ${art.links
              .map(
                (lnk) =>
                  `<a href="${lnk.url}" target="_blank" rel="noopener noreferrer" class="issue-eitaa-link">🔗 ${lnk.label}</a>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `
      )
      .join('');

    const channelHtml = issue.channelUrl
      ? `<div style="text-align:center;"><a href="${issue.channelUrl}" target="_blank" rel="noopener noreferrer" class="issue-eitaa-link">🌐 کانال ایتای لوح پژوهشی فرائد</a></div>`
      : '';

    issueDetailView.innerHTML = `
      <div class="issue-detail-cover">
        <img src="${issue.image}" alt="${issue.title}" />
        <div>
          <a href="${issue.image}" target="_blank" rel="noopener noreferrer" class="issue-detail-cover-link">مشاهده تصویر در اندازه کامل ↗</a>
        </div>
      </div>
      <p class="issue-detail-subtitle">${issue.subtitle}</p>
      <div class="issue-articles-list">${articlesHtml}</div>
      ${channelHtml}
    `;
  }

  function openIssuesModal(issueNumber) {
    issuesModal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (issueNumber) {
      showIssueDetail(issueNumber);
    } else {
      showIssuesList();
    }
  }

  function closeIssuesModal() {
    issuesModal.hidden = true;
    document.body.style.overflow = '';
  }

  if (openIssuesBtn) openIssuesBtn.addEventListener('click', () => openIssuesModal());
  if (openIssuesBannerBtn) openIssuesBannerBtn.addEventListener('click', () => openIssuesModal());
  if (issuesBackBtn) issuesBackBtn.addEventListener('click', showIssuesList);
  if (closeIssuesBtn) closeIssuesBtn.addEventListener('click', closeIssuesModal);
  if (issuesBackdrop) issuesBackdrop.addEventListener('click', closeIssuesModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && issuesModal && !issuesModal.hidden) closeIssuesModal();
  });

  // Latest Issue ("تازه‌های نشر")
  const latestIssueSection = document.getElementById('latest-issue-section');
  if (latestIssueSection && issues.length > 0) {
    const latestIssue = issues[0];
    latestIssueSection.hidden = false;
    latestIssueSection.innerHTML = `
      <div class="latest-issue-header">
        <span class="latest-issue-badge">تازه‌های نشر</span>
        <h2 class="latest-issue-title">${latestIssue.title}</h2>
      </div>
      <div class="latest-issue-card" role="button" tabindex="0" aria-label="مشاهده معرفی ${latestIssue.title}">
        <div class="latest-issue-banner-wrap">
          <img src="${latestIssue.image}" alt="${latestIssue.title}" class="latest-issue-banner" />
        </div>
        <div class="latest-issue-info">
          <p class="latest-issue-subtitle">${latestIssue.subtitle}</p>
          <span class="latest-issue-cta">مشاهده معرفی و نوشتارها ←</span>
        </div>
      </div>
    `;
    const card = latestIssueSection.querySelector('.latest-issue-card');
    card.addEventListener('click', () => openIssuesModal(latestIssue.number));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openIssuesModal(latestIssue.number);
      }
    });
  }
})();
