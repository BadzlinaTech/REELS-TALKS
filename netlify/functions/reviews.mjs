/**
 * Reel Talk — Server-side function (Netlify Functions, Node.js)
 * -----------------------------------------------------------
 * Handles the /api/reviews route:
 *   GET  /api/reviews  -> returns every review as JSON
 *   POST /api/reviews  -> validates the form data, then saves it
 *
 * Data is stored in Netlify Blobs, Netlify's built-in data store.
 * Each review is saved as its own JSON record (key = "review-<id>"),
 * so the store works like a simple database table.
 * -----------------------------------------------------------
 */

import { getStore } from '@netlify/blobs';

const VALID_CATEGORIES = ['movie', 'kdrama', 'mydrama', 'series'];

// Sample reviews added the first time the store is empty
const SEED_REVIEWS = [
  {
    title: 'Midnight Train to Ipoh', category: 'mydrama', rating: 4, reviewer: 'Ara',
    review_text: 'A slow-burn local drama that rewards patience. The lead performance carries the quieter episodes, and the final two episodes hit hard. Worth the watch if you like character-driven stories.'
  },
  {
    title: "The Clockmaker's Daughter", category: 'movie', rating: 5, reviewer: 'Ara',
    review_text: 'Beautifully shot with a script that trusts the audience. The pacing dips slightly in the middle act, but the payoff is one of the best endings this year.'
  },
  {
    title: 'Seoul Static', category: 'kdrama', rating: 3, reviewer: 'Ara',
    review_text: 'Great chemistry between the leads, but the side plots feel padded. Watch it for the main storyline; skip-friendly if a subplot starts dragging.'
  },
  {
    title: 'Orbit Nine', category: 'series', rating: 4, reviewer: 'Ara',
    review_text: 'A sci-fi series that spends its budget wisely — the tension comes from the writing, not the effects. Episode five alone justifies the season.'
  }
];

// ---------------------------------------------------------
// SERVER-SIDE VALIDATION (never trust the browser)
// ---------------------------------------------------------
export function validateReview(data) {
  const errors = [];
  const title = typeof data.title === 'string' ? data.title.trim() : '';
  const reviewer = typeof data.reviewer === 'string' ? data.reviewer.trim() : '';
  const text = typeof data.reviewText === 'string' ? data.reviewText.trim() : '';
  const rating = Number(data.rating);

  if (title.length < 2 || title.length > 80) {
    errors.push('Title must be 2–80 characters.');
  }
  if (!VALID_CATEGORIES.includes(data.category)) {
    errors.push('Please choose a valid category.');
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.push('Rating must be a whole number from 1 to 5.');
  }
  if (reviewer.length < 2 || reviewer.length > 40) {
    errors.push('Reviewer name must be 2–40 characters.');
  }
  if (text.length < 20) {
    errors.push('Review must be at least 20 characters — give readers something useful!');
  }
  if (text.length > 1200) {
    errors.push('Review is too long (max 1200 characters).');
  }
  return errors;
}

// ---------------------------------------------------------
// DATA ACCESS HELPERS
// ---------------------------------------------------------
function openStore() {
  // strong consistency: a new review shows up straight away
  return getStore({ name: 'reviews', consistency: 'strong' });
}

function makeId() {
  // time-based id, so newer reviews sort higher
  return Date.now() * 1000 + Math.floor(Math.random() * 1000);
}

async function saveReview(store, review) {
  const record = {
    id: makeId(),
    title: review.title.trim(),
    category: review.category,
    rating: Number(review.rating),
    reviewer: review.reviewer.trim(),
    review_text: review.review_text.trim(),
    created_at: new Date().toISOString()
  };
  await store.setJSON('review-' + record.id, record);
  return record;
}

async function getAllReviews(store) {
  const { blobs } = await store.list({ prefix: 'review-' });

  // first visit ever: add the sample reviews
  if (blobs.length === 0) {
    const seeded = [];
    for (const r of SEED_REVIEWS) {
      seeded.push(await saveReview(store, r));
    }
    return seeded.sort((a, b) => b.id - a.id);
  }

  const reviews = await Promise.all(
    blobs.map((b) => store.get(b.key, { type: 'json' }))
  );
  return reviews.filter(Boolean).sort((a, b) => b.id - a.id);
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}

// ---------------------------------------------------------
// REQUEST HANDLER
// ---------------------------------------------------------
export default async (req) => {
  const store = openStore();

  if (req.method === 'GET') {
    try {
      const reviews = await getAllReviews(store);
      return json(200, { success: true, reviews });
    } catch (err) {
      return json(500, { success: false, errors: ['Could not load reviews.'] });
    }
  }

  if (req.method === 'POST') {
    let data;
    try {
      data = await req.json();
    } catch {
      return json(400, { success: false, errors: ['Invalid JSON.'] });
    }

    const errors = validateReview(data || {});
    if (errors.length > 0) {
      return json(400, { success: false, errors });
    }

    try {
      const saved = await saveReview(store, {
        title: data.title,
        category: data.category,
        rating: data.rating,
        reviewer: data.reviewer,
        review_text: data.reviewText
      });
      return json(201, { success: true, id: saved.id, message: 'Review published!' });
    } catch (err) {
      return json(500, { success: false, errors: ['Could not save the review.'] });
    }
  }

  return json(405, { success: false, errors: ['Method not allowed.'] });
};

// Serve this function at /api/reviews (same URL the front-end already uses)
export const config = {
  path: '/api/reviews'
};
