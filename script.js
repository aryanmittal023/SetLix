"use strict";

/* =========================================
   SETLIX - COMPLETE WORKING JAVASCRIPT
   ========================================= */


/* =========================================
   DEFAULT DATA
   ========================================= */

const DEFAULT_DATA = {
    members: [
        {
            id: 1,
            name: "Aryan"
        }
    ],

    expenses: [],

    settlements: []
};


/* =========================================
   GLOBAL DATA
   ========================================= */

let appData = loadData();


/* =========================================
   DOM VARIABLES
   ========================================= */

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


/* =========================================
   STORAGE
   ========================================= */

function loadData() {

    try {

        const saved =
            localStorage.getItem("setlixData");

        if (!saved) {
            return cloneDefaultData();
        }

        const parsed =
            JSON.parse(saved);

        return {

            members:
                Array.isArray(parsed.members) &&
                parsed.members.length > 0
                    ? parsed.members
                    : cloneDefaultData().members,

            expenses:
                Array.isArray(parsed.expenses)
                    ? parsed.expenses
                    : [],

            settlements:
                Array.isArray(parsed.settlements)
                    ? parsed.settlements
                    : []

        };

    } catch (error) {

        console.error(
            "SetLix load error:",
            error
        );

        return cloneDefaultData();
    }
}


function cloneDefaultData() {

    return {

        members:
            DEFAULT_DATA.members.map(
                function(member) {

                    return {
                        id: member.id,
                        name: member.name
                    };

                }
            ),

        expenses: [],

        settlements: []

    };

}


function saveData() {

    try {

        localStorage.setItem(
            "setlixData",
            JSON.stringify(appData)
        );

    } catch (error) {

        console.error(
            "SetLix save error:",
            error
        );

    }

}


/* =========================================
   INITIALIZE DOM
   ========================================= */

function initializeDOM() {

    expenseModal =
        document.getElementById(
            "expenseModal"
        );

    friendModal =
        document.getElementById(
            "friendModal"
        );

    expenseForm =
        document.getElementById(
            "expenseForm"
        );

    friendForm =
        document.getElementById(
            "friendForm"
        );

    expenseList =
        document.getElementById(
            "expenseList"
        );

    friendsGrid =
        document.getElementById(
            "friendsGrid"
        );

    settlementList =
        document.getElementById(
            "settlementList"
        );

    splitMembers =
        document.getElementById(
            "splitMembers"
        );

    paidBy =
        document.getElementById(
            "paidBy"
        );

    emptyExpenses =
        document.getElementById(
            "emptyExpenses"
        );

    noSettlement =
        document.getElementById(
            "noSettlement"
        );


    setupNavigation();

    setupModalEvents();

    setupForms();

    renderAll();

}


/* =========================================
   MOBILE MENU
   ========================================= */

function toggleMenu() {

    const navLinks =
        document.getElementById(
            "navLinks"
        );

    if (!navLinks) {
        return;
    }

    navLinks.classList.toggle(
        "active"
    );

}


function setupNavigation() {

    const links =
        document.querySelectorAll(
            "#navLinks a"
        );

    links.forEach(
        function(link) {

            link.addEventListener(
                "click",
                function() {

                    const navLinks =
                        document.getElementById(
                            "navLinks"
                        );

                    if (navLinks) {

                        navLinks.classList.remove(
                            "active"
                        );

                    }

                }
            );

        }
    );

}


/* =========================================
   EXPENSE MODAL
   ========================================= */

function openExpenseModal() {

    if (!expenseModal) {
        return;
    }

    updateExpensePeople();

    expenseModal.classList.add(
        "active"
    );

    document.body.style.overflow =
        "hidden";


    setTimeout(
        function() {

            const input =
                document.getElementById(
                    "expenseName"
                );

            if (input) {
                input.focus();
            }

        },
        150
    );

}


function closeExpenseModal() {

    if (!expenseModal) {
        return;
    }

    expenseModal.classList.remove(
        "active"
    );

    document.body.style.overflow =
        "";

}


/* =========================================
   FRIEND MODAL
   ========================================= */

function openFriendModal() {

    if (!friendModal) {
        return;
    }

    friendModal.classList.add(
        "active"
    );

    document.body.style.overflow =
        "hidden";


    setTimeout(
        function() {

            const input =
                document.getElementById(
                    "friendName"
                );

            if (input) {
                input.focus();
            }

        },
        150
    );

}


