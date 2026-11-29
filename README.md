# Reel Talk — Movie & Drama Review Hub (Netlify version)

A movie and drama review website with:

1. **JavaScript interactivity** (`public/js/main.js`) — reviews loaded from the
   server and drawn on the page, category filter menu, live search, star-rating
   widget, character counter, mobile menu. Uses functions, loops, if/else and
   event listeners.
2. **Form validation & dynamic features** — every field is checked as you type
   and again on submit, with inline error messages; a "no results" message shows
   when a filter or search matches nothing.
3. **Server-side scripting + database** (`netlify/functions/reviews.mjs`) — a
   Node.js serverless function on Netlify that validates the form again on the
   server and saves each review to **Netlify Blobs**, Netlify's built-in data
   store (each review is one JSON record, like a row in a table).

## Folder structure

```
Reels Talk - Movie & KDrama Review Hubs/
├── netlify.toml                 Netlify settings (where the site and functions are)
├── package.json                 lists the one dependency: @netlify/blobs
├── .gitignore
├── README.md
├── netlify/
│   └── functions/
│       └── reviews.mjs          server-side code: GET + POST /api/reviews
└── public/
    ├── index.html               the page
    ├── css/style.css            styling
    └── js/main.js               all the JavaScript interactivity
```

## Publish it on Netlify (recommended: through GitHub)

> Netlify Drop (dragging a folder onto the Netlify page) is **not** enough for
> this project: it uploads the page but does not install the server-side
> function's dependency, so the review form would not save anything. Use one of
> the two ways below.

### Option A — GitHub + Netlify (no terminal needed)

1. Create a free account on **github.com** if you don't have one.
2. Click **New repository**, name it `reels-talk` (GitHub names can't have spaces or &), keep it Public, click **Create repository**.
3. On the new repo page click **uploading an existing file**, then drag in
   **everything inside** the `Reels Talk - Movie & KDrama Review Hubs` folder (the `netlify` and
   `public` folders, `netlify.toml`, `package.json`, `.gitignore`, `README.md`).
   Click **Commit changes**.
4. Go to **app.netlify.com** and sign up with your GitHub account.
5. Click **Add new project → Import an existing project → GitHub**, and pick `reels-talk`.
6. Netlify reads `netlify.toml` by itself — leave the build settings as they
   are and click **Deploy**.
7. After about a minute you get a link like `https://something.netlify.app`.
   Open it: the 4 sample reviews load, and new reviews you publish are saved.

To rename the link: **Project configuration → Change project name**.

Every time you change a file on GitHub, Netlify republishes automatically.

### Option B — Netlify CLI (terminal)

Needs Node.js installed.

```bash
cd "Reels Talk - Movie & KDrama Review Hubs"
npm install
npx netlify-cli@27.18.0 login
npx netlify-cli@27.18.0 deploy --prod
```

Answer the prompts: create a new project and accept `public` as the publish
directory. The command prints your live link at the end.

## Run it on your own computer (optional)

```bash
npm install
npm run dev
```

Opens at http://localhost:8888. Locally, Netlify uses a separate test store, so
reviews you add there do not appear on the live site.
