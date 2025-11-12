// SQLite database setup for DisasterAlert
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'data', 'disaster.db');
const db = new sqlite3.Database(dbPath);

// Create tables if not exist
const initDb = () => {
    db.run(`CREATE TABLE IF NOT EXISTS alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT,
        severity TEXT,
        location TEXT,
        time TEXT,
        description TEXT,
        actions TEXT
    )`);
    db.run(`CREATE TABLE IF NOT EXISTS help_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        location TEXT,
        emergencyType TEXT,
        description TEXT,
        peopleAffected INTEGER,
        time TEXT
    )`);
    db.run(`CREATE TABLE IF NOT EXISTS contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        email TEXT,
        subject TEXT,
        message TEXT,
        time TEXT
    )`);
};

module.exports = { db, initDb };
