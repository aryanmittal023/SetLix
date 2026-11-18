
"use strict";

const API_BASE = "http://127.0.0.1:5000/api";

const DEFAULT_DATA = {
    members: [],
    expenses: [],
    settlements: []
};

let appData = loadData();
let apiConnected = false;

let expenseModal;
let friendModal;

let expenseForm;
let friendForm;

let expenseList;
let friendsGrid;

let settlementList;

let splitMembers;
let paidBy;

let emptyExpenses;
let noSettlement;


/* STORAGE */

function loadData() {
    try {
        const saved = localStorage.getItem("setlixData");

        if (!saved) {
            return {
                members: [],
                expenses: [],
                settlements: []
            };
        }

        const parsed = JSON.parse(saved);

        return {
            members: Array.isArray(parsed.members) ? parsed.members : [],
            expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
            settlements: Array.isArray(parsed.settlements) ? parsed.settlements : []
        };

    } catch (error) {
        console.error("SetLix load error:", error);
        return {
            members: [],
            expenses: [],
            settlements: []
        };
    }
}


function saveData() {
    try {
        localStorage.setItem("setlixData", JSON.stringify(appData));
    } catch (error) {
        console.error("SetLix save error:", error);
    }
}


/* API HELPERS */

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(API_BASE + endpoint, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    let data;

    try {
        data = await response.json();
    } catch (error) {
        throw new Error("Invalid server response.");
    }

    if (!response.ok || data.success === false) {
        throw new Error(data.error || "Something went wrong.");
    }

    return data;
}


async function loadDatabaseData() {
    try {
        await apiRequest("/db-test");

        let friendsData = await apiRequest("/friends");

        let friends = friendsData.friends || [];

        const aryanExists = friends.some(
            member => member.name.trim().toLowerCase() === "aryan"
        );

        if (!aryanExists) {
            await apiRequest("/friends", {
                method: "POST",
                body: JSON.stringify({
                    name: "Aryan"
                })
            });

            friendsData = await apiRequest("/friends");
            friends = friendsData.friends || [];
        }

        const expensesData = await apiRequest("/expenses");

        appData.members = friends;

        appData.expenses = (expensesData.expenses || []).map(expense => ({
            ...expense,
            id: Number(expense.id),
            amount: Number(expense.amount),
            paidBy: Number(expense.paidBy),
            splitBetween: Array.isArray(expense.splitBetween)
                ? expense.splitBetween.map(member =>
                    typeof member === "object"
                        ? Number(member.id)
                        : Number(member)
                )
                : []
        }));

        const validMemberIds = new Set(
            appData.members.map(member => Number(member.id))
        );

        appData.settlements = appData.settlements.filter(settlement =>
            validMemberIds.has(Number(settlement.from)) &&
            validMemberIds.has(Number(settlement.to))
        );

        apiConnected = true;

        saveData();
        renderAll();

        console.log("SetLix MySQL data loaded successfully.");

    } catch (error) {
        apiConnected = false;

        console.error("Database Sync Error:", error.message);

        renderAll();

        alert(
            "Unable to connect to SetLix database.\n\n" +
            "Please make sure your Node.js server is running."
        );
    }
}


/* INITIALIZE DOM */

function initializeDOM() {
    expenseModal = document.getElementById("expenseModal");
    friendModal = document.getElementById("friendModal");

    expenseForm = document.getElementById("expenseForm");
    friendForm = document.getElementById("friendForm");

    expenseList = document.getElementById("expenseList");
    friendsGrid = document.getElementById("friendsGrid");

    settlementList = document.getElementById("settlementList");

    splitMembers = document.getElementById("splitMembers");
    paidBy = document.getElementById("paidBy");

    emptyExpenses = document.getElementById("emptyExpenses");
    noSettlement = document.getElementById("noSettlement");

    setupNavigation();
    setupModalEvents();
    setupForms();

    renderAll();

    loadDatabaseData();
}


/* MOBILE MENU */

function toggleMenu() {
    const navLinks = document.getElementById("navLinks");

    if (!navLinks) return;

    navLinks.classList.toggle("active");
}


function setupNavigation() {
    const links = document.querySelectorAll("#navLinks a");

    links.forEach(link => {
        link.addEventListener("click", () => {
            const navLinks = document.getElementById("navLinks");

            if (navLinks) {
                navLinks.classList.remove("active");
            }
        });
    });
}


