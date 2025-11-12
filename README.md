# DisasterAlert — Complete Backend Setup

## What the Backend Provides

- **GET /api/alerts** — returns the list of active disaster alerts
- **POST /api/help** — accepts emergency help requests and saves them to `data/helpRequests.json`
- **POST /api/contact** — accepts contact messages and saves them to `data/contacts.json`
- **Serves all static files** — index.html, CSS, JS from the same server on http://localhost:3000
- **CORS enabled** — allows requests from Live Server (127.0.0.1:5500) and other local ports

## How to Run (Windows PowerShell)

### Step 1: Install dependencies
```powershell
cd 'c:\Users\91890\OneDrive\Desktop\diaster'
npm.cmd install
```

### Step 2: Start the backend
```powershell
npm.cmd start
```
or
```powershell
node server.js
```

The server will output: **"Server running on http://localhost:3000"**

### Step 3: Open in browser and test
- Visit **http://localhost:3000** in your browser
- Fill out the "Emergency Help Request" form and submit
- Check the **data/helpRequests.json** file — your submission should appear there
- Fill out the "Contact Us" form and submit
- Check the **data/contacts.json** file — your submission should appear there

## Troubleshooting

**If "Submission failed. Please try again later.":**
1. Verify the backend is running (`npm.cmd start`)
2. Make sure you're accessing via **http://localhost:3000** (not Live Server's 127.0.0.1:5500)
3. Check the browser console (F12) for any error messages
4. Verify data files exist: `data/helpRequests.json` and `data/contacts.json`

**If you get "File cannot be loaded because running scripts is disabled":**
- Use `npm.cmd install` and `npm.cmd start` instead of `npm`
- Or use cmd.exe instead of PowerShell

## Production Notes
- This backend is intentionally minimal for local development/demo use only
- For production: add input validation, authentication, HTTPS, rate-limiting, and a real database
- Store sensitive data securely (API keys, database credentials, etc.)

## Reminder 
- if any issues or any changes feel free to contact

##📧 Contact

Created by Srujan S S https://www.linkedin.com/in/srujan-ss-9b7a1b336/
https://www.instagram.com/srujan_s_shetty29/

