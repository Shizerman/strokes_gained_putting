# Setup Guide - Putting Tracker

This guide will help you set up the Putting Tracker application on your local machine.

## Step 1: Install Node.js

If you don't have Node.js installed:

1. Go to https://nodejs.org/
2. Download the LTS (Long Term Support) version
3. Run the installer
4. Verify installation by opening a terminal and running:
   ```bash
   node --version
   npm --version
   ```

## Step 2: Create the Project Structure

Create a folder called `putting-tracker` on your computer. Inside it, create this exact folder structure:

```
putting-tracker/
├── README.md
├── package.json
├── .gitignore
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── App.css
│       ├── index.css
│       ├── components/
│       ├── pages/
│       │   ├── Dashboard.jsx
│       │   ├── Dashboard.css
│       │   ├── EnterRound.jsx
│       │   ├── EnterRound.css
│       │   ├── ViewRounds.jsx
│       │   ├── ViewRounds.css
│       │   ├── Analytics.jsx
│       │   └── Analytics.css
│       └── utils/
└── backend/
    ├── package.json
    ├── src/
    │   ├── server.js
    │   ├── db/
    │   │   ├── database.js
    │   │   └── init.js
    │   └── routes/
    │       ├── rounds.js
    │       ├── putts.js
    │       ├── analytics.js
    │       ├── baselines.js
    │       └── export.js
    └── data/
        └── baselines/
            ├── pga_baseline.csv
            └── scratch_baseline.csv
```

## Step 3: Download Files

All files are available in the outputs panel. Download each file and place it in the corresponding location according to the structure above.

**Quick checklist:**
- [ ] Root files: README.md, package.json, .gitignore
- [ ] Frontend files: package.json, vite.config.js, index.html
- [ ] Frontend src: main.jsx, App.jsx, App.css, index.css
- [ ] Frontend pages: Dashboard.jsx, Dashboard.css, EnterRound.jsx, EnterRound.css, ViewRounds.jsx, ViewRounds.css, Analytics.jsx, Analytics.css
- [ ] Backend files: package.json, server.js
- [ ] Backend db: database.js, init.js
- [ ] Backend routes: rounds.js, putts.js, analytics.js, baselines.js, export.js
- [ ] Backend baselines: pga_baseline.csv, scratch_baseline.csv

## Step 4: Install Dependencies

Open a terminal in the `putting-tracker` folder and run:

```bash
npm install
```

This will install dependencies for both frontend and backend.

If you prefer to do it manually:

```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..

# Install backend dependencies
cd backend
npm install
cd ..
```

## Step 5: Initialize the Database

Run the database initialization script:

```bash
npm run init-db
```

Or manually:

```bash
cd backend
npm run init-db
cd ..
```

This creates the SQLite database and loads the baseline data and sample rounds.

## Step 6: Start the Application

From the root `putting-tracker` directory:

```bash
npm start
```

This starts both the frontend and backend servers:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

## Step 7: Open in Browser

Navigate to http://localhost:5173 in your web browser.

You should see the Putting Tracker dashboard with some sample rounds already loaded!

## Troubleshooting

### "Cannot find module" errors

Make sure you've installed all dependencies:
```bash
npm install
cd frontend && npm install && cd ..
cd backend && npm install && cd ..
```

### Port already in use

If ports 5173 or 3001 are already in use:

**macOS/Linux:**
```bash
lsof -ti:5173 | xargs kill
lsof -ti:3001 | xargs kill
```

**Windows:**
```bash
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

### Database errors

Delete and reinitialize:
```bash
rm backend/data/putting-tracker.db
npm run init-db
```

### Files in wrong locations

Double-check the folder structure matches exactly. Common mistakes:
- Putting .jsx files in wrong folders
- Missing the `src` folders
- Baseline CSVs not in `backend/data/baselines/`

## Next Steps

1. Explore the sample data
2. Delete sample rounds if desired
3. Enter your first real round!
4. Set up regular backups of `backend/data/putting-tracker.db`

## Backup Your Data

Your putting data is in one file: `backend/data/putting-tracker.db`

To back up:
1. Stop the application (Ctrl+C in terminal)
2. Copy `backend/data/putting-tracker.db` to a safe location
3. Restart the application

Consider setting up automatic backups to Dropbox, Google Drive, or iCloud.

## Getting Help

If you run into issues:
1. Check this guide's troubleshooting section
2. Verify all files are in the correct locations
3. Check the terminal for error messages
4. Make sure Node.js version is 18 or higher

---

Happy tracking! 🏌️⛳