/* EXPENSE MODAL */

function openExpenseModal() {
    if (!expenseModal) return;

    updateExpensePeople();

    expenseModal.classList.add("active");
    document.body.style.overflow = "hidden";

    setTimeout(() => {
        const input = document.getElementById("expenseName");

        if (input) input.focus();
    }, 150);
}


function closeExpenseModal() {
    if (!expenseModal) return;

    expenseModal.classList.remove("active");
    document.body.style.overflow = "";
}


/* FRIEND MODAL */

function openFriendModal() {
    if (!friendModal) return;

    friendModal.classList.add("active");
    document.body.style.overflow = "hidden";

    setTimeout(() => {
        const input = document.getElementById("friendName");

        if (input) input.focus();
    }, 150);
}


function closeFriendModal() {
    if (!friendModal) return;

    friendModal.classList.remove("active");
    document.body.style.overflow = "";
}


/* MODAL EVENTS */

function setupModalEvents() {
    if (expenseModal) {
        expenseModal.addEventListener("click", event => {
            if (event.target === expenseModal) {
                closeExpenseModal();
            }
        });
    }

    if (friendModal) {
        friendModal.addEventListener("click", event => {
            if (event.target === friendModal) {
                closeFriendModal();
            }
        });
    }

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeExpenseModal();
            closeFriendModal();
        }
    });
}


/* FORM EVENTS */

function setupForms() {
    if (friendForm) {
        friendForm.addEventListener("submit", handleAddFriend);
    }

    if (expenseForm) {
        expenseForm.addEventListener("submit", handleAddExpense);
    }
}


/* FRIENDS */

function renderFriends() {
    if (!friendsGrid) return;

    friendsGrid.innerHTML = "";

    if (appData.members.length === 0) {
        friendsGrid.innerHTML =
            '<div class="empty-state"><p>No friends added yet.</p></div>';
        return;
    }

    appData.members.forEach(member => {
        const balance = calculateBalance(member.id);

        let balanceClass = "neutral";
        let balanceText = "Settled";

        if (balance > 0.01) {
            balanceClass = "positive";
            balanceText = "Gets ₹" + formatMoney(balance);
        } else if (balance < -0.01) {
            balanceClass = "negative";
            balanceText = "Owes ₹" + formatMoney(Math.abs(balance));
        }

        const card = document.createElement("div");
        card.className = "friend-card";

        const firstLetter = member.name.charAt(0).toUpperCase();

        card.innerHTML =
            '<div class="avatar">' +
                escapeHTML(firstLetter) +
            '</div>' +

            '<h3>' +
                escapeHTML(member.name) +
            '</h3>' +

            '<p>Group Member</p>' +

            '<span class="balance ' + balanceClass + '">' +
                balanceText +
            '</span>';

        friendsGrid.appendChild(card);
    });
}


/* ADD FRIEND */

async function handleAddFriend(event) {
    event.preventDefault();

    const input = document.getElementById("friendName");

    if (!input) {
        alert("Friend name input not found.");
        return;
    }

    const name = input.value.trim();

    if (!name) {
        alert("Please enter friend's name.");
        return;
    }

    if (name.length < 2) {
        alert("Friend name must contain at least 2 characters.");
        return;
    }

    const exists = appData.members.some(member =>
        member.name.trim().toLowerCase() === name.toLowerCase()
    );

    if (exists) {
        alert("This friend is already added.");
        return;
    }

    if (!apiConnected) {
        alert("Database is not connected. Please restart your server.");
        return;
    }

    try {
        const data = await apiRequest("/friends", {
            method: "POST",
            body: JSON.stringify({ name })
        });

        appData.members.push(data.friend);

        saveData();
        renderAll();

        friendForm.reset();
        closeFriendModal();

    } catch (error) {
        console.error("Add Friend Error:", error.message);
        alert(error.message);
    }
}


/* UPDATE EXPENSE PEOPLE */

function updateExpensePeople() {
    if (!paidBy || !splitMembers) return;

    paidBy.innerHTML = "";
    splitMembers.innerHTML = "";

    appData.members.forEach(member => {
        const option = document.createElement("option");

        option.value = member.id;
        option.textContent = member.name;

        paidBy.appendChild(option);

        const box = document.createElement("div");
        box.className = "split-member";

        const label = document.createElement("label");

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.className = "split-checkbox";
        checkbox.value = member.id;
        checkbox.checked = true;

        const span = document.createElement("span");
        span.textContent = member.name;

        label.appendChild(checkbox);
        label.appendChild(span);

        box.appendChild(label);
        splitMembers.appendChild(box);
    });
}


