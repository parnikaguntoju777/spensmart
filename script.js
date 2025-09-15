const currentUser = localStorage.getItem("currentUser");
const redirectToLogin = localStorage.getItem("redirectToLogin") === "true";

// ✅ Handle overlay before login
if (!currentUser || localStorage.getItem("loggedIn") !== "true") {
  document.addEventListener("DOMContentLoaded", () => {
    const overlay = document.getElementById("homeOverlay");
    const app = document.getElementById("app");
    const logoutBtn = document.getElementById("logoutBtn");
    const quoteSection = document.getElementById("quoteSection");
    const loginBox = document.getElementById("loginBox");

    if (overlay) overlay.style.display = "flex";
    if (app) app.style.display = "none";
    if (logoutBtn) logoutBtn.style.display = "none";

    // ✅ If coming from registration, show login box immediately
    if (redirectToLogin) {
      if (quoteSection) quoteSection.style.display = "none";
      if (loginBox) {
        loginBox.style.display = "block";
        loginBox.classList.add("fade-in");
      }
      localStorage.removeItem("redirectToLogin");
    }

    // ✅ Animate title only when not logged in
    const siteTitle = document.getElementById("siteTitle");
    if (siteTitle) siteTitle.classList.add("animated-title");
  });
} else {
  // Already logged in
  document.addEventListener("DOMContentLoaded", () => {
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) logoutBtn.style.display = "block";
  });
}

const STORAGE_KEY = `transactions_${currentUser}`;
const REMINDER_KEY = `reminders_${currentUser}`;

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let reminders = JSON.parse(localStorage.getItem(REMINDER_KEY)) || [];

// Logout
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("currentUser");
    location.reload();
  });
}

// Transactions
const transactionForm = document.getElementById("transaction-form");
const transactionList = document.getElementById("transaction-list");
const totalIncomeEl = document.getElementById("total-income");
const totalExpensesEl = document.getElementById("total-expenses");
const savingsEl = document.getElementById("savings");
const monthPicker = document.getElementById("month-picker");
const calendarList = document.getElementById("calendar-list");

if (transactionForm) {
  transactionForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const description = document.getElementById("description").value.trim();
    const amount = parseFloat(document.getElementById("amount").value);
    const type = document.getElementById("type").value;
    const date = document.getElementById("date").value;
    if (!description || isNaN(amount) || !date) return alert("Fill all fields.");
    transactions.push({ id: Date.now(), description, amount, type, date });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    transactionForm.reset();
    updateUI();
  });
}

function deleteTransaction(id) {
  transactions = transactions.filter((t) => t.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  updateUI();
}
function renderTransactions() {
  if (!transactionList) return;
  transactionList.innerHTML = "";
  transactions.forEach((t) => {
    const li = document.createElement("li");
    li.className = t.type;
    li.innerHTML = `${t.description} - ₹${t.amount.toFixed(2)} (${t.date}) 
      <button class="delete-btn" onclick="deleteTransaction(${t.id})">X</button>`;
    transactionList.appendChild(li);
  });
}
function renderSummary() {
  const income = transactions.filter((t) => t.type === "income").reduce((a, b) => a + b.amount, 0);
  const expenses = transactions.filter((t) => t.type === "expense").reduce((a, b) => a + b.amount, 0);
  if (totalIncomeEl) totalIncomeEl.textContent = income.toFixed(2);
  if (totalExpensesEl) totalExpensesEl.textContent = expenses.toFixed(2);
  if (savingsEl) savingsEl.textContent = (income - expenses).toFixed(2);
}
function renderCalendar() {
  if (!calendarList) return;
  const selectedMonth = monthPicker ? monthPicker.value : "";
  calendarList.innerHTML = "";
  const filtered = selectedMonth ? transactions.filter(t => t.date.startsWith(selectedMonth)) : transactions;
  filtered.forEach(t => {
    const li = document.createElement("li");
    li.textContent = `${t.date}: ${t.description} - ₹${t.amount.toFixed(2)} (${t.type})`;
    calendarList.appendChild(li);
  });
}
if (monthPicker) monthPicker.addEventListener("change", renderCalendar);

let chart;
function renderChart() {
  const income = transactions.filter(t => t.type === "income").reduce((a,b)=>a+b.amount,0);
  const expenses = transactions.filter(t => t.type === "expense").reduce((a,b)=>a+b.amount,0);
  const ctx = document.getElementById("chart");
  if (!ctx) return;
  if (chart) chart.destroy();
  chart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Income","Expenses"],
      datasets: [{ data: [income, expenses], backgroundColor: ["#36a2eb","#ff6384"] }]
    }
  });
}

// Reminders
const reminderForm = document.getElementById("reminder-form");
const reminderList = document.getElementById("reminderList");
const reminderWarning = document.getElementById("reminderWarning");

