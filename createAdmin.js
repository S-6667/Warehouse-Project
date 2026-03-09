require("dotenv").config();
const bcrypt = require("bcrypt");
const db = require("./db");

const username = "admin";
const password = "admin123";

async function createAdmin() {
    try {
        const hash = await bcrypt.hash(password, 10);

        db.query(
            "INSERT INTO users (username, password) VALUES (?, ?)",
            [username, hash],
            (err) => {
                if (err) {
                    console.log("Error:", err);
                } else {
                    console.log("Admin created successfully ✅");
                }
                process.exit();
            }
        );

    } catch (err) {
        console.log(err);
        process.exit();
    }
}

createAdmin();