/* ADD EXPENSE */

async function handleAddExpense(event) {
    event.preventDefault();

    const nameInput = document.getElementById("expenseName");
    const amountInput = document.getElementById("expenseAmount");
    const categoryInput = document.getElementById("expenseCategory");

    if (!nameInput || !amountInput || !categoryInput || !paidBy) {
        alert("Expense form elements not found.");
        return;
    }

    const name = nameInput.value.trim();
    const amount = Number(amountInput.value);
    const category = categoryInput.value || "other";
    const payerId = Number(paidBy.value);

    const selectedPeople = Array.from(
        document.querySelectorAll(".split-checkbox:checked")
    ).map(checkbox => Number(checkbox.value));

    if (!name) {
        alert("Please enter expense name.");
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid amount.");
        return;
    }

    if (!payerId) {
        alert("Please select who paid.");
        return;
    }

    if (selectedPeople.length === 0) {
        alert("Select at least one person.");
        return;
    }

    if (!apiConnected) {
        alert("Database is not connected. Please restart your server.");
        return;
    }

    try {
        const data = await apiRequest("/expenses", {
            method: "POST",
            body: JSON.stringify({
                name,
                amount,
                category,
                paidBy: payerId,
                splitBetween: selectedPeople
            })
        });

        const expense = {
            ...data.expense,
            id: Number(data.expense.id),
            amount: Number(data.expense.amount),
            paidBy: Number(data.expense.paidBy),
            splitBetween: selectedPeople,
            createdAt: new Date().toISOString()
        };

        appData.expenses.unshift(expense);
        appData.settlements = [];

        saveData();
        renderAll();

        expenseForm.reset();
        updateExpensePeople();
        closeExpenseModal();

        const expensesSection = document.getElementById("expenses");

        if (expensesSection) {
            setTimeout(() => {
                expensesSection.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }, 200);
        }

    } catch (error) {
        console.error("Add Expense Error:", error.message);
        alert(error.message);
    }
}


/* CATEGORY ICON */

function getCategoryIcon(category) {
    const icons = {
        food: "🍕",
        travel: "🚗",
        hotel: "🏨",
        shopping: "🛍️",
        other: "💳"
    };

    return icons[String(category).toLowerCase()] || icons.other;
}


/* RENDER EXPENSES */

function renderExpenses() {
    if (!expenseList) return;

    expenseList.innerHTML = "";

    if (appData.expenses.length === 0) {
        if (emptyExpenses) {
            emptyExpenses.style.display = "block";
        }
        return;
    }

    if (emptyExpenses) {
        emptyExpenses.style.display = "none";
    }

    appData.expenses.forEach(expense => {
        const payer = getMember(expense.paidBy);

        const people = Array.isArray(expense.splitBetween)
            ? expense.splitBetween
            : [];

        const peopleCount = people.length;

        const share = peopleCount > 0
            ? Number(expense.amount) / peopleCount
            : 0;

        const card = document.createElement("div");
        card.className = "expense-card";

        card.innerHTML =
            '<div class="expense-left">' +

                '<div class="expense-icon">' +
                    getCategoryIcon(expense.category) +
                '</div>' +

                '<div>' +

                    '<h3>' +
                        escapeHTML(expense.name) +
                    '</h3>' +

                    '<p>' +
                        'Paid by ' +
                        '<strong>' +
                            escapeHTML(payer.name) +
                        '</strong>' +
                        ' • Split between ' +
                        peopleCount +
                        ' people' +
                    '</p>' +

                '</div>' +

            '</div>' +

            '<div class="expense-right">' +

                '<strong>₹' +
                    formatMoney(expense.amount) +
                '</strong>' +

                '<span>₹' +
                    formatMoney(share) +
                    ' / person' +
                '</span>' +

                '<button type="button" class="delete-expense" title="Delete expense">' +
                    '🗑' +
                '</button>' +

            '</div>';

        const deleteButton = card.querySelector(".delete-expense");

        deleteButton.addEventListener("click", () => {
            deleteExpense(expense.id);
        });

        expenseList.appendChild(card);
    });
}


/* DELETE EXPENSE */

