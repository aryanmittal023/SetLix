
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const OpenAI = require("openai");
const db = require("./db");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const openai = process.env.OPENAI_API_KEY
    ? new OpenAI({
        apiKey: process.env.OPENAI_API_KEY
    })
    : null;

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "SetLix Backend is running"
    });
});

app.get("/api/db-test", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.json({
            success: true,
            message: "MySQL Connected Successfully"
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            error: "Database connection failed"
        });
    }
});

app.get("/api/friends", async (req, res) => {
    try {
        const [friends] = await db.query(
            "SELECT id, name FROM members ORDER BY id ASC"
        );

        res.json({
            success: true,
            friends
        });
    } catch (error) {
        console.error("Get Friends Error:", error.message);
        res.status(500).json({
            success: false,
            error: "Unable to fetch friends"
        });
    }
});

app.post("/api/friends", async (req, res) => {
    try {
        const { name } = req.body;

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                error: "Friend name is required"
            });
        }

        const [result] = await db.query(
            "INSERT INTO members (name) VALUES (?)",
            [name.trim()]
        );

        res.status(201).json({
            success: true,
            message: "Friend added successfully",
            friend: {
                id: result.insertId,
                name: name.trim()
            }
        });
    } catch (error) {
        console.error("Add Friend Error:", error.message);
        res.status(500).json({
            success: false,
            error: "Unable to add friend"
        });
    }
});

app.delete("/api/friends/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                success: false,
                error: "Invalid friend ID"
            });
        }

        const [result] = await db.query(
            "DELETE FROM members WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                error: "Friend not found"
            });
        }

        res.json({
            success: true,
            message: "Friend deleted successfully"
        });
    } catch (error) {
        console.error("Delete Friend Error:", error.message);
        res.status(409).json({
            success: false,
            error: "Friend is linked to existing expenses or settlements and cannot be deleted."
        });
    }
});

// GET ALL EXPENSES

app.get("/api/expenses", async (req, res) => {
    try {
        const [expenses] = await db.query(`
            SELECT
                e.id,
                e.name,
                e.amount,
                e.category,
                e.paid_by AS paidBy,
                m.name AS paidByName,
                e.created_at AS createdAt
            FROM expenses e
            JOIN members m ON e.paid_by = m.id
            ORDER BY e.id DESC
        `);

        const [splits] = await db.query(`
            SELECT
                es.expense_id AS expenseId,
                m.id AS memberId,
                m.name AS memberName
            FROM expense_splits es
            JOIN members m ON es.member_id = m.id
        `);

        const formattedExpenses = expenses.map(expense => ({
            ...expense,
            splitBetween: splits
                .filter(split => split.expenseId === expense.id)
                .map(split => ({
                    id: split.memberId,
                    name: split.memberName
                }))
        }));

        res.json({
            success: true,
            expenses: formattedExpenses
        });

    } catch (error) {
        console.error("Get Expenses Error:", error.message);

        res.status(500).json({
            success: false,
            error: "Unable to fetch expenses"
        });
    }
});

// ADD EXPENSE

app.post("/api/expenses", async (req, res) => {
    const connection = await db.getConnection();

    try {
        const {
            name,
            amount,
            category,
            paidBy,
            splitBetween
        } = req.body;

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                error: "Expense name is required"
            });
        }

        if (
            amount === undefined ||
            amount === null ||
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0
        ) {
            return res.status(400).json({
                success: false,
                error: "Enter a valid expense amount"
            });
        }

        if (!Number.isInteger(Number(paidBy)) || Number(paidBy) <= 0) {
            return res.status(400).json({
                success: false,
                error: "Valid paidBy member ID is required"
            });
        }

        if (
            !Array.isArray(splitBetween) ||
            splitBetween.length === 0 ||
            !splitBetween.every(id => Number.isInteger(Number(id)) && Number(id) > 0)
        ) {
            return res.status(400).json({
                success: false,
                error: "Select at least one valid member for splitting"
            });
        }

        const memberIds = [...new Set(splitBetween.map(Number))];
        const payerId = Number(paidBy);

        if (memberIds.length !== splitBetween.length) {
            return res.status(400).json({
                success: false,
                error: "Duplicate members are not allowed"
            });
        }

        await connection.beginTransaction();

        const allMemberIds = [...new Set([...memberIds, payerId])];
        const placeholders = allMemberIds.map(() => "?").join(",");

        const [members] = await connection.query(
            `SELECT id FROM members WHERE id IN (${placeholders})`,
            allMemberIds
        );

        if (members.length !== allMemberIds.length) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                error: "One or more selected members do not exist"
            });
        }

        const [result] = await connection.query(
            `INSERT INTO expenses
            (name, amount, category, paid_by)
            VALUES (?, ?, ?, ?)`,
            [
                name.trim(),
                Number(amount),
                category || null,
                payerId
            ]
        );

        const expenseId = result.insertId;

        const splitValues = memberIds.map(memberId => [
            expenseId,
            memberId
        ]);

        await connection.query(
            `INSERT INTO expense_splits
            (expense_id, member_id)
            VALUES ?`,
            [splitValues]
        );

        await connection.commit();

        res.status(201).json({
            success: true,
            message: "Expense added successfully",
            expense: {
                id: expenseId,
                name: name.trim(),
                amount: Number(amount),
                category: category || null,
                paidBy: payerId,
                splitBetween: memberIds
            }
        });

    } catch (error) {
        await connection.rollback();

        console.error("Add Expense Error:", error.message);

        res.status(500).json({
            success: false,
            error: "Unable to add expense"
        });

    } finally {
        connection.release();
    }
});

// DELETE EXPENSE

app.delete("/api/expenses/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id)) {
            return res.status(400).json({
                success: false,
                error: "Invalid expense ID"
            });
        }

        const [result] = await db.query(
            "DELETE FROM expenses WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                error: "Expense not found"
            });
        }

        res.json({
            success: true,
            message: "Expense deleted successfully"
        });

    } catch (error) {
        console.error("Delete Expense Error:", error.message);

        res.status(500).json({
            success: false,
            error: "Unable to delete expense"
        });
    }
});

// AI CHAT

app.post("/api/chat", async (req, res) => {
    try {
        if (!openai) {
            return res.status(503).json({
                success: false,
                error: "AI service is not configured"
            });
        }

        const { message } = req.body;

        if (
            typeof message !== "string" ||
            message.trim().length === 0
        ) {
            return res.status(400).json({
                success: false,
                error: "Please enter a valid message"
            });
        }

        if (message.length > 1000) {
            return res.status(400).json({
                success: false,
                error: "Message is too long"
            });
        }

        const response = await openai.responses.create({
            model: "gpt-5.6-luna",
            instructions: `
You are SetLix AI, the helpful assistant inside the SetLix expense-splitting application.

Help users with:
- SetLix features
- Expense splitting
- Group expenses
- Trip expense management
- Basic calculations

Be friendly, concise and easy to understand.

Do not pretend to access actual user expenses or account data unless provided.
Do not ask for passwords or API keys.
Keep responses suitable for a general audience.
`,
            input: message
        });

        res.json({
            success: true,
            reply: response.output_text ||
                "Sorry, I couldn't generate a response."
        });

    } catch (error) {
        console.error("AI Error:", error.message);

        res.status(500).json({
            success: false,
            error: "Unable to connect to SetLix AI"
        });
    }
});

// START SERVER

app.listen(PORT, "127.0.0.1", () => {
    console.log(`SetLix Backend running at http://127.0.0.1:${PORT}`);
});
