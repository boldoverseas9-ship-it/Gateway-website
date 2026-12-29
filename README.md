# Gateway Exports website

A plain website (HTML, CSS and JavaScript, built with Vite). No Framer needed.

## Run it on your computer

1. Install Node.js (LTS, version 22 or newer) from https://nodejs.org
2. Windows: double-click `START-WINDOWS.bat`. The first start needs the internet.

Or in a terminal, in this folder:

    npm install
    npm run dev

The site opens at http://localhost:5180 (or the next free number, shown in the window).
Opening `index.html` by double-clicking does not work: the site needs the small server above.

## Where things are

- `index.html`: all text and sections
- `src/style.css`: colours, sizes, layout
- `src/main.js`: the enquiry form (it does not send anywhere yet)
- `src/film/`: the scrolling film. Copy timing is in `index.html` as `data-key="from to"`, counted in shots
- `public/film`, `public/stills`, `public/brand`: film pictures, photos, logo
- `content/PAGES.md`: draft text for the other pages
- `docs/`: where each picture came from, and decisions so far

## Make the version for a web host

    npm run build

Upload everything inside the new `dist` folder to the top level of the domain.

## Before going live

- Connect the enquiry form to an email address
- Confirm the "How an order moves" steps, the supplier wording and Bharat Dal
- Keep the footer line saying the truck, port and people are illustrations
