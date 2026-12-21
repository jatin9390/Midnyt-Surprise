# Midnyt Surprise

An animated birthday surprise built with React and Vite. The experience runs entirely in the browser and does not require a backend or database.

## Features

- Animated birthday greeting, balloons, confetti, and an interactive letter.
- Static letter content and photo memories in `frontend/src/data/content.js`.
- An Admin page at `/admin` for editing recipient details, message text, and photos.
- Drafts can be saved in this browser's local storage and previewed locally. Drafts are not published or emailed.

## Local Development

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite. Run `npm run lint` and `npm run build` from `frontend` to check the application.