function closeFriendModal() {

    if (!friendModal) {
        return;
    }

    friendModal.classList.remove(
        "active"
    );

    document.body.style.overflow =
        "";

}


/* =========================================
   MODAL EVENTS
   ========================================= */

function setupModalEvents() {

    if (expenseModal) {

        expenseModal.addEventListener(
            "click",
            function(event) {

                if (
                    event.target ===
                    expenseModal
                ) {

                    closeExpenseModal();

                }

            }
        );

    }


    if (friendModal) {

        friendModal.addEventListener(
            "click",
            function(event) {

                if (
                    event.target ===
                    friendModal
                ) {

                    closeFriendModal();

                }

            }
        );

    }


    document.addEventListener(
        "keydown",
        function(event) {

            if (
                event.key ===
                "Escape"
            ) {

                closeExpenseModal();

                closeFriendModal();

            }

        }
    );

}


/* =========================================
   FORM EVENTS
   ========================================= */

function setupForms() {

    if (friendForm) {

        friendForm.addEventListener(
            "submit",
            handleAddFriend
        );

    }


    if (expenseForm) {

        expenseForm.addEventListener(
            "submit",
            handleAddExpense
        );

    }

}


/* =========================================
   FRIENDS
   ========================================= */

function renderFriends() {

    if (!friendsGrid) {
        return;
    }

    friendsGrid.innerHTML = "";


    if (
        appData.members.length === 0
    ) {

        friendsGrid.innerHTML =
            '<div class="empty-state">' +
            '<p>No friends added yet.</p>' +
            '</div>';

        return;
    }


    appData.members.forEach(
        function(member) {

            const balance =
                calculateBalance(
                    member.id
                );


            let balanceClass =
                "neutral";

            let balanceText =
                "Settled";


            if (
                balance > 0.01
            ) {

                balanceClass =
                    "positive";

                balanceText =
                    "Gets ₹" +
                    formatMoney(
                        balance
                    );

            }


            else if (
                balance < -0.01
            ) {

                balanceClass =
                    "negative";

                balanceText =
                    "Owes ₹" +
                    formatMoney(
                        Math.abs(balance)
                    );

            }


            const card =
                document.createElement(
                    "div"
                );

            card.className =
                "friend-card";


            const firstLetter =
                member.name
                    .charAt(0)
                    .toUpperCase();


            card.innerHTML =

                '<div class="avatar">' +
                    escapeHTML(
                        firstLetter
                    ) +
                '</div>' +

                '<h3>' +
                    escapeHTML(
                        member.name
                    ) +
                '</h3>' +

                '<p>Group Member</p>' +

                '<span class="balance ' +
                    balanceClass +
                '">' +
                    balanceText +
                '</span>';


            friendsGrid.appendChild(
                card
            );

        }
    );

}


/* =========================================
   ADD FRIEND
   ========================================= */

function handleAddFriend(event) {

    event.preventDefault();


    const input =
        document.getElementById(
            "friendName"
        );


    if (!input) {

        alert(
            "Friend name input not found."
        );

        return;
    }


    const name =
        input.value.trim();


    if (!name) {

        alert(
            "Please enter friend's name."
        );

        return;
    }


    if (
        name.length < 2
    ) {

        alert(
            "Friend name must contain at least 2 characters."
        );

        return;
    }


    const exists =
        appData.members.some(
            function(member) {

                return (
                    member.name
                        .trim()
                        .toLowerCase() ===
                    name.toLowerCase()
                );

            }
        );


    if (exists) {

        alert(
            "This friend is already added."
        );

        return;
    }


    const newMember = {

        id:
            Date.now() +
            Math.floor(
                Math.random() * 1000
            ),

        name: name

    };


    appData.members.push(
        newMember
    );


    saveData();

    renderAll();

    friendForm.reset();

    closeFriendModal();

}


/* =========================================
   UPDATE EXPENSE PEOPLE
   ========================================= */

