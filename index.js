const express = require("express");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcrypt");
const app = express();
const PORT = 3000;
app.use(express.json());
// ==============================
// SQLITE DB
// ==============================
const db = new sqlite3.Database("./database.db");
// TABLES
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            food TEXT,
            price TEXT,
            location TEXT,
            status TEXT
        )
    `);
    db.run(`
        CREATE TABLE IF NOT EXISTS applications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            email TEXT,
            education TEXT
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            password TEXT
        )
    `);
});

// ==============================
// 🔐 BASIC ADMIN SECURITY (ADDED)
// ==============================
const ADMIN_KEY = "1234";

function checkAdmin(req, res, next) {
    if (req.headers["admin-key"] !== ADMIN_KEY) {
        return res.status(403).json({ message: "Forbidden" });
    }
    next();
}

// ==============================
// STATIC FILES
// ==============================
app.use(express.static(path.join(__dirname, "project"), { index: false }));

// ==============================
// PAGES
// ==============================
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "project", "login.html")));
app.get("/home", (req, res) => res.sendFile(path.join(__dirname, "project", "index.html")));
app.get("/menu", (req, res) => res.sendFile(path.join(__dirname, "project", "menu.html")));
app.get("/about", (req, res) => res.sendFile(path.join(__dirname, "project", "about.html")));
app.get("/careers", (req, res) => res.sendFile(path.join(__dirname, "project", "careers.html")));

// ==============================
// REGISTER
// ==============================
app.post("/register", async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.json({ success: false, message: "All fields required" });
    }

    if (password.length < 4) {
        return res.json({ success: false, message: "Weak password" });
    }

    const hash = await bcrypt.hash(password, 10);

    db.run(
        `INSERT INTO users (username, password) VALUES (?, ?)`,
        [username, hash],
        (err) => {
            if (err)
                return res.json({ success: false, message: "User already exists" });

            res.json({ success: true, message: "User created 🔐" });
        }
    );
});

// ==============================
// LOGIN
// ==============================
app.post("/api/login", (req, res) => {
    const { username, password } = req.body;

    db.get(
        `SELECT * FROM users WHERE username = ?`,
        [username],
        async (err, user) => {

            if (err) {
                return res.json({ success: false, message: "Server error" });
            }

            if (!user) {
                return res.json({ success: false, message: "Invalid credentials" });
            }

            const match = await bcrypt.compare(password, user.password);

            if (match) {
                return res.json({
                    success: true,
                    role: "admin",
                    message: "Login successful"
                });
            }

            res.json({ success: false, message: "Wrong password" });
        }
    );
});

// ==============================
// ORDER SYSTEM
// ==============================
app.post("/order", (req, res) => {
    const { name, food, price, location } = req.body;

    if (!name || !food || !price || !location) {
        return res.status(400).json({ message: "Missing fields" });
    }
    db.run(
        `INSERT INTO orders (name, food, price, location, status)
         VALUES (?, ?, ?, ?, ?)`,
        [name, food, price, location, "Preparing"],
        function (err) {
            if (err) return res.status(500).json(err);
            res.json({
                message: "Order saved 🍔",
                orderId: this.lastID
            });
        }
    );
});

// ==============================
// GET ORDERS (PROTECTED)
// ==============================
app.get("/allOrders", checkAdmin, (req, res) => {
    db.all(`SELECT * FROM orders`, [], (err, rows) => {
        if (err) return res.status(500).json(err);
        res.json(rows);
        elseif(phoneno)
    });
});

// ==============================
// UPDATE ORDER STATUS
// ==============================
app.put("/order/:id/status", checkAdmin, (req, res) => {
    const { status } = req.body;
    db.run(
        `UPDATE orders SET status = ? WHERE id = ?`,
        [status, req.params.id],
        function (err) {
            if (err) return res.status(500).json(err);

            res.json({
                message: "Status updated",
                updated: this.changes
            });
        }
    );
});

// ==============================
// JOB APPLICATIONS
// ==============================
app.post("/apply-job", (req, res) => {
    const { name, email, education } = req.body;

    db.run(
        `INSERT INTO applications (name, email, education)
         VALUES (?, ?, ?)`,
        [name, email, education],
        (err) => {
            if (err) return res.status(500).json(err);

            res.json({ message: "Application saved 💼" });
        }
    );
});

// ==============================
// GET APPLICATIONS (PROTECTED)
// ==============================
app.get("/allApplications", checkAdmin, (req, res) => {
    db.all(`SELECT * FROM applications`, [], (err, rows) => {
        if (err) return res.status(500).json(err);
        res.json(rows);
    });
});

// ==============================
// MENU
// ==============================
const foods = [
    { id: 1, name: "Zinger Burger", price: 899 },
    { id: 2, name: "Italian Pizza", price: 1499 },
    { id: 3, name: "Chicken Shawarma", price: 499 },
    { id: 4, name: "Beef Burger", price: 999 },
    { id: 5, name: "Chicken Nuggets", price: 650 },
    { id: 6, name: "Pasta Alfredo", price: 799 },
    { id: 7, name: "Chicken Burger Deluxe", price: 1050 },
    { id: 8, name: "BBQ Shawarma Wrap", price: 599 }
];

app.get("/api/menu", (req, res) => {
    res.json(foods);
});

// ==============================
// SERVER START
// ==============================
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});