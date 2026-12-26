
/* ==========================================
   ORGANIZADOR FINANCEIRO PESSOAL — 2027
   Arquivo: script.js
========================================== */

const KEY = "meuFinanceiro2027_v1";

const categories = {
  necessidades: {
    name: "Necessidades",
    percentage: 0.5
  },
  desejos: {
    name: "Desejos",
    percentage: 0.3
  },
  economias: {
    name: "Economias",
    percentage: 0.2
  }
};

// Banco de dados local
let data = load();

function load() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved
      ? JSON.parse(saved)
      : { incomes: [], expenses: [], goals: [] };
  } catch {
    return { incomes: [], expenses: [], goals: [] };
  }
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(data));
}

function money(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function monthKey(date) {
  return date.slice(0, 7);
}

function selectedMonth() {
  return document.getElementById("monthSelect")?.value ||
    "2027-01";
}

function monthRecords(records, month) {
  return records.filter(item => monthKey(item.date) === month);
}

function total(records) {
  return records.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );
}

function allMonths() {
  return Array.from({ length: 12 }, (_, i) =>
    `2027-${String(i + 1).padStart(2, "0")}`
  );
}

function monthName(month) {
  const [year, number] = month.split("-");
  return new Date(Number(year), Number(number) - 1)
    .toLocaleDateString("pt-BR", { month: "long" });
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

// Cálculos financeiros
function calculate(month) {
  const incomes = monthRecords(data.incomes, month);
  const expenses = monthRecords(data.expenses, month);

  const incomeTotal = total(incomes);

  const needs = total(
    expenses.filter(item => item.category === "necessidades")
  );

  const wants = total(
    expenses.filter(item => item.category === "desejos")
  );

  const savings = total(
    expenses.filter(item => item.category === "economias")
  );

  const expenseTotal = needs + wants + savings;

  const previousBalance = [
    ...data.incomes,
    ...data.expenses
  ].reduce((balance, item) => {
    if (monthKey(item.date) < month) {
      return balance +
        (item.type ? Number(item.amount) : -Number(item.amount));
    }
    return balance;
  }, 0);

  return {
    incomes,
    expenses,
    incomeTotal,
    needs,
    wants,
    savings,
    expenseTotal,
    previousBalance,
    finalBalance: previousBalance + incomeTotal - expenseTotal,
    budgets: {
      necessidades: incomeTotal * 0.5,
      desejos: incomeTotal * 0.3,
      economias: incomeTotal * 0.2
    }
  };
}

// Navegação entre abas
function setupNavigation() {
  document.querySelectorAll(".tab").forEach(button => {
    button.addEventListener("click", () => {
      const target = button.dataset.tab;

      document.querySelectorAll(".tab").forEach(tab => {
        tab.classList.toggle("active", tab === button);
      });

      document.querySelectorAll(".page").forEach(page => {
        page.classList.toggle(
          "active",
          page.id === target
        );
      });
    });
  });
}

// Dashboard
function renderDashboard() {
  const month = selectedMonth();
  const result = calculate(month);

  setText("mBalance", money(result.finalBalance));
  setText("mIncome", money(result.incomeTotal));
  setText("mExpenses", money(result.expenseTotal));
  setText("mSavings", money(result.savings));

  const budgetOverview = document.getElementById("budgetOverview");

  if (budgetOverview) {
    budgetOverview.innerHTML = Object.entries(categories)
      .map(([key, category]) => {
        const used = result[key === "necessidades"
          ? "needs"
          : key === "desejos"
            ? "wants"
            : "savings"];

        const limit = result.budgets[key];
        const percentage = limit > 0
          ? Math.min((used / limit) * 100, 100)
          : 0;

        return `
          <div class="budget-row">
            <div>
              <strong>${category.name}</strong>
              <span>${money(used)} / ${money(limit)}</span>
            </div>
            <div class="track">
              <div class="fill" style="width:${percentage}%"></div>
            </div>
            <small>${Math.round(percentage)}% utilizado</small>
          </div>
        `;
      }).join("");
  }

  const balanceBreakdown = document.getElementById("balanceBreakdown");

  if (balanceBreakdown) {
    balanceBreakdown.innerHTML = `
      <p>Saldo anterior: <strong>${money(result.previousBalance)}</strong></p>
      <p>Novas entradas: <strong>${money(result.incomeTotal)}</strong></p>
      <p>Despesas do mês: <strong>${money(result.expenseTotal)}</strong></p>
      <p>Saldo final: <strong>${money(result.finalBalance)}</strong></p>
    `;
  }

  const recentTable = document.getElementById("recentTable");

  if (recentTable) {
    const recent = [
      ...result.incomes.map(item => ({ ...item, kind: "Entrada" })),
      ...result.expenses.map(item => ({ ...item, kind: "Despesa" }))
    ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

    recentTable.innerHTML = recent.length
      ? recent.map(item => `
          <tr>
            <td>${item.date.split("-").reverse().join("/")}</td>
            <td>${escapeHTML(item.description)}</td>
            <td>${item.kind}</td>
            <td>${money(item.amount)}</td>
          </tr>
        `).join("")
      : `<tr><td colspan="4">Nenhum lançamento neste mês.</td></tr>`;
  }
}

// Entradas
function setupIncomeForm() {
  const form = document.getElementById("incomeForm");
  if (!form) return;

  form.addEventListener("submit", event => {
    event.preventDefault();

    const type = document.getElementById("incomeType").value;
    const amount = Number(document.getElementById("incomeAmount").value);
    const date = document.getElementById("incomeDate").value;
    const description = document.getElementById("incomeDesc").value.trim();

    if (!amount || amount <= 0 || !date) {
      alert("Preencha um valor válido e a data.");
      return;
    }

    data.incomes.push({
      id: crypto.randomUUID(),
      type,
      amount,
      date,
      description
    });

    save();
    form.reset();
    refresh();
  });
}

function renderIncomes() {
  const month = selectedMonth();
  const records = monthRecords(data.incomes, month);

  setText("incomeSummary", money(total(records)));

  const table = document.getElementById("incomeTable");
  if (!table) return;

  table.innerHTML = records.length
    ? records.map(item => `
        <tr>
          <td>${item.date.split("-").reverse().join("/")}</td>
          <td>${escapeHTML(item.description)}</td>
          <td>${escapeHTML(item.type)}</td>
          <td>${money(item.amount)}</td>
          <td>
            <button class="btn" data-delete="income" data-id="${item.id}">
              Excluir
            </button>
          </td>
        </tr>
      `).join("")
    : `<tr><td colspan="5">Nenhuma entrada registrada.</td></tr>`;
}

// Despesas
function setupExpenseForm() {
  const form = document.getElementById("expenseForm");
  if (!form) return;

  form.addEventListener("submit", event => {
    event.preventDefault();

    const category = document.getElementById("expenseCategory").value;
    const amount = Number(document.getElementById("expenseAmount").value);
    const date = document.getElementById("expenseDate").value;
    const description = document.getElementById("expenseDesc").value.trim();

    if (!amount || amount <= 0 || !date) {
      alert("Preencha um valor válido e a data.");
      return;
    }

    data.expenses.push({
      id: crypto.randomUUID(),
      category,
      amount,
      date,
      description
    });

    save();
    form.reset();
    refresh();
  });
}

function renderExpenses() {
  const month = selectedMonth();
  const records = monthRecords(data.expenses, month);
  const result = calculate(month);

  const details = document.getElementById("budgetDetails");

  if (details) {
    details.innerHTML = Object.entries(categories).map(([key, category]) => {
      const spent = key === "necessidades"
        ? result.needs
        : key === "desejos"
          ? result.wants
          : result.savings;

      const limit = result.budgets[key];
      const remaining = limit - spent;

      return `
        <div class="budget-row">
          <strong>${category.name} (${category.percentage * 100}%)</strong>
          <p>Limite: ${money(limit)}</p>
          <p>Utilizado: ${money(spent)}</p>
          <p>Disponível: ${money(remaining)}</p>
          ${remaining < 0
            ? `<small>Limite ultrapassado!</small>`
            : ""}
        </div>
      `;
    }).join("");
  }

  const table = document.getElementById("expenseTable");
  if (!table) return;

  table.innerHTML = records.length
    ? records.map(item => `
        <tr>
          <td>${item.date.split("-").reverse().join("/")}</td>
          <td>${escapeHTML(item.description)}</td>
          <td>${categories[item.category]?.name || item.category}</td>
          <td>${money(item.amount)}</td>
          <td>
            <button class="btn" data-delete="expense" data-id="${item.id}">
              Excluir
            </button>
          </td>
        </tr>
      `).join("")
    : `<tr><td colspan="5">Nenhuma despesa registrada.</td></tr>`;
}

// Metas financeiras
function setupGoalForm() {
  const form = document.getElementById("goalForm");
  if (!form) return;

  form.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("goalName").value.trim();
    const target = Number(document.getElementById("goalTarget").value);
    const saved = Number(document.getElementById("goalSaved").value);

    if (!name || target <= 0 || saved < 0) {
      alert("Confira os dados da sua meta.");
      return;
    }

    data.goals.push({
      id: crypto.randomUUID(),
      name,
      target,
      saved
    });

    save();
    form.reset();
    renderGoals();
  });
}