async function deleteExpense(id) {
    const confirmed = confirm("Delete this expense?");

    if (!confirmed) return;

    if (!apiConnected) {
        alert("Database is not connected.");
        return;
    }

    try {
        await apiRequest("/expenses/" + encodeURIComponent(id), {
            method: "DELETE"
        });

        appData.expenses = appData.expenses.filter(
            expense => Number(expense.id) !== Number(id)
        );

        appData.settlements = [];

        saveData();
        renderAll();

    } catch (error) {
        console.error("Delete Expense Error:", error.message);
        alert(error.message);
    }
}


/* BALANCE */

function calculateBalance(memberId) {
    let balance = 0;

    appData.expenses.forEach(expense => {
        const people = Array.isArray(expense.splitBetween)
            ? expense.splitBetween
            : [];

        if (Number(expense.paidBy) === Number(memberId)) {
            balance += Number(expense.amount) || 0;
        }

        if (people.some(id => Number(id) === Number(memberId))) {
            if (people.length > 0) {
                balance -=
                    (Number(expense.amount) || 0) / people.length;
            }
        }
    });

    appData.settlements.forEach(settlement => {
        if (Number(settlement.from) === Number(memberId)) {
            balance += Number(settlement.amount) || 0;
        }

        if (Number(settlement.to) === Number(memberId)) {
            balance -= Number(settlement.amount) || 0;
        }
    });

    return balance;
}


/* CALCULATE SETTLEMENTS */

function calculateSettlements() {
    const balances = appData.members.map(member => ({
        id: member.id,
        name: member.name,
        balance: calculateBalance(member.id)
    }));

    const debtors = balances
        .filter(person => person.balance < -0.01)
        .map(person => ({
            id: person.id,
            name: person.name,
            balance: Math.abs(person.balance)
        }));

    const creditors = balances
        .filter(person => person.balance > 0.01)
        .map(person => ({
            id: person.id,
            name: person.name,
            balance: person.balance
        }));

    const settlements = [];

    let debtorIndex = 0;
    let creditorIndex = 0;

    while (
        debtorIndex < debtors.length &&
        creditorIndex < creditors.length
    ) {
        const debtor = debtors[debtorIndex];
        const creditor = creditors[creditorIndex];

        const amount = Math.min(
            debtor.balance,
            creditor.balance
        );

        if (amount > 0.01) {
            settlements.push({
                from: debtor.id,
                to: creditor.id,
                amount: Math.round(amount * 100) / 100
            });
        }

        debtor.balance -= amount;
        creditor.balance -= amount;

        if (debtor.balance <= 0.01) {
            debtorIndex++;
        }

        if (creditor.balance <= 0.01) {
            creditorIndex++;
        }
    }

    return settlements;
}


/* RENDER SETTLEMENTS */

function renderSettlements() {
    if (!settlementList) return;

    settlementList.innerHTML = "";

    const settlements = calculateSettlements();

    if (settlements.length === 0) {
        if (noSettlement) {
            noSettlement.style.display = "block";
        }
        return;
    }

    if (noSettlement) {
        noSettlement.style.display = "none";
    }

    settlements.forEach(payment => {
        const from = getMember(payment.from);
        const to = getMember(payment.to);

        const box = document.createElement("div");
        box.className = "settlement-payment";

        box.innerHTML =
            '<div class="payment-info">' +

                '<strong>' +
                    escapeHTML(from.name) +
                '</strong>' +

                '<span class="payment-arrow">→</span>' +

                '<strong>' +
                    escapeHTML(to.name) +
                '</strong>' +

                '<span>₹' +
                    formatMoney(payment.amount) +
                '</span>' +

            '</div>' +

            '<button type="button" class="settle-btn">Settle</button>';

        box.querySelector(".settle-btn").addEventListener("click", () => {
            settlePayment(
                payment.from,
                payment.to,
                payment.amount
            );
        });

        settlementList.appendChild(box);
    });
}


/* SETTLE PAYMENT */

function settlePayment(from, to, amount) {
    const payer = getMember(from);
    const receiver = getMember(to);

    if (!payer || !receiver) return;

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
        return;
    }

    const confirmed = confirm(
        payer.name +
        " paid ₹" +
        formatMoney(paymentAmount) +
        " to " +
        receiver.name +
        "?"
    );

    if (!confirmed) return;

    appData.settlements.push({
        id: Date.now(),
        from: Number(from),
        to: Number(to),
        amount: paymentAmount
    });

    saveData();
    renderAll();
}


