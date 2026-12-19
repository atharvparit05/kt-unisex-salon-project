
require("dotenv").config();

const bcrypt = require("bcrypt");
const pool = require("./db");
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function createAdmin() {
  try {
    const username = await new Promise(resolve =>
      rl.question("Enter admin username: ", resolve)
    );

    const password = await new Promise(resolve =>
      rl.question("Enter admin password: ", resolve)
    );

    if (!username.trim() || password.length < 10) {
      throw new Error("Username required and password must be at least 10 characters.");
    }

    const existing = await pool.query(
      "SELECT id FROM admin_users WHERE username = $1",
      [username.trim()]
    );

    if (existing.rows.length > 0) {
      throw new Error("This admin username already exists.");
    }

    const hash = await bcrypt.hash(password, 12);

    await pool.query(
      "INSERT INTO admin_users (username, password_hash) VALUES ($1, $2)",
      [username.trim(), hash]
    );

    console.log("Admin account created successfully!");

  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    rl.close();
    await pool.end();
  }
}

createAdmin();