function renderGoals() {
  const list = document.getElementById("goalList");
  if (!list) return;

  list.innerHTML = data.goals.length
    ? data.goals.map(goal => {
        const percentage = Math.min(
          (goal.saved / goal.target) * 100,
          100
        );

        const remaining = Math.max(goal.target - goal.saved, 0);

        return `
          <div class="goal-card">
            <strong>${escapeHTML(goal.name)}</strong>
            <p>Guardado: ${money(goal.saved)}</p>
            <p>Objetivo: ${money(goal.target)}</p>
            <p>Falta: ${money(remaining)}</p>
            <div class="track">
              <div class="fill" style="width:${percentage}%"></div>
            </div>
            <small>${Math.round(percentage)}% concluído</small>
            <button class="btn" data-goal-add="${goal.id}">
              Adicionar valor
            </button>
            <button class="btn" data-goal-delete="${goal.id}">
              Excluir meta
            </button>
          </div>
        `;
      }).join("")
    : "<p>Você ainda não cadastrou nenhuma meta.</p>";
}

// Relatórios anuais
function renderReports() {
  const months = allMonths();

  let annualIncome = 0;
  let annualExpenses = 0;
  let annualSavings = 0;
  let annualBalance = 0;

  const monthly = months.map(month => {
    const result = calculate(month);

    annualIncome += result.incomeTotal;
    annualExpenses += result.expenseTotal;
    annualSavings += result.savings;
    annualBalance = result.finalBalance;

    return {
      month,
      income: result.incomeTotal,
      expenses: result.expenseTotal,
      savings: result.savings,
      balance: result.finalBalance
    };
  });

  setText("yearIncome", money(annualIncome));
  setText("yearExpenses", money(annualExpenses));
  setText("yearSavings", money(annualSavings));
  setText("yearBalance", money(annualBalance));

  const table = document.getElementById("annualTable");

  if (table) {
    table.innerHTML = monthly.map(item => `
      <tr>
        <td>${monthName(item.month)}</td>
        <td>${money(item.income)}</td>
        <td>${money(item.expenses)}</td>
        <td>${money(item.savings)}</td>
        <td>${money(item.balance)}</td>
      </tr>
    `).join("");
  }

  renderChart("incomeChart", monthly, "income");
  renderChart("expenseChart", monthly, "expenses");
}