/* DASHBOARD */

function updateDashboard() {
    const total = appData.expenses.reduce(
        (sum, expense) => sum + (Number(expense.amount) || 0),
        0
    );

    const memberCount = appData.members.length;

    const average = memberCount > 0
        ? total / memberCount
        : 0;

    const settled = appData.settlements.reduce(
        (sum, settlement) => sum + (Number(settlement.amount) || 0),
        0
    );

    const totalExpense = document.getElementById("totalExpense");
    const heroTotal = document.getElementById("heroTotal");
    const memberCountElement = document.getElementById("memberCount");
    const heroMembers = document.getElementById("heroMembers");
    const yourShare = document.getElementById("yourShare");
    const heroShare = document.getElementById("heroShare");
    const settledAmount = document.getElementById("settledAmount");
    const expenseCount = document.getElementById("expenseCount");

    if (totalExpense) {
        totalExpense.textContent = "₹" + formatMoney(total);
    }

    if (heroTotal) {
        heroTotal.textContent = "₹" + formatMoney(total);
    }

    if (memberCountElement) {
        memberCountElement.textContent = memberCount;
    }

    if (heroMembers) {
        heroMembers.textContent = memberCount;
    }

    if (yourShare) {
        yourShare.textContent = "₹" + formatMoney(calculateYourShare());
    }

    if (heroShare) {
        heroShare.textContent = "₹" + formatMoney(average);
    }

    if (settledAmount) {
        settledAmount.textContent = "₹" + formatMoney(settled);
    }

    if (expenseCount) {
        expenseCount.textContent = appData.expenses.length;
    }

    renderChart();
}


/* YOUR SHARE */

function calculateYourShare() {
    const you = appData.members.find(
        member => member.name.trim().toLowerCase() === "aryan"
    );

    if (!you) return 0;

    let share = 0;

    appData.expenses.forEach(expense => {
        const people = Array.isArray(expense.splitBetween)
            ? expense.splitBetween
            : [];

        if (people.some(id => Number(id) === Number(you.id))) {
            if (people.length > 0) {
                share +=
                    (Number(expense.amount) || 0) / people.length;
            }
        }
    });

    return share;
}


/* CHART */

function renderChart() {
    const chart = document.getElementById("chart");

    if (!chart) return;

    chart.innerHTML = "";

    if (appData.expenses.length === 0) {
        const heights = [35, 55, 42, 70, 48, 62, 38];

        heights.forEach(height => {
            const bar = document.createElement("div");

            bar.className = "bar";
            bar.style.height = height + "%";

            chart.appendChild(bar);
        });

        return;
    }

    const recent = appData.expenses.slice(0, 7).reverse();

    const amounts = recent.map(
        expense => Number(expense.amount) || 0
    );

    const max = Math.max(...amounts, 1);

    recent.forEach(expense => {
        const bar = document.createElement("div");

        bar.className = "bar";

        const amount = Number(expense.amount) || 0;
        const height = (amount / max) * 100;

        bar.style.height = Math.max(height, 15) + "%";

        chart.appendChild(bar);
    });
}


/* HELPERS */

function getMember(id) {
    return (
        appData.members.find(
            member => Number(member.id) === Number(id)
        ) || {
            id,
            name: "Unknown"
        }
    );
}


function formatMoney(amount) {
    const number = Number(amount) || 0;

    return number.toLocaleString("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });
}


function escapeHTML(text) {
    const div = document.createElement("div");

    div.textContent = String(text);

    return div.innerHTML;
}


/* RENDER ALL */

function renderAll() {
    renderFriends();
    renderExpenses();
    renderSettlements();
    updateDashboard();
    updateExpensePeople();
}


/* RESET SETLIX */

function resetSetLix() {
    alert(
        "Your members and expenses are stored in MySQL. " +
        "They cannot be deleted using this local reset button."
    );
}


/* GLOBAL FUNCTIONS */

window.toggleMenu = toggleMenu;

window.openExpenseModal = openExpenseModal;
window.closeExpenseModal = closeExpenseModal;

window.openFriendModal = openFriendModal;
window.closeFriendModal = closeFriendModal;

window.deleteExpense = deleteExpense;

window.settlePayment = settlePayment;

window.resetSetLix = resetSetLix;


/* START */

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeDOM);
} else {
    initializeDOM();
}
