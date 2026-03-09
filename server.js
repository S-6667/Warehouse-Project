const express = require("express");
const cors = require("cors");
const session = require("express-session");
const bcrypt = require("bcrypt");
require("dotenv").config();

const db = require("./db");

const app = express();

app.use(cors({
    origin: "http://localhost:5000",
    credentials: true
}));
app.use(express.json());

app.use(session({
    secret: "warehouse_secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,      // MUST be false on localhost
        sameSite: "lax"
    }
}));

// ================= AUTH CHECK =================
function checkAuth(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    next();
}

// ================= LOGIN ROUTES =================

// Show login page manually
app.get("/login.html", (req, res) => {
    res.sendFile(__dirname + "/public/login.html");
});

// Dashboard page for authenticated users
app.get("/dashboard.html", (req, res) => {
    if (!req.session.user) {
        return res.redirect("/");
    }
    res.sendFile(__dirname + "/public/dashboard.html");
});

// Root route decides where to go
app.get("/", (req, res) => {
    if (!req.session.user) {
        // Unauthenticated: show landing page
        return res.sendFile(__dirname + "/public/index.html");
    }
    // Authenticated: show dashboard
    return res.sendFile(__dirname + "/public/dashboard.html");
});

// Login API
app.post("/login", (req, res) => {

    const { username, password } = req.body;

    db.query(
        "SELECT * FROM users WHERE username = ?",
        [username],
        async (err, results) => {

            if (err || results.length === 0)
                return res.status(401).json({ error: "Invalid" });

            const user = results[0];

            const match = await bcrypt.compare(password, user.password);

            if (!match)
                return res.status(401).json({ error: "Invalid" });

            req.session.user = user.id;

            res.json({ message: "Login success" });
        }
    );
});

// Logout
app.post("/logout", (req, res) => {
    req.session.destroy(() => {
        res.json({ message: "Logged out" });
    });
});

app.get("/logout", (req, res) => {
    req.session.destroy(() => {
        res.redirect("/");
    });
});

// ================= STATIC FILES =================
app.use(express.static("public"));

// ================= PRODUCTS =================

// Add Product (Protected)
app.post("/add-product", checkAuth, (req, res) => {

    const { name, price } = req.body;

    if (!name || !price)
        return res.status(400).json({ error: "All fields required" });

    db.query(
        "INSERT INTO products (name, price) VALUES (?, ?)",
        [name, price],
        (err) => {
            if (err) {
                console.log("Insert error:", err);
                return res.status(500).json(err);
            }
            res.json({ message: "Product added successfully" });
        }
    );
});

// Get ALL products
app.get("/products", (req, res) => {

    db.query("SELECT * FROM products", (err, results) => {
        if (err) return res.status(500).json(err);
        res.json(results);
    });

});


// ================= STOCK =================

// Add Stock (Protected)
app.post("/add-stock", checkAuth, (req, res) => {

    const { product_id, quantity, location } = req.body;

    if (!product_id || !quantity || !location)
        return res.status(400).json({ error: "All fields required" });

    db.query(
        "INSERT INTO stocks (product_id, quantity, location) VALUES (?, ?, ?)",
        [product_id, quantity, location],
        (err) => {
            if (err) {
                console.log("Stock insert error:", err);
                return res.status(500).json(err);
            }
            res.json({ message: "Stock added successfully" });
        }
    );
});

// Get Stocks
app.get("/stocks", (req, res) => {

    const sql = `
        SELECT 
            stocks.id,
            products.name,
            products.price,
            stocks.quantity,
            stocks.location
        FROM stocks
        JOIN products ON stocks.product_id = products.id
    `;

    db.query(sql, (err, results) => {
        if (err) return res.status(500).json(err);
        res.json(results);
    });

});

// Update Stock (Protected)
app.put("/update-stock/:id", checkAuth, (req, res) => {

    console.log("BODY:", req.body);
    console.log("PARAMS:", req.params);

    const { quantity, location } = req.body;

    // If both quantity and location are provided
    if (quantity && location) {
        db.query(
            "UPDATE stocks SET quantity = ?, location = ? WHERE id = ?",
            [quantity, location, req.params.id],
            (err) => {
                if (err) return res.status(500).json(err);
                res.json({ message: "Stock updated successfully" });
            }
        );
    }
    // If only quantity is provided
    else if (quantity && !location) {
        db.query(
            "UPDATE stocks SET quantity = ? WHERE id = ?",
            [quantity, req.params.id],
            (err) => {
                if (err) return res.status(500).json(err);
                res.json({ message: "Stock updated successfully" });
            }
        );
    }
    // If only location is provided
    else if (!quantity && location) {
        db.query(
            "UPDATE stocks SET location = ? WHERE id = ?",
            [location, req.params.id],
            (err) => {
                if (err) return res.status(500).json(err);
                res.json({ message: "Stock updated successfully" });
            }
        );
    }
});

// Delete Stock (Protected)
app.delete("/delete-stock/:id", checkAuth, (req, res) => {

    db.query(
        "DELETE FROM stocks WHERE id = ?",
        [req.params.id],
        (err) => {
            if (err) return res.status(500).json(err);
            res.json({ message: "Stock deleted successfully" });
        }
    );
});

// Search
app.get("/search", (req, res) => {

    const term = `%${req.query.q}%`;

    const sql = `
        SELECT 
            stocks.id,
            products.name,
            products.price,
            stocks.quantity,
            stocks.location
        FROM stocks
        JOIN products ON stocks.product_id = products.id
        WHERE products.name LIKE ?
        OR stocks.location LIKE ?
    `;

    db.query(sql, [term, term], (err, results) => {
        if (err) return res.status(500).json(err);
        res.json(results);
    });
});

app.listen(5000, () => {
    console.log("Server running on http://localhost:5000");
});