function updateExpensePeople() {

    if (
        !paidBy ||
        !splitMembers
    ) {

        return;
    }


    paidBy.innerHTML = "";

    splitMembers.innerHTML = "";


    appData.members.forEach(
        function(member) {

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                member.id;

            option.textContent =
                member.name;


            paidBy.appendChild(
                option
            );


            const box =
                document.createElement(
                    "div"
                );

            box.className =
                "split-member";


            const label =
                document.createElement(
                    "label"
                );


            const checkbox =
                document.createElement(
                    "input"
                );

            checkbox.type =
                "checkbox";

            checkbox.className =
                "split-checkbox";

            checkbox.value =
                member.id;

            checkbox.checked =
                true;


            const span =
                document.createElement(
                    "span"
                );

            span.textContent =
                member.name;


            label.appendChild(
                checkbox
            );

            label.appendChild(
                span
            );


            box.appendChild(
                label
            );


            splitMembers.appendChild(
                box
            );

        }
    );

}


/* =========================================
   ADD EXPENSE
   ========================================= */

function handleAddExpense(event) {

    event.preventDefault();


    const nameInput =
        document.getElementById(
            "expenseName"
        );

    const amountInput =
        document.getElementById(
            "expenseAmount"
        );

    const categoryInput =
        document.getElementById(
            "expenseCategory"
        );


    if (
        !nameInput ||
        !amountInput ||
        !categoryInput ||
        !paidBy
    ) {

        alert(
            "Expense form elements not found."
        );

        return;
    }


    const name =
        nameInput.value.trim();


    const amount =
        Number(
            amountInput.value
        );


    const category =
        categoryInput.value;


    const payerId =
        Number(
            paidBy.value
        );


    const selectedPeople =
        Array.from(
            document.querySelectorAll(
                ".split-checkbox:checked"
            )
        ).map(
            function(checkbox) {

                return Number(
                    checkbox.value
                );

            }
        );


    if (!name) {

        alert(
            "Please enter expense name."
        );

        return;
    }


    if (
        !Number.isFinite(amount) ||
        amount <= 0
    ) {

        alert(
            "Please enter a valid amount."
        );

        return;
    }


    if (!payerId) {

        alert(
            "Please select who paid."
        );

        return;
    }


    if (
        selectedPeople.length === 0
    ) {

        alert(
            "Select at least one person."
        );

        return;
    }


    const expense = {

        id:
            Date.now() +
            Math.floor(
                Math.random() * 1000
            ),

        name: name,

        amount: amount,

        category:
            category ||
            "other",

        paidBy:
            payerId,

        splitBetween:
            selectedPeople,

        createdAt:
            new Date().toISOString()

    };


    appData.expenses.unshift(
        expense
    );


    appData.settlements = [];


    saveData();

    renderAll();

    expenseForm.reset();

    updateExpensePeople();

    closeExpenseModal();


    const expensesSection =
        document.getElementById(
            "expenses"
        );


    if (expensesSection) {

        setTimeout(
            function() {

                expensesSection.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

            },
            200
        );

    }

}


/* =========================================
   CATEGORY ICON
   ========================================= */

function getCategoryIcon(category) {

    const icons = {

        food: "🍕",

        travel: "🚗",

        hotel: "🏨",

        shopping: "🛍️",

        other: "💳"

    };


    return (
        icons[category] ||
        icons.other
    );

}


/* =========================================
   RENDER EXPENSES
   ========================================= */

function renderExpenses() {

    if (!expenseList) {
        return;
    }


    expenseList.innerHTML = "";


    if (
        appData.expenses.length === 0
    ) {

        if (emptyExpenses) {

            emptyExpenses.style.display =
                "block";

        }

        return;
    }


    if (emptyExpenses) {

        emptyExpenses.style.display =
            "none";

    }


    appData.expenses.forEach(
        function(expense) {

            const payer =
                getMember(
                    expense.paidBy
                );


            const people =
                Array.isArray(
                    expense.splitBetween
                )
                    ? expense.splitBetween
                    : [];


            const peopleCount =
                people.length;


            const share =
                peopleCount > 0
                    ? Number(
                        expense.amount
                    ) / peopleCount
                    : 0;


            const card =
                document.createElement(
                    "div"
                );

            card.className =
                "expense-card";


            card.innerHTML =

                '<div class="expense-left">' +

                    '<div class="expense-icon">' +
                        getCategoryIcon(
                            expense.category
                        ) +
                    '</div>' +

                    '<div>' +

                        '<h3>' +
                            escapeHTML(
                                expense.name
                            ) +
                        '</h3>' +

                        '<p>' +
                            'Paid by ' +
                            '<strong>' +
                                escapeHTML(
                                    payer.name
                                ) +
                            '</strong>' +
                            ' • Split between ' +
                            peopleCount +
                            ' people' +
                        '</p>' +

                    '</div>' +

                '</div>' +

                '<div class="expense-right">' +

                    '<strong>' +
                        '₹' +
                        formatMoney(
                            expense.amount
                        ) +
                    '</strong>' +

                    '<span>' +
                        '₹' +
                        formatMoney(
                            share
                        ) +
                        ' / person' +
                    '</span>' +

                    '<button ' +
                        'type="button" ' +
                        'class="delete-expense" ' +
                        'onclick="deleteExpense(' +
                            expense.id +
                        ')" ' +
                        'title="Delete expense">' +
                        '🗑' +
                    '</button>' +

                '</div>';


            expenseList.appendChild(
                card
            );

        }
    );

}