function renderChart(id, monthly, field) {
  const container = document.getElementById(id);
  if (!container) return;

  const max = Math.max(...monthly.map(item => item[field]), 1);

  container.innerHTML = monthly.map(item => {
    const height = (item[field] / max) * 100;

    return `
      <div class="chart-column">
        <div class="chart-bar" style="height:${height}%"
          title="${money(item[field])}"></div>
        <small>${item.month.slice(5)}</small>
      </div>
    `;
  }).join("");
}

// Excluir registros
document.addEventListener("click", event => {
  const deleteButton = event.target.closest("[data-delete]");

  if (deleteButton) {
    const type = deleteButton.dataset.delete;
    const id = deleteButton.dataset.id;

    if (!confirm("Deseja excluir este lançamento?")) return;

    const key = type === "income" ? "incomes" : "expenses";
    data[key] = data[key].filter(item => item.id !== id);

    save();
    refresh();
  }

  const goalDelete = event.target.closest("[data-goal-delete]");

  if (goalDelete) {
    if (!confirm("Deseja excluir esta meta?")) return;

    data.goals = data.goals.filter(
      goal => goal.id !== goalDelete.dataset.goalDelete
    );

    save();
    renderGoals();
  }

  const goalAdd = event.target.closest("[data-goal-add]");

  if (goalAdd) {
    const goal = data.goals.find(
      item => item.id === goalAdd.dataset.goalAdd
    );

    if (!goal) return;

    const value = Number(prompt("Quanto deseja adicionar à meta?"));

    if (!value || value <= 0) return;

    goal.saved += value;
    save();
    renderGoals();
  }
});

// Exportar dados em CSV
function setupExport() {
  const button = document.getElementById("exportBtn");
  if (!button) return;

  button.addEventListener("click", () => {
    const rows = [
      ["Tipo", "Data", "Descrição", "Categoria", "Valor"]
    ];

    data.incomes.forEach(item => {
      rows.push([
        "Entrada",
        item.date,
        item.description,
        item.type,
        item.amount
      ]);
    });

    data.expenses.forEach(item => {
      rows.push([
        "Despesa",
        item.date,
        item.description,
        item.category,
        item.amount
      ]);
    });

    const csv = rows.map(row =>
      row.map(value =>
        `"${String(value ?? "").replace(/"/g, '""')}"`
      ).join(";")
    ).join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "meu-financeiro-2027.csv";
    link.click();

    URL.revokeObjectURL(url);
  });
}

// Atualizar todas as telas
function refresh() {
  renderDashboard();
  renderIncomes();
  renderExpenses();
  renderGoals();
  renderReports();
}

// Inicialização
document.addEventListener("DOMContentLoaded", () => {
  setupNavigation();
  setupIncomeForm();
  setupExpenseForm();
  setupGoalForm();
  setupExport();

  const monthSelect = document.getElementById("monthSelect");

  if (monthSelect) {
    monthSelect.addEventListener("change", refresh);

    if (!monthSelect.value) {
      monthSelect.value = "2027-01";
    }
  }

  refresh();
});