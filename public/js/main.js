/**
 * Reel Talk — Client-side interactivity
 * -----------------------------------------------------------
 * Demonstrates:
 *  - Fetching data from the server & rendering it dynamically
 *  - Interactive filter menu + live search (combined conditions)
 *  - Custom star-rating input widget (event handling)
 *  - Conditional content display ("no results" message)
 *  - Live character counter
 *  - Client-side form validation before POSTing to Node.js
 * -----------------------------------------------------------
 */

// Shared state
let allReviews = [];          // everything fetched from the DB
let activeFilter = 'all';     // current category filter
let searchTerm = '';          // current search text

const CATEGORY_LABELS = {
  movie: 'Movie',
  kdrama: 'K-Drama',
  mydrama: 'Malaysian Drama',
  series: 'Series'
};

// ============================================================
// 1. LOAD & RENDER REVIEWS (dynamic content from the database)
// ============================================================
async function loadReviews() {
  try {
    const res = await fetch('/api/reviews');
    const data = await res.json();
    if (data.success) {
      allReviews = data.reviews;
      renderReviews();
    }
  } catch (err) {
    document.getElementById('reviewCount').textContent =
      'Could not load reviews — is server.js running?';
  }
}

function buildStars(rating) {
  // control structure: loop building the star string
  let html = '';
  for (let i = 1; i <= 5; i++) {
    if (i <= rating) {
      html += '★';
    } else {
      html += '<span class="empty">★</span>';
    }
  }
  return html;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function renderReviews() {
  const grid = document.getElementById('reviewGrid');
  const noResults = document.getElementById('noResults');
  const countLabel = document.getElementById('reviewCount');

  // Combined filtering: category AND search must both match
  const visible = allReviews.filter(function (r) {
    const matchesCategory = (activeFilter === 'all') || (r.category === activeFilter);
    const matchesSearch = r.title.toLowerCase().includes(searchTerm);
    return matchesCategory && matchesSearch;
  });

  // remove old cards (keep the noResults element)
  grid.querySelectorAll('.review-card').forEach(function (card) { card.remove(); });

  // conditional content display
  if (visible.length === 0) {
    noResults.style.display = 'block';
    countLabel.textContent = '';
    return;
  }
  noResults.style.display = 'none';
  countLabel.textContent = 'Showing ' + visible.length + ' of ' + allReviews.length + ' reviews';

  visible.forEach(function (r) {
    const card = document.createElement('article');
    card.className = 'review-card';

    const badgeClass = (r.category === 'kdrama' || r.category === 'mydrama') ? 'cat-badge velvet' : 'cat-badge';

    card.innerHTML =
      '<span class="' + badgeClass + '">' + CATEGORY_LABELS[r.category] + '</span>' +
      '<h3>' + escapeHtml(r.title) + '</h3>' +
      '<div class="stars">' + buildStars(r.rating) + '</div>' +
      '<p class="text">' + escapeHtml(r.review_text) + '</p>' +
      '<div class="meta">Reviewed by <strong>' + escapeHtml(r.reviewer) + '</strong> · ' +
        new Date(r.created_at).toLocaleDateString() + '</div>';

    grid.insertBefore(card, noResults);
  });
}

// ============================================================
// 2. FILTER MENU (interactive menu)
// ============================================================
(function setupFilterMenu() {
  const buttons = document.querySelectorAll('.filter-btn');
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      buttons.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      renderReviews();
    });
  });
})();

// ============================================================
// 3. LIVE SEARCH (event handling, re-render on input)
// ============================================================
(function setupSearch() {
  const searchBox = document.getElementById('searchBox');
  searchBox.addEventListener('input', function () {
    searchTerm = searchBox.value.trim().toLowerCase();
    renderReviews();
  });
})();

// ============================================================
// 4. MOBILE NAV
// ============================================================
(function setupMobileMenu() {
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');
  menuToggle.addEventListener('click', function () {
    navLinks.classList.toggle('open');
  });
  navLinks.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () { navLinks.classList.remove('open'); });
  });
})();

