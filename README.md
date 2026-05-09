# Your Portfolio — Setup Guide

## File structure
```
portfolio/
├── index.html              ← Landing page (main)
├── css/
│   └── style.css
├── js/
│   ├── orbit.js            ← Floating media animation
│   ├── strings.js          ← Hand-drawn string lines
│   ├── domain.js           ← Scatter layout + lazy video
│   └── contact.js          ← Contact form behavior
├── pages/
│   ├── videography.html
│   ├── design.html
│   ├── photography.html
│   ├── film.html
│   └── contact.html       ← New inquiry form page
├── google-apps-script/
│   └── contact-form.gs    ← Google Sheets / email endpoint sample
└── images/                 ← Create this folder, add your photos/design images
```

## Contact form integration
A static site cannot save form submissions by itself. This project now includes `pages/contact.html` and `js/contact.js` to collect inquiries and send them to an external endpoint.

### How to connect to Google Sheets
1. Create a new Google Sheet.
2. Open Google Apps Script and create a new project.
3. Paste the contents of `google-apps-script/contact-form.gs` into the script editor.
4. Replace `SPREADSHEET_ID` with your sheet ID.
5. Replace `RECIPIENT_EMAIL` with your real email.
6. Deploy the script as a web app, accessible by "Anyone, even anonymous".
7. Copy the deployed web app URL and paste it into `js/contact.js` as the `endpoint` value.

### What this gives you
- submissions saved to Google Sheets
- each form entry emailed to your inbox
- a styled contact page matching the portfolio aesthetic

## Deploying to Netlify (free, recommended)

1. Push this folder to a GitHub repo
2. Go to netlify.com → "Add new site" → "Import an existing project"
3. Connect GitHub → select your repo → Deploy
4. Done. Custom domain: Site settings → Domain management

## Swapping placeholders

### Your photo (landing page)
In `index.html`, find:
```html
<!-- <img src="images/your-photo.jpg" alt="Your Name"> -->
```
1. Add your photo to the `images/` folder
2. Uncomment that line, remove the `.photo-placeholder` div

### Your name + tagline
In `index.html`:
```html
<h1 class="hero-name">Your Name</h1>
<em>making things that feel human —</em>
<span class="tagline-scribble">stories, frames & ideas</span>
```
Replace with your name and a line that feels true to you.

### YouTube videos (orbit background)
In `index.html`, find each `data-vid="PASTE_VIDEO_ID_1"` and replace with your actual YouTube video ID.
The ID is the part after `?v=` in the YouTube URL.
Example: `https://youtube.com/watch?v=dQw4w9WgXcQ` → ID is `dQw4w9WgXcQ`

### YouTube videos (domain pages)
In each domain page (`videography.html`, `film.html`), find:
```html
data-src="https://www.youtube.com/embed/PASTE_VIDEO_ID?autoplay=1..."
```
Swap `PASTE_VIDEO_ID` with your video ID.

### Images (design + photography pages)
1. Add images to the `images/` folder
2. In the HTML, find `<img src="" alt="...">` and swap `src` with `../images/your-filename.jpg`

### Work card info
Each `<div class="work-card">` has:
```html
<div class="work-card-title">Reel Title Here</div>
<div class="work-card-meta">2024 · edit reel</div>
```
Update these with your actual titles and dates.

### Film credits
In `film.html`, update the credits table with the real names from your production.

### Colors
Each domain page has a CSS variable at the top:
```css
:root { --domain-accent: var(--video); }
```
The four accent colors are defined in `style.css`:
```css
--video:  #c0392b;   /* red */
--design: #1a6b4a;   /* forest green */
--photo:  #1d4e89;   /* navy blue */
--film:   #6c3483;   /* purple */
```
Change these hex values to change any domain's color.

## Adding more work to "See everything"
Each domain page has a `<div class="moodboard">` section.
Copy an existing `<div class="scatter-item">` block and paste it in.
Change `data-w` and `data-h` to vary the sizes — this creates the chaotic scatter feel.
For photos: uncomment the `<img>` tag and add your image path.
For videos: set `data-vid` to your YouTube ID.

## Sharing individual pages
Each page works as a standalone portfolio link:
- Main: `yourname.netlify.app`
- Video: `yourname.netlify.app/pages/videography.html`
- Design: `yourname.netlify.app/pages/design.html`
- Photo: `yourname.netlify.app/pages/photography.html`
- Film: `yourname.netlify.app/pages/film.html`
