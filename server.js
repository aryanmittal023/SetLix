const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const OpenAI = require("openai");

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;

// =========================================================
// MIDDLEWARE
// =========================================================

app.use(
    cors({
        origin: true
    })
);

app.use(express.json());

// =========================================================
// OPENAI CLIENT
// =========================================================

if (!process.env.OPENAI_API_KEY) {
    console.error("OPENAI_API_KEY is missing in .env");
    process.exit(1);
}

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

// =========================================================
// BASIC ROUTE
// =========================================================

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "SetLix AI Backend is running"
    });
});

// =========================================================
// AI CHAT ROUTE
// =========================================================

app.post("/api/chat", async (req, res) => {

    try {

        const { message } = req.body;

        // VALIDATION

        if (!message) {
            return res.status(400).json({
                error: "Message is required."
            });
        }

        if (
            typeof message !== "string" ||
            message.trim().length === 0
        ) {
            return res.status(400).json({
                error: "Please enter a valid message."
            });
        }

        if (message.length > 1000) {
            return res.status(400).json({
                error: "Message is too long. Maximum 1000 characters."
            });
        }

        // AI REQUEST

        const response = await openai.responses.create({

            model: "gpt-5.6-luna",

            instructions: `
You are SetLix AI, the helpful assistant inside the SetLix expense-splitting web application.

Your job is to help users with:

- SetLix features
- Expense splitting
- Group expenses
- Trip expense management
- Basic calculations
- General questions related to money splitting

Be friendly, concise and easy to understand.

If a user asks about SetLix, explain that SetLix is an expense-splitting application for friends and groups.

Do not pretend that you can see the user's actual SetLix expenses, friends, balances or account data unless that data is explicitly provided in the conversation.

For calculations, show the calculation clearly.

Do not ask for passwords, API keys or other sensitive information.

Keep responses suitable for a general audience.
`,

            input: message

        });

        // GET AI RESPONSE

        const reply =
            response.output_text ||
            "Sorry, I couldn't generate a response.";

        // SEND RESPONSE

        res.json({
            success: true,
            reply: reply
        });

    } catch (error) {

        console.error("SetLix AI Error:", error);

        res.status(500).json({
            success: false,
            error: "Unable to connect to SetLix AI right now."
        });

    }

});

// =========================================================
// START SERVER
// =========================================================

app.listen(PORT, () => {

    console.log(`
SETLIX AI SERVER

Server: http://localhost:${PORT}
Status: Running
`);

});