if (reminderForm) {
  reminderForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const desc = document.getElementById("reminderDesc").value.trim();
    const amount = parseFloat(document.getElementById("reminderAmount").value);
    const date = document.getElementById("reminderDate").value;
    if (!desc || isNaN(amount) || !date) return alert("Fill all fields.");
    reminders.push({ id: Date.now(), desc, amount, date });
    localStorage.setItem(REMINDER_KEY, JSON.stringify(reminders));
    reminderForm.reset();
    updateUI();
  });
}
function deleteReminder(id) {
  reminders = reminders.filter(r => r.id !== id);
  localStorage.setItem(REMINDER_KEY, JSON.stringify(reminders));
  updateUI();
}
function renderReminders() {
  if (!reminderList) return;
  reminderList.innerHTML = "";
  reminders.forEach(r => {
    const li = document.createElement("li");
    li.innerHTML = `${r.date}: ${r.desc} - ₹${r.amount.toFixed(2)} 
      <button class="delete-btn" onclick="deleteReminder(${r.id})">X</button>`;
    reminderList.appendChild(li);
  });
}
function checkReminders() {
  const today = new Date().toISOString().split("T")[0];
  const savings = parseFloat(savingsEl ? savingsEl.textContent : 0) || 0;
  const warnings = reminders.map(r => {
    let msg = "";
    if (r.date === today) msg += `⚠ Reminder Due Today: ${r.desc} (₹${r.amount.toFixed(2)})`;
    if (savings < r.amount) msg += ` ⚠ Low Savings: ₹${savings.toFixed(2)} < Reminder ₹${r.amount.toFixed(2)} (${r.desc})`;
    return msg;
  }).filter(Boolean);
  if (reminderWarning) reminderWarning.textContent = warnings.join(" | ");
}
function updateUI() {
  renderTransactions();
  renderSummary();
  renderCalendar();
  renderChart();
  renderReminders();
  checkReminders();
}
updateUI();

/* ✅ Overlay logic (Get Started -> show inline login; overlay login submits) */
document.addEventListener("DOMContentLoaded", () => {
  const overlay = document.getElementById("homeOverlay");
  const app = document.getElementById("app");
  const getStartedBtn = document.getElementById("getStartedBtn");
  const quoteSection = document.getElementById("quoteSection");
  const loginBox = document.getElementById("loginBox");
  const overlayLoginForm = document.getElementById("overlayLoginForm");
  const logoutBtnEl = document.getElementById("logoutBtn");

  if (getStartedBtn && quoteSection && loginBox) {
    getStartedBtn.addEventListener("click", () => {
      quoteSection.style.display = "none";
      loginBox.style.display = "block";
      loginBox.classList.add("fade-in");
    });
  }

  if (overlayLoginForm) {
    overlayLoginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const username = (document.getElementById("overlayUsername") || {}).value || "";
      if (!username.trim()) return alert("Enter a username.");
      localStorage.setItem("currentUser", username.trim());
      localStorage.setItem("loggedIn", "true");

      if (overlay) overlay.style.display = "none";
      if (app) {
        app.style.display = "grid";
        // ✅ Animate cards after login
        document.querySelectorAll(".card").forEach((c, i) => {
          setTimeout(() => c.classList.add("card-animate"), i * 120);
        });
      }
      if (logoutBtnEl) logoutBtnEl.style.display = "block";
    });
  }
});
// Hide logo and title on scroll
window.addEventListener('scroll', () => {
  const logoContainer = document.querySelector('.logo-container');
  if (window.scrollY > 50) {
    logoContainer.classList.add('hidden');
  } else {
    logoContainer.classList.remove('hidden');
  }
});
const recordContainer = document.createElement('div');
recordContainer.classList.add('transaction-record');

if (transaction.amount >= 0) {
  recordContainer.innerHTML = `<span class="income">+ ₹${transaction.amount}</span> - ${transaction.description}`;
} else {
  recordContainer.innerHTML = `<span class="expense">- ₹${Math.abs(transaction.amount)}</span> - ${transaction.description}`;
}

document.getElementById('dailyRecordsContainer').appendChild(recordContainer);
const reminderElement = document.createElement('div');
reminderElement.classList.add('reminder');
reminderElement.innerHTML = `<span class="reminder-text">🔔 ${reminder.text}</span>`;
document.getElementById('reminderContainer').appendChild(reminderElement);
const deleteBtn = document.createElement('button');
deleteBtn.classList.add('delete');
deleteBtn.textContent = 'Delete';
document.addEventListener('DOMContentLoaded', () => {
  // Forgot Password functionality
  document.getElementById('forgotPasswordLink').addEventListener('click', (e) => {
    e.preventDefault();
  
    const username = prompt('Enter your registered username:');
    if (username) {
      const storedPassword = localStorage.getItem(username);

      if (storedPassword) {
        const newPassword = prompt('Enter your new password:');
        if (newPassword) {
          localStorage.setItem(username, newPassword);
          alert('Password updated successfully. Please login with the new password.');
        } else {
          alert('Password reset cancelled.');
        }
      } else {
        alert('Username not found.');
      }
    } else {
      alert('Operation cancelled.');
    }
  });
});
// script.js

function registerUser(event) {
    event.preventDefault();
    const username = document.getElementById('regUsername').value;
    const password = document.getElementById('regPassword').value;
    
    if (username && password) {
        localStorage.setItem(username, password);
        alert('Registration successful! Please login.');
        window.location.href = 'login.html';
    } else {
        alert('Please fill in both fields.');
    }
}

function loginUser(event) {
    event.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    const storedPassword = localStorage.getItem(username);
    
    if (storedPassword && storedPassword === password) {
        localStorage.setItem('currentUser', username);
        localStorage.setItem('loggedIn', 'true');
        window.location.href = 'index.html';
    } else {
        alert('Invalid Credentials');
    }
}

function logoutUser() {
    localStorage.removeItem('currentUser');
    localStorage.setItem('loggedIn', 'false');
    window.location.href = 'login.html';
}

window.onload = () => {
    if (window.location.pathname.endsWith('index.html')) {
        const currentUser = localStorage.getItem('currentUser');
        if (!currentUser || localStorage.getItem('loggedIn') !== 'true') {
            window.location.href = 'login.html';
        }
    }
};