/* =========================================
   DELETE EXPENSE
   ========================================= */

function deleteExpense(id) {

    const confirmed =
        confirm(
            "Delete this expense?"
        );


    if (!confirmed) {
        return;
    }


    appData.expenses =
        appData.expenses.filter(
            function(expense) {

                return (
                    Number(
                        expense.id
                    ) !==
                    Number(id)
                );

            }
        );


    appData.settlements = [];


    saveData();

    renderAll();

}


/* =========================================
   BALANCE
   ========================================= */

function calculateBalance(memberId) {

    let balance = 0;


    appData.expenses.forEach(
        function(expense) {

            const people =
                Array.isArray(
                    expense.splitBetween
                )
                    ? expense.splitBetween
                    : [];


            if (
                Number(
                    expense.paidBy
                ) ===
                Number(memberId)
            ) {

                balance +=
                    Number(
                        expense.amount
                    ) || 0;

            }


            if (
                people.some(
                    function(id) {

                        return (
                            Number(id) ===
                            Number(memberId)
                        );

                    }
                )
            ) {

                if (
                    people.length > 0
                ) {

                    balance -=
                        (
                            Number(
                                expense.amount
                            ) || 0
                        ) /
                        people.length;

                }

            }

        }
    );


    appData.settlements.forEach(
        function(settlement) {

            if (
                Number(
                    settlement.from
                ) ===
                Number(memberId)
            ) {

                balance +=
                    Number(
                        settlement.amount
                    ) || 0;

            }


            if (
                Number(
                    settlement.to
                ) ===
                Number(memberId)
            ) {

                balance -=
                    Number(
                        settlement.amount
                    ) || 0;

            }

        }
    );


    return balance;

}


/* =========================================
   CALCULATE SETTLEMENTS
   ========================================= */

function calculateSettlements() {

    const balances =
        appData.members.map(
            function(member) {

                return {

                    id:
                        member.id,

                    name:
                        member.name,

                    balance:
                        calculateBalance(
                            member.id
                        )

                };

            }
        );


    const debtors =
        balances
            .filter(
                function(person) {

                    return (
                        person.balance <
                        -0.01
                    );

                }
            )
            .map(
                function(person) {

                    return {

                        id:
                            person.id,

                        name:
                            person.name,

                        balance:
                            Math.abs(
                                person.balance
                            )

                    };

                }
            );


    const creditors =
        balances
            .filter(
                function(person) {

                    return (
                        person.balance >
                        0.01
                    );

                }
            )
            .map(
                function(person) {

                    return {

                        id:
                            person.id,

                        name:
                            person.name,

                        balance:
                            person.balance

                    };

                }
            );


    const settlements = [];

    let debtorIndex = 0;

    let creditorIndex = 0;


    while (
        debtorIndex <
            debtors.length &&
        creditorIndex <
            creditors.length
    ) {

        const debtor =
            debtors[debtorIndex];

        const creditor =
            creditors[creditorIndex];


        const amount =
            Math.min(
                debtor.balance,
                creditor.balance
            );


        if (
            amount > 0.01
        ) {

            settlements.push({

                from:
                    debtor.id,

                to:
                    creditor.id,

                amount:
                    Math.round(
                        amount * 100
                    ) / 100

            });

        }


        debtor.balance -=
            amount;

        creditor.balance -=
            amount;


        if (
            debtor.balance <=
            0.01
        ) {

            debtorIndex++;

        }


        if (
            creditor.balance <=
            0.01
        ) {

            creditorIndex++;

        }

    }


    return settlements;

}


