import { CATEGORY_MAP, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "./config.js";
const form = document.getElementById("transaction-form");
const categoryEl = document.getElementById("category");
const subcategoryEl = document.getElementById("subcategory");
const amountEl = document.getElementById("amount");
const dateEl = document.getElementById("date");
const expenseRadio = document.querySelector('input[name="type"][value="expense"]');
const incomeRadio = document.querySelector('input[name="type"][value="income"]');
const todayStr = new Date().toISOString().split("T")[0];
if (dateEl)
    dateEl.max = todayStr;
if (categoryEl && subcategoryEl && expenseRadio && incomeRadio) {
    categoryEl.addEventListener("change", () => {
        const c = categoryEl.value;
        subcategoryEl.innerHTML = '<option value="" disabled selected>Оберіть підкатегорію</option>';
        CATEGORY_MAP[c]?.forEach((s) => {
            const o = document.createElement("option");
            o.value = s;
            o.textContent = s;
            subcategoryEl.appendChild(o);
        });
        if (EXPENSE_CATEGORIES.includes(c)) {
            expenseRadio.checked = true;
        }
        else if (INCOME_CATEGORIES.includes(c)) {
            incomeRadio.checked = true;
        }
    });
}
function validate() {
    if (!categoryEl || !subcategoryEl || !amountEl || !dateEl || !incomeRadio)
        return;
    const c = categoryEl.value.trim();
    const s = subcategoryEl.value.trim();
    const a = parseFloat(amountEl.value);
    const d = dateEl.value.trim();
    const t = incomeRadio.checked ? "Дохід" : "Витрата";
    if (!c)
        return alert("Оберіть категорію.");
    if (!s)
        return alert("Оберіть підкатегорію.");
    if (t === "Витрата" && INCOME_CATEGORIES.includes(c))
        return alert("Ця категорія може бути лише доходом.");
    if (t === "Дохід" && EXPENSE_CATEGORIES.includes(c))
        return alert("Ця категорія не може бути доходом.");
    if (!a || a <= 0)
        return alert("Сума має бути більшою за 0.");
    if (!d)
        return alert("Оберіть дату.");
    const e = new Date(d);
    const n = new Date(todayStr);
    if (e > n)
        return alert("Дата не може бути майбутньою.");
    return { category: c, subcategory: s, amount: a, type: t, date: d };
}
function load() {
    const data = localStorage.getItem("financeData");
    if (!data)
        return [];
    try {
        return JSON.parse(data);
    }
    catch {
        return [];
    }
}
function save(d) {
    localStorage.setItem("financeData", JSON.stringify(d));
}
if (form) {
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const r = validate();
        if (!r)
            return;
        const d = load();
        d.push(r);
        save(d);
        form.reset();
        alert("Транзакцію додано!");
    });
}
