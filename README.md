# Carol Families; Automated Event Registration & Live Sorting Backend

A lightweight, zero-cost backend built with **Google Apps Script** and **Google Sheets** to automate attendee registration, balanced group sorting, and live spreadsheet reporting for a church Christmas Carol Service held at Obafemi Awolowo University, Ile-Ife.

## The Story

A few days before Communion Christian Centre's Christmas Carol Service (hosted at OAU), a friend reached out with a clean event registration page he had generated using Claude. The design was ready—attendees could enter their name, faculty, academic level, and gender, and get sorted into two balanced families (**NOEL** and **YESHUA**).

The only catch? Outside Claude's preview window, the page was completely disconnected. There was no database behind it, no live link to share, and the organizer tools were exposed to anyone who opened the page.

## How I Automated & Shipped It

Instead of setting up a heavy database that the church team wouldn't know how to maintain, I engineered a serverless workflow around **Google Sheets**:

- **Automated Spreadsheet Sync:** Built a custom Google Apps Script API so every submission writes directly to a live Google Sheet, giving organizers an instant, familiar dashboard on their phones.
- **Real-Time Balancing Under Concurrent Traffic:** When dozens of attendees register in the same minute, basic scripts miscalculate group ratios. I implemented server-side locking (`LockService`) so requests queue cleanly and both families stay evenly balanced by academic level and gender.
- **Duplicate Prevention:** Automatically blocks repeat registrations by checking both the user's browser ID and full name before assigning a family.
- **PIN-Protected Organizer Controls:** Secured the live family lists, one-click WhatsApp list exports, and chronological rebalance tools behind an organizer PIN.

## How to Run Your Own Copy

1. Create a new Google Sheet and open **Extensions > Apps Script**.
2. Paste the code from `Code.gs` and deploy it as a **Web App** (*Execute as: Me*, *Who has access: Anyone*).
3. Copy your Web App URL and paste it into `SHEET_API` inside `index.html`.
4. Upload `index.html` to any static host like Netlify, Cloudflare Pages, or whatever suits your needs.
