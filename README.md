# Your portfolio site

Plain HTML, CSS and JavaScript. No build step, no dependencies.

## Replace the placeholders
- `Your Name` in index.html, impressum.html and games/canal-drift/index.html
- `hello@example.com` (index.html, impressum.html)
- Fill in the Impressum with your real name and address before going live.

## Add a project
Open `main.js` and add an entry to the `projects` list at the top:
{ title: "My game", text: "One sentence about it.", meta: "In development", art: "plain", size: "w-3" }
Sizes in one row should add up to 6 (w-4 + w-2, or w-3 + w-3).

## Add a web game
1. Make a folder: games/my-game/ with an index.html inside (Unity WebGL builds work too: copy the whole build folder there).
2. Add an entry to the `games` list in main.js with url: "games/my-game/".

## Put it online (Cloudflare Pages, free)
1. Create a free account at dash.cloudflare.com.
2. Workers & Pages → Create → Pages → "Upload assets" (direct upload).
3. Drag this whole folder in. You get a free address like your-name.pages.dev.
4. Optional: connect your own domain under "Custom domains".
To update the site later, upload the folder again as a new deployment.

## No Google Fonts (optional, privacy)
Download Cormorant Garamond and Work Sans from fonts.google.com, put them in a fonts/ folder, and replace the <link> font tags with @font-face rules in styles.css.
