// dashboard.ts
import { EXPENSE_CATEGORIES, CATEGORY_MAP, INCOME_CATEGORIES } from "./config.js";
const tb = document.querySelector("#transaction-table tbody");
const ab = document.querySelector("#analytics-table tbody");
const te = document.getElementById("total-expense");
const ti = document.getElementById("total-income");
const bl = document.getElementById("balance");
const ae = document.getElementById("avg-expense");
const tc = document.getElementById("top-category");
const filterType = document.getElementById("analytics-type");
const sortSelect = document.getElementById("analytics-sort");
let dc = null;
let bc = null;
let lc = null;
function load() {
    return JSON.parse(localStorage.getItem("financeData") || "[]");
}
function save(data) {
    localStorage.setItem("financeData", JSON.stringify(data));
}
function renderTable() {
    if (!tb || !ab)
        return;
    const data = load();
    tb.innerHTML = "";
    ab.innerHTML = "";
    data.forEach((r, i) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
      <td>${r.category}</td>
      <td>${r.subcategory}</td>
      <td>${r.amount} грн</td>
      <td>${r.type}</td>
      <td>
        <button data-id="${i}" class="edit-btn">✎</button>
        <button data-id="${i}" class="delete-btn">✖</button>
      </td>
    `;
        tb.appendChild(tr);
    });
    renderAnalyticsTable();
}
function renderAnalyticsTable() {
    if (!ab || !filterType || !sortSelect)
        return;
    const data = load();
    ab.innerHTML = "";
    let filtered = [...data];
    const typeFilter = filterType.value;
    const sortOption = sortSelect.value;
    if (typeFilter !== "Усі") {
        filtered = filtered.filter(item => item.type === typeFilter);
    }
    if (sortOption === "Сума ↑") {
        filtered.sort((a, b) => a.amount - b.amount);
    }
    else if (sortOption === "Сума ↓") {
        filtered.sort((a, b) => b.amount - a.amount);
    }
    filtered.forEach(r => {
        const t2 = document.createElement("tr");
        t2.innerHTML = `
      <td>${r.category}</td>
      <td>${r.subcategory}</td>
      <td>${r.amount} грн</td>
      <td>${r.type}</td>
    `;
        ab.appendChild(t2);
    });
}
if (tb) {
    tb.addEventListener("click", (e) => {
        const target = e.target;
        if (target.classList.contains("delete-btn")) {
            const id = +(target.dataset.id || 0);
            const data = load();
            data.splice(id, 1);
            save(data);
            renderAll();
        }
        else if (target.classList.contains("edit-btn")) {
            const id = +(target.dataset.id || 0);
            openEditModal(id);
        }
    });
}
function analytics() {
    if (!te || !ti || !bl || !ae || !tc)
        return;
    const data = load();
    const ex = data.filter(e => e.type === "Витрата");
    const inc = data.filter(e => e.type === "Дохід");
    const ts = ex.reduce((a, b) => a + b.amount, 0);
    const ti2 = inc.reduce((a, b) => a + b.amount, 0);
    const balance = ti2 - ts;
    te.textContent = ts + " грн";
    ti.textContent = ti2 + " грн";
    bl.textContent = balance + " грн";
    ae.textContent = ex.length ? (ts / ex.length).toFixed(2) + " грн" : "0 грн";
    const cs = {};
    ex.forEach(e => {
        cs[e.category] = (cs[e.category] || 0) + e.amount;
    });
    const top = Object.entries(cs).sort((a, b) => b[1] - a[1])[0];
    tc.textContent = top ? top[0] : "—";
    drawCharts(cs, ex, inc, data);
}
function drawCharts(cs, ex, inc, allData) {
    const donutCanvas = document.getElementById("chart-donut");
    const barCanvas = document.getElementById("chart-bar");
    const lineCanvas = document.getElementById("chart-line");
    if (!donutCanvas || !barCanvas || !lineCanvas)
        return;
    const l = Object.keys(cs);
    const v = Object.values(cs);
    dc?.destroy();
    bc?.destroy();
    lc?.destroy();
    dc = new Chart(donutCanvas, {
        type: "doughnut",
        data: { labels: l, datasets: [{ data: v }] }
    });
    const incSum = inc.reduce((a, b) => a + b.amount, 0);
    const exSum = ex.reduce((a, b) => a + b.amount, 0);
    bc = new Chart(barCanvas, {
        type: "bar",
        data: {
            labels: ["Дохід", "Витрата"],
            datasets: [{ label: "Сума", data: [incSum, exSum] }]
        }
    });
    const balanceByDate = {};
    allData.forEach(entry => {
        const date = entry.date || 'Інше';
        balanceByDate[date] = (balanceByDate[date] || 0) + (entry.type === 'Дохід' ? entry.amount : -entry.amount);
    });
    const dates = Object.keys(balanceByDate).sort();
    const balances = dates.map(d => balanceByDate[d]);
    lc = new Chart(lineCanvas, {
        type: "line",
        data: {
            labels: dates,
            datasets: [{ label: "Баланс", data: balances, fill: false, borderColor: "#0F5FFF" }]
        }
    });
}
function renderAll() {
    renderTable();
    analytics();
}
if (filterType) {
    filterType.addEventListener("change", renderAnalyticsTable);
}
if (sortSelect) {
    sortSelect.addEventListener("change", renderAnalyticsTable);
}
const exportBtn = document.getElementById("export-btn");
if (exportBtn) {
    exportBtn.addEventListener("click", () => {
        const data = localStorage.getItem("financeData");
        const blob = new Blob([data ?? ""], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "finance-data.json";
        a.click();
    });
}
const importBtn = document.getElementById("import-btn");
if (importBtn) {
    importBtn.addEventListener("click", () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "application/json";
        input.onchange = (event) => {
            const file = event.target.files?.[0];
            if (!file)
                return;
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const result = e.target?.result;
                    if (typeof result !== "string")
                        return;
                    const data = JSON.parse(result);
                    if (Array.isArray(data)) {
                        save(data);
                        renderAll();
                        alert("Дані імпортовано успішно!");
                    }
                    else {
                        alert("Файл не є коректним JSON-масивом.");
                    }
                }
                catch (err) {
                    alert("Помилка при зчитуванні файлу.");
                }
            };
            reader.readAsText(file);
        };
        input.click();
    });
}
function openEditModal(id) {
    const data = load();
    if (id < 0 || id >= data.length)
        return;
    const transaction = data[id];
    const modal = document.getElementById("edit-modal");
    const form = document.getElementById("edit-form");
    if (!modal || !form)
        return;
    // Заповнюємо форму поточними значеннями
    const categorySelect = document.getElementById("edit-category");
    const subcategorySelect = document.getElementById("edit-subcategory");
    const amountInput = document.getElementById("edit-amount");
    const dateInput = document.getElementById("edit-date");
    const expenseRadio = document.querySelector('#edit-form input[name="edit-type"][value="expense"]');
    const incomeRadio = document.querySelector('#edit-form input[name="edit-type"][value="income"]');
    if (!categorySelect || !subcategorySelect || !amountInput || !dateInput || !expenseRadio || !incomeRadio)
        return;
    // Встановлюємо значення
    const todayStr = new Date().toISOString().split("T")[0];
    categorySelect.value = transaction.category;
    amountInput.value = transaction.amount.toString();
    dateInput.value = transaction.date;
    dateInput.max = todayStr;
    if (transaction.type === "Витрата") {
        expenseRadio.checked = true;
    }
    else {
        incomeRadio.checked = true;
    }
    // Оновлюємо підкатегорії
    subcategorySelect.innerHTML = '<option value="" disabled selected>Оберіть підкатегорію</option>';
    CATEGORY_MAP[transaction.category]?.forEach((s) => {
        const option = document.createElement("option");
        option.value = s;
        option.textContent = s;
        subcategorySelect.appendChild(option);
    });
    subcategorySelect.value = transaction.subcategory;
    // Зберігаємо ID транзакції для подальшого оновлення
    form.dataset.editId = id.toString();
    // Показуємо модальне вікно
    modal.style.display = "flex";
}
function closeEditModal() {
    const modal = document.getElementById("edit-modal");
    if (modal) {
        modal.style.display = "none";
    }
}
function saveEdit() {
    const form = document.getElementById("edit-form");
    if (!form)
        return;
    const editId = form.dataset.editId;
    if (editId === undefined)
        return;
    const id = parseInt(editId, 10);
    const categorySelect = document.getElementById("edit-category");
    const subcategorySelect = document.getElementById("edit-subcategory");
    const amountInput = document.getElementById("edit-amount");
    const dateInput = document.getElementById("edit-date");
    const expenseRadio = document.querySelector('#edit-form input[name="edit-type"][value="expense"]');
    const incomeRadio = document.querySelector('#edit-form input[name="edit-type"][value="income"]');
    if (!categorySelect || !subcategorySelect || !amountInput || !dateInput || !expenseRadio || !incomeRadio)
        return;
    const category = categorySelect.value.trim();
    const subcategory = subcategorySelect.value.trim();
    const amount = parseFloat(amountInput.value);
    const date = dateInput.value.trim();
    const type = incomeRadio.checked ? "Дохід" : "Витрата";
    // Валідація
    if (!category)
        return alert("Оберіть категорію.");
    if (!subcategory)
        return alert("Оберіть підкатегорію.");
    if (type === "Витрата" && INCOME_CATEGORIES.includes(category))
        return alert("Ця категорія може бути лише доходом.");
    if (type === "Дохід" && EXPENSE_CATEGORIES.includes(category))
        return alert("Ця категорія не може бути доходом.");
    if (!amount || amount <= 0)
        return alert("Сума має бути більшою за 0.");
    if (!date)
        return alert("Оберіть дату.");
    const todayStr = new Date().toISOString().split("T")[0];
    const selectedDate = new Date(date);
    const today = new Date(todayStr);
    if (selectedDate > today)
        return alert("Дата не може бути майбутньою.");
    // Оновлюємо транзакцію
    const data = load();
    if (id < 0 || id >= data.length)
        return;
    data[id] = { category, subcategory, amount, type, date };
    save(data);
    closeEditModal();
    renderAll();
    alert("Транзакцію оновлено!");
}
// Ініціалізація обробників для модального вікна
document.addEventListener("DOMContentLoaded", () => {
    const editForm = document.getElementById("edit-form");
    const editCategory = document.getElementById("edit-category");
    const editSubcategory = document.getElementById("edit-subcategory");
    const editDateInput = document.getElementById("edit-date");
    const editExpenseRadio = document.querySelector('#edit-form input[name="edit-type"][value="expense"]');
    const editIncomeRadio = document.querySelector('#edit-form input[name="edit-type"][value="income"]');
    const closeBtn = document.getElementById("edit-close-btn");
    const cancelBtn = document.getElementById("edit-cancel-btn");
    // Встановлюємо максимальну дату
    if (editDateInput) {
        const todayStr = new Date().toISOString().split("T")[0];
        editDateInput.max = todayStr;
    }
    // Оновлення підкатегорій при зміні категорії
    if (editCategory && editSubcategory && editExpenseRadio && editIncomeRadio) {
        editCategory.addEventListener("change", () => {
            const category = editCategory.value;
            editSubcategory.innerHTML = '<option value="" disabled selected>Оберіть підкатегорію</option>';
            CATEGORY_MAP[category]?.forEach((s) => {
                const option = document.createElement("option");
                option.value = s;
                option.textContent = s;
                editSubcategory.appendChild(option);
            });
            if (EXPENSE_CATEGORIES.includes(category)) {
                editExpenseRadio.checked = true;
            }
            else if (INCOME_CATEGORIES.includes(category)) {
                editIncomeRadio.checked = true;
            }
        });
    }
    // Закриття модального вікна
    if (closeBtn) {
        closeBtn.addEventListener("click", closeEditModal);
    }
    if (cancelBtn) {
        cancelBtn.addEventListener("click", closeEditModal);
    }
    // Збереження змін
    if (editForm) {
        editForm.addEventListener("submit", (e) => {
            e.preventDefault();
            saveEdit();
        });
    }
    // Закриття при кліку поза модальним вікном
    const modal = document.getElementById("edit-modal");
    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) {
                closeEditModal();
            }
        });
    }
});
renderAll();
