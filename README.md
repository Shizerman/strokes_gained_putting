# Strokes Gained Putting Tracker

A personal web application for tracking and analyzing your putting performance using strokes gained methodology. Compare your performance against PGA Tour and scratch golfer benchmarks.

## Features

- 📊 Comprehensive strokes gained calculations
- 📈 Performance analytics by distance bins
- 🎯 Identify weaknesses in your putting game
- 📅 Multi-year tracking and year-over-year comparisons
- 🏌️ Post-round data entry optimized for desktop
- 💾 Local SQLite database - your data stays on your machine

## Prerequisites

- **Node.js 18+** - [Download here](https://nodejs.org/)
- Modern web browser (Chrome, Firefox, Safari, or Edge)

## Quick Start

### 1. Install Dependencies

From the root `putting-tracker` directory:

```bash
npm install
```

This will install dependencies for both frontend and backend.

### 2. Initialize Database

The database will be automatically created on first run, but you can initialize it manually:

```bash
cd backend
npm run init-db
cd ..
```

### 3. Start the Application

From the root directory:

```bash
npm start
```

This starts both the frontend (React) and backend (Express) servers concurrently.

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3001

### 4. Open in Browser

Navigate to `http://localhost:5173` in your web browser.

## Project Structure

```
putting-tracker/
├── README.md                   # This file
├── package.json               # Root package.json (runs both servers)
├── frontend/                  # React frontend
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/           # Main page components
│   │   ├── utils/           # Helper functions
│   │   ├── App.jsx          # Main app component
│   │   └── main.jsx         # App entry point
│   ├── package.json
│   ├── vite.config.js
│   └── index.html
└── backend/                   # Express backend
    ├── src/
    │   ├── server.js         # Main server file
    │   ├── db/              # Database setup and queries
    │   └── routes/          # API route handlers
    ├── data/
    │   ├── baselines/       # PGA and scratch baseline data
    │   └── putting-tracker.db  # SQLite database (created on first run)
    └── package.json
```

## Usage Guide

### Entering a Round

1. Click **"New Round"** from the dashboard
2. Enter the date and course name
3. For each hole (1-18):
   - Enter starting distance (use quick-select buttons or type)
   - Select Made/Missed
   - If missed, enter ending distance
   - Press Enter or click "Next Hole"
4. Save the round
5. View your updated statistics immediately

### Viewing Analytics

- **Dashboard:** Overall statistics and recent performance
- **Analytics > By Distance:** Performance breakdown by distance bins
- **Analytics > Trends:** Strokes gained over time
- **Analytics > Courses:** Performance by course

### Keyboard Shortcuts

- `Tab` - Navigate between fields
- `Enter` - Advance to next hole
- `←` `→` - Navigate between holes
- `Esc` - Cancel/go back

### Exporting Data

Click **"Export CSV"** from the dashboard to download all your round data.

## Database Backup

Your data is stored in: `backend/data/putting-tracker.db`

**To back up your data:**
1. Stop the application
2. Copy `backend/data/putting-tracker.db` to a safe location (Dropbox, Google Drive, external drive)
3. Restart the application

**To restore from backup:**
1. Stop the application
2. Replace `backend/data/putting-tracker.db` with your backup file
3. Restart the application

## Data Sources

- **PGA Tour Baseline:** Based on Mark Broadie's strokes gained research
- **Scratch Golfer Baseline:** Derived from USGA handicap data

Both baselines show expected strokes to hole out from various distances (1-90 feet).

## Troubleshooting

### Port Already in Use

If you see "Port 5173 already in use" or "Port 3001 already in use":

```bash
# Find and kill the process using the port
# On macOS/Linux:
lsof -ti:5173 | xargs kill
lsof -ti:3001 | xargs kill

# On Windows:
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

### Database Errors

If you encounter database errors:

```bash
# Delete and reinitialize the database
rm backend/data/putting-tracker.db
cd backend
npm run init-db
cd ..
npm start
```

### Cannot Find Module Errors

Make sure you've installed dependencies:

```bash
npm install
cd frontend && npm install && cd ..
cd backend && npm install && cd ..
```

## Development

### Running Frontend Only

```bash
cd frontend
npm run dev
```

### Running Backend Only

```bash
cd backend
npm run dev
```

### Running Both (Recommended)

From the root directory:

```bash
npm start
```

## Sample Data

The application includes sample rounds for testing. These will be visible when you first start the app. You can delete them from the "View Rounds" page.

## Future Enhancements

- Import rounds from CSV
- Automatic database backup
- Goals and progress tracking
- Dark mode
- Export analytics as PDF
- Mobile/on-course version (PWA)

## Support

This is a personal project for local use. For issues or questions, refer to the requirements document or modify the code to suit your needs.

## License

Personal use only. Feel free to modify for your own golf tracking needs.

---

**Happy Putting! 🏌️⛳**
