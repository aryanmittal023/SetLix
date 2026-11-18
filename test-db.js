
const db = require("./db");

async function testConnection() {
    try {
        const connection = await db.getConnection();

        console.log("MySQL Connected Successfully!");

        connection.release();
        await db.end();
    } catch (error) {
        console.error("MySQL Connection Failed:", error.message);
    }
}

testConnection();