// ============================================================
// 5. STAR-RATING INPUT WIDGET
// ============================================================
(function setupStarInput() {
  const starWrap = document.getElementById('starInput');
  const stars = starWrap.querySelectorAll('span');
  const ratingField = document.getElementById('rating');

  function paint(value) {
    stars.forEach(function (star) {
      const starValue = Number(star.dataset.value);
      if (starValue <= value) {
        star.classList.add('lit');
      } else {
        star.classList.remove('lit');
      }
    });
  }

  stars.forEach(function (star) {
    star.addEventListener('click', function () {
      ratingField.value = star.dataset.value;
      paint(Number(star.dataset.value));
      document.getElementById('row-rating').classList.remove('has-error');
    });
    // hover preview
    star.addEventListener('mouseenter', function () {
      paint(Number(star.dataset.value));
    });
  });

  // restore selected value when the mouse leaves the widget
  starWrap.addEventListener('mouseleave', function () {
    paint(Number(ratingField.value) || 0);
  });
})();

// ============================================================
// 6. CHARACTER COUNTER
// ============================================================
(function setupCharCounter() {
  const box = document.getElementById('reviewText');
  const counter = document.getElementById('charCount');
  box.addEventListener('input', function () {
    counter.textContent = box.value.length;
  });
})();

// ============================================================
// 7. FORM VALIDATION + SUBMISSION (fetch → Node.js → SQLite)
// ============================================================
(function setupReviewForm() {
  const form = document.getElementById('reviewForm');
  const statusBox = document.getElementById('formStatus');

  function setError(rowId, hasError) {
    document.getElementById(rowId).classList.toggle('has-error', hasError);
  }

  function validateTitle() {
    const val = document.getElementById('title').value.trim();
    const valid = val.length >= 2 && val.length <= 80;
    setError('row-title', !valid);
    return valid;
  }
  function validateCategory() {
    const valid = document.getElementById('category').value !== '';
    setError('row-category', !valid);
    return valid;
  }
  function validateRating() {
    const val = Number(document.getElementById('rating').value);
    const valid = val >= 1 && val <= 5;
    setError('row-rating', !valid);
    return valid;
  }
  function validateReviewer() {
    const val = document.getElementById('reviewer').value.trim();
    const valid = val.length >= 2 && val.length <= 40;
    setError('row-reviewer', !valid);
    return valid;
  }
  function validateText() {
    const val = document.getElementById('reviewText').value.trim();
    const valid = val.length >= 20 && val.length <= 1200;
    setError('row-reviewText', !valid);
    return valid;
  }

  // validate as the user leaves each field
  document.getElementById('title').addEventListener('blur', validateTitle);
  document.getElementById('category').addEventListener('change', validateCategory);
  document.getElementById('reviewer').addEventListener('blur', validateReviewer);
  document.getElementById('reviewText').addEventListener('blur', validateText);

  function showStatus(message, isSuccess) {
    statusBox.textContent = message;
    statusBox.className = isSuccess ? 'success' : 'error';
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();

    const checks = [
      validateTitle(),
      validateCategory(),
      validateRating(),
      validateReviewer(),
      validateText()
    ];

    if (!checks.every(function (c) { return c; })) {
      showStatus('Please fix the highlighted fields.', false);
      return;
    }

    const payload = {
      title: document.getElementById('title').value.trim(),
      category: document.getElementById('category').value,
      rating: document.getElementById('rating').value,
      reviewer: document.getElementById('reviewer').value.trim(),
      reviewText: document.getElementById('reviewText').value.trim()
    };

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await res.json();

      if (res.ok && result.success) {
        showStatus('Review published! Scroll up to see it in the grid. 🎬', true);
        form.reset();
        document.getElementById('rating').value = '';
        document.querySelectorAll('.star-input span').forEach(function (s) { s.classList.remove('lit'); });
        document.getElementById('charCount').textContent = '0';
        loadReviews(); // re-fetch so the new review appears instantly
      } else {
        showStatus((result.errors || ['Something went wrong.']).join(' '), false);
      }
    } catch (err) {
      showStatus('Could not reach the server. Is server.js running?', false);
    }
  });
})();

// initial load
loadReviews();
