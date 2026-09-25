/* =========================================================
SETLIX AI CHATBOT JAVASCRIPT
========================================================= */

document.addEventListener("DOMContentLoaded", () => {


const aiButton = document.getElementById("setlixAiButton");
const aiChat = document.getElementById("setlixAiChat");

const closeButton = document.getElementById("setlixCloseChat");
const clearButton = document.getElementById("setlixClearChat");

const messagesContainer =
    document.getElementById("setlixAiMessages");

const input =
    document.getElementById("setlixAiInput");

const sendButton =
    document.getElementById("setlixAiSend");

const typingIndicator =
    document.getElementById("setlixTyping");

const quickQuestions =
    document.getElementById("setlixQuickQuestions");


/* =====================================================
   OPEN CHAT
   ===================================================== */

aiButton.addEventListener("click", () => {

    aiChat.classList.add("active");

    setTimeout(() => {
        input.focus();
    }, 300);

});


/* =====================================================
   CLOSE CHAT
   ===================================================== */

closeButton.addEventListener("click", () => {

    aiChat.classList.remove("active");

});


/* =====================================================
   CLEAR CHAT
   ===================================================== */

clearButton.addEventListener("click", () => {

    messagesContainer.innerHTML = `
        <div class="setlix-message ai-message">

            <div class="setlix-message-avatar">
                ✦
            </div>

            <div class="setlix-message-content">

                <div class="setlix-message-bubble">
                    Chat cleared! 👋
                    <br><br>
                    How can I help you with SetLix?
                </div>

                <span class="setlix-message-time">
                    Now
                </span>

            </div>

        </div>
    `;

});


/* =====================================================
   ADD MESSAGE
   ===================================================== */

function addMessage(message, type) {

    const wrapper =
        document.createElement("div");

    wrapper.className =
        `setlix-message ${type}-message`;

    const avatar =
        document.createElement("div");

    avatar.className =
        "setlix-message-avatar";

    avatar.textContent =
        type === "ai" ? "✦" : "👤";


    const content =
        document.createElement("div");

    content.className =
        "setlix-message-content";


    const bubble =
        document.createElement("div");

    bubble.className =
        "setlix-message-bubble";


    /*
     * Convert basic new lines to <br>
     * and safely escape HTML.
     */

    bubble.innerHTML =
        escapeHTML(message)
            .replace(/\n/g, "<br>");


    const time =
        document.createElement("span");

    time.className =
        "setlix-message-time";

    time.textContent =
        getCurrentTime();


    content.appendChild(bubble);
    content.appendChild(time);

    wrapper.appendChild(avatar);
    wrapper.appendChild(content);

    messagesContainer.appendChild(wrapper);

    scrollToBottom();

}


/* =====================================================
   ESCAPE HTML
   ===================================================== */

function escapeHTML(text) {

    const div =
        document.createElement("div");

    div.textContent =
        text;

    return div.innerHTML;

}


/* =====================================================
   TIME
   ===================================================== */

function getCurrentTime() {

    return new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });

}


/* =====================================================
   SCROLL
   ===================================================== */

function scrollToBottom() {

    messagesContainer.scrollTop =
        messagesContainer.scrollHeight;

}


/* =====================================================
   TYPING
   ===================================================== */

function showTyping() {

    typingIndicator.classList.add("active");

    scrollToBottom();

}


function hideTyping() {

    typingIndicator.classList.remove("active");

}


/* =====================================================
   SEND MESSAGE
   ===================================================== */

async function sendMessage(customMessage = null) {

    const message =
        customMessage || input.value.trim();


    if (!message) {
        return;
    }


    if (message.length > 1000) {

        addMessage(
            "Please keep your message under 1000 characters.",
            "ai"
        );

        return;
    }


    addMessage(message, "user");


    input.value = "";

    input.style.height = "42px";

    sendButton.disabled = true;

    showTyping();


    try {

        const response =
            await fetch("/api/chat", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    message: message
                })

            });


        const data =
            await response.json();


        hideTyping();


        if (!response.ok) {

            throw new Error(
                data.error ||
                "Something went wrong."
            );

        }


        addMessage(
            data.reply,
            "ai"
        );


    } catch (error) {

        hideTyping();

        console.error(
            "SetLix AI Error:",
            error
        );


        addMessage(
            "Sorry 😕 I couldn't connect to SetLix AI right now. Please check your server and try again.",
            "ai"
        );

    } finally {

        sendButton.disabled = false;

        input.focus();

    }

}


/* =====================================================
   SEND BUTTON
   ===================================================== */

sendButton.addEventListener(
    "click",
    () => sendMessage()
);


/* =====================================================
   ENTER TO SEND
   ===================================================== */

input.addEventListener("keydown", (event) => {

    if (
        event.key === "Enter" &&
        !event.shiftKey
    ) {

        event.preventDefault();

        sendMessage();

    }

});


/* =====================================================
   AUTO RESIZE TEXTAREA
   ===================================================== */

input.addEventListener("input", () => {

    input.style.height = "42px";

    input.style.height =
        Math.min(
            input.scrollHeight,
            100
        ) + "px";

});


/* =====================================================
   QUICK QUESTIONS
   ===================================================== */

quickQuestions
    .querySelectorAll("button")
    .forEach(button => {

        button.addEventListener("click", () => {

            const question =
                button.dataset.question;

            sendMessage(question);

        });

    });


});