/* =========================================
   RENDER SETTLEMENTS
   ========================================= */

function renderSettlements() {

    if (!settlementList) {
        return;
    }


    settlementList.innerHTML = "";


    const settlements =
        calculateSettlements();


    if (
        settlements.length === 0
    ) {

        if (noSettlement) {

            noSettlement.style.display =
                "block";

        }

        return;
    }


    if (noSettlement) {

        noSettlement.style.display =
            "none";

    }


    settlements.forEach(
        function(payment) {

            const from =
                getMember(
                    payment.from
                );

            const to =
                getMember(
                    payment.to
                );


            const box =
                document.createElement(
                    "div"
                );

            box.className =
                "settlement-payment";


            box.innerHTML =

                '<div class="payment-info">' +

                    '<strong>' +
                        escapeHTML(
                            from.name
                        ) +
                    '</strong>' +

                    '<span class="payment-arrow">' +
                        '→' +
                    '</span>' +

                    '<strong>' +
                        escapeHTML(
                            to.name
                        ) +
                    '</strong>' +

                    '<span>' +
                        '₹' +
                        formatMoney(
                            payment.amount
                        ) +
                    '</span>' +

                '</div>' +

                '<button ' +
                    'type="button" ' +
                    'class="settle-btn" ' +
                    'onclick="settlePayment(' +
                        payment.from +
                        ',' +
                        payment.to +
                        ',' +
                        payment.amount +
                    ')">' +
                    'Settle' +
                '</button>';


            settlementList.appendChild(
                box
            );

        }
    );

}


/* =========================================
   SETTLE PAYMENT
   ========================================= */

function settlePayment(
    from,
    to,
    amount
) {

    const payer =
        getMember(from);

    const receiver =
        getMember(to);


    if (
        !payer ||
        !receiver
    ) {
        return;
    }


    const paymentAmount =
        Number(amount);


    if (
        !Number.isFinite(
            paymentAmount
        ) ||
        paymentAmount <= 0
    ) {

        return;
    }


    const confirmed =
        confirm(
            payer.name +
            " paid ₹" +
            formatMoney(
                paymentAmount
            ) +
            " to " +
            receiver.name +
            "?"
        );


    if (!confirmed) {
        return;
    }


    appData.settlements.push({

        id:
            Date.now() +
            Math.floor(
                Math.random() * 1000
            ),

        from:
            Number(from),

        to:
            Number(to),

        amount:
            paymentAmount

    });


    saveData();

    renderAll();

}


/* =========================================
   DASHBOARD
   ========================================= */

function updateDashboard() {

    const total =
        appData.expenses.reduce(
            function(sum, expense) {

                return (
                    sum +
                    (
                        Number(
                            expense.amount
                        ) || 0
                    )
                );

            },
            0
        );


    const memberCount =
        appData.members.length;


    const average =
        memberCount > 0
            ? total / memberCount
            : 0;


    const settled =
        appData.settlements.reduce(
            function(sum, settlement) {

                return (
                    sum +
                    (
                        Number(
                            settlement.amount
                        ) || 0
                    )
                );

            },
            0
        );


    const totalExpense =
        document.getElementById(
            "totalExpense"
        );

    const heroTotal =
        document.getElementById(
            "heroTotal"
        );

    const memberCountElement =
        document.getElementById(
            "memberCount"
        );

    const heroMembers =
        document.getElementById(
            "heroMembers"
        );

    const yourShare =
        document.getElementById(
            "yourShare"
        );

    const heroShare =
        document.getElementById(
            "heroShare"
        );

    const settledAmount =
        document.getElementById(
            "settledAmount"
        );

    const expenseCount =
        document.getElementById(
            "expenseCount"
        );


    if (totalExpense) {

        totalExpense.textContent =
            "₹" +
            formatMoney(total);

    }


    if (heroTotal) {

        heroTotal.textContent =
            "₹" +
            formatMoney(total);

    }


    if (memberCountElement) {

        memberCountElement.textContent =
            memberCount;

    }


    if (heroMembers) {

        heroMembers.textContent =
            memberCount;

    }


    if (yourShare) {

        yourShare.textContent =
            "₹" +
            formatMoney(
                calculateYourShare()
            );

    }


    if (heroShare) {

        heroShare.textContent =
            "₹" +
            formatMoney(
                average
            );

    }


    if (settledAmount) {

        settledAmount.textContent =
            "₹" +
            formatMoney(
                settled
            );

    }


    if (expenseCount) {

        expenseCount.textContent =
            appData.expenses.length;

    }


    renderChart();

}


/* =========================================
   YOUR SHARE
   ========================================= */

function calculateYourShare() {

    const you =
        appData.members.find(
            function(member) {

                return (
                    member.name
                        .trim()
                        .toLowerCase() ===
                    "aryan"
                );

            }
        );


    if (!you) {
        return 0;
    }


    let share = 0;


    appData.expenses.forEach(
        function(expense) {

            const people =
                Array.isArray(
                    expense.splitBetween
                )
                    ? expense.splitBetween
                    : [];


            if (
                people.some(
                    function(id) {

                        return (
                            Number(id) ===
                            Number(you.id)
                        );

                    }
                )
            ) {

                if (
                    people.length > 0
                ) {

                    share +=
                        (
                            Number(
                                expense.amount
                            ) || 0
                        ) /
                        people.length;

                }

            }

        }
    );


    return share;

}


/* =========================================
   CHART
   ========================================= */

function renderChart() {

    const chart =
        document.getElementById(
            "chart"
        );


    if (!chart) {
        return;
    }


    chart.innerHTML = "";


    if (
        appData.expenses.length === 0
    ) {

        const heights = [
            35,
            55,
            42,
            70,
            48,
            62,
            38
        ];


        heights.forEach(
            function(height) {

                const bar =
                    document.createElement(
                        "div"
                    );

                bar.className =
                    "bar";

                bar.style.height =
                    height + "%";

                chart.appendChild(
                    bar
                );

            }
        );


        return;
    }


    const recent =
        appData.expenses
            .slice(0, 7)
            .reverse();


    const amounts =
        recent.map(
            function(expense) {

                return (
                    Number(
                        expense.amount
                    ) || 0
                );

            }
        );


    const max =
        Math.max(
            ...amounts,
            1
        );


    recent.forEach(
        function(expense) {

            const bar =
                document.createElement(
                    "div"
                );

            bar.className =
                "bar";


            const amount =
                Number(
                    expense.amount
                ) || 0;


            const height =
                (
                    amount /
                    max
                ) * 100;


            bar.style.height =
                Math.max(
                    height,
                    15
                ) + "%";


            chart.appendChild(
                bar
            );

        }
    );

}


/* =========================================
   HELPERS
   ========================================= */

function getMember(id) {

    return (
        appData.members.find(
            function(member) {

                return (
                    Number(
                        member.id
                    ) ===
                    Number(id)
                );

            }
        )
        ||
        {
            id: id,
            name: "Unknown"
        }
    );

}


function formatMoney(amount) {

    const number =
        Number(amount) || 0;


    return number.toLocaleString(
        "en-IN",
        {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        }
    );

}


function escapeHTML(text) {

    const div =
        document.createElement(
            "div"
        );


    div.textContent =
        String(text);


    return div.innerHTML;

}


/* =========================================
   RENDER ALL
   ========================================= */

function renderAll() {

    renderFriends();

    renderExpenses();

    renderSettlements();

    updateDashboard();

    updateExpensePeople();

}


/* =========================================
   RESET SETLIX
   ========================================= */

function resetSetLix() {

    const confirmed =
        confirm(
            "Reset all SetLix data?"
        );


    if (!confirmed) {
        return;
    }


    localStorage.removeItem(
        "setlixData"
    );


    appData =
        cloneDefaultData();


    renderAll();

}


/* =========================================
   GLOBAL FUNCTIONS
   ========================================= */

window.toggleMenu =
    toggleMenu;

window.openExpenseModal =
    openExpenseModal;

window.closeExpenseModal =
    closeExpenseModal;

window.openFriendModal =
    openFriendModal;

window.closeFriendModal =
    closeFriendModal;

window.deleteExpense =
    deleteExpense;

window.settlePayment =
    settlePayment;

window.resetSetLix =
    resetSetLix;


/* =========================================
   START
   ========================================= */

if (
    document.readyState ===
    "loading"
) {

    document.addEventListener(
        "DOMContentLoaded",
        initializeDOM
    );

} else {

    initializeDOM();

}