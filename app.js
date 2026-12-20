(() => {
  "use strict";

  const STORAGE_KEY = "xiaoxu-butler-state-v1";
  const MONEY = new Intl.NumberFormat("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const COMPACT_MONEY = new Intl.NumberFormat("zh-CN", {
    maximumFractionDigits: 0
  });

  const CATEGORY_META = {
    "餐饮": { icon: "i-bowl", cls: "food", color: "#f47c5f" },
    "交通": { icon: "i-train", cls: "transport", color: "#5b91b0" },
    "购物": { icon: "i-shopping", cls: "shopping", color: "#e4a644" },
    "学习": { icon: "i-book", cls: "study", color: "#4f8b76" },
    "居住": { icon: "i-home", cls: "life", color: "#7772a2" },
    "娱乐": { icon: "i-heart", cls: "entertainment", color: "#c56885" },
    "日常": { icon: "i-more", cls: "life", color: "#7e907e" },
    "工资": { icon: "i-coin", cls: "income", color: "#3e8a6c" },
    "奖金": { icon: "i-spark", cls: "income", color: "#3e8a6c" },
    "报销": { icon: "i-repeat", cls: "income", color: "#3e8a6c" },
    "其他收入": { icon: "i-coin", cls: "income", color: "#3e8a6c" },
    "其他": { icon: "i-spark", cls: "food", color: "#9aa39e" }
  };

  const EXPENSE_CATEGORIES = ["餐饮", "交通", "购物", "学习", "居住", "娱乐", "日常", "其他"];
  const INCOME_CATEGORIES = ["工资", "奖金", "报销", "其他收入"];
  const REMINDER_TYPES = ["考试", "DDL", "预约", "其他"];
  const FOCUS_MODES = {
    focus: { label: "专注", ringLabel: "FOCUS", status: "准备专注" },
    short: { label: "小憩", ringLabel: "BREAK", status: "准备小憩" },
    long: { label: "长休", ringLabel: "REST", status: "准备长休" }
  };
  const FOCUS_RING_CIRCUMFERENCE = 2 * Math.PI * 108;

  const state = loadState();
  let currentScheduleTab = "upcoming";
  let selectedFocusMode = "focus";
  let selectedFocusTask = "自由专注";
  let focusTickHandle = null;
  let editingTransactionId = null;
  let editingReminderId = null;
  let editingTodoId = null;
  let expenseType = "expense";
  let selectedCategory = "餐饮";
  let reminderType = "考试";
  let reminderOffset = 60;
  let selectedOcrCategory = "餐饮";
  let voiceContext = { mode: "transaction", from: "home" };
  let voiceRecognition = null;
  let voiceListenTimer = null;
  let voiceHasResult = false;
  let pendingVoiceIntent = null;
  let scanProcessingTimer = null;
  let scanStepTimer = null;
  let installPromptEvent = null;
  let toastTimer = null;
  let focusAudioContext = null;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function dateKey(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function parseDateKey(key) {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function addDays(date, days) {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
  }

  function startOfDay(date = new Date()) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function monthKey(date = new Date()) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
  }

  function daysInMonth(date = new Date()) {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  }

  function makeMonthDate(dayOffset) {
    const now = new Date();
    const targetDay = Math.max(1, Math.min(daysInMonth(now), now.getDate() + dayOffset));
    return dateKey(new Date(now.getFullYear(), now.getMonth(), targetDay));
  }

  function uid(prefix = "id") {
    if (window.crypto && crypto.randomUUID) return `${prefix}-${crypto.randomUUID()}`;
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function icon(id, cls = "") {
    return `<svg class="icon ${cls}" aria-hidden="true"><use href="#${id}"></use></svg>`;
  }

  function formatMoney(value, withSymbol = true) {
    return `${withSymbol ? "¥" : ""}${MONEY.format(Number(value) || 0)}`;
  }

  function formatCompactMoney(value) {
    return `¥${COMPACT_MONEY.format(Number(value) || 0)}`;
  }

  function relativeDayLabel(dateString) {
    const target = parseDateKey(dateString);
    const today = startOfDay();
    const diff = Math.round((target - today) / 86400000);
    if (diff === 0) return "今天";
    if (diff === 1) return "明天";
    if (diff === 2) return "后天";
    if (diff === -1) return "昨天";
    return `${target.getMonth() + 1}月${target.getDate()}日`;
  }

  function weekdayLabel(date) {
    return ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][date.getDay()];
  }

  function buildSeedState() {
    const now = new Date();
    const tx = [
      ["expense", 36, "餐饮", "和同事的午餐", makeMonthDate(-1), "微信支付"],
      ["expense", 28.5, "餐饮", "下午一杯拿铁", makeMonthDate(0), "支付宝"],
      ["expense", 16.5, "餐饮", "早餐", makeMonthDate(0), "微信支付"],
      ["expense", 58, "餐饮", "晚餐", makeMonthDate(-1), "微信支付"],
      ["expense", 86, "餐饮", "周末采购食材", makeMonthDate(-3), "支付宝"],
      ["expense", 42, "餐饮", "外卖", makeMonthDate(-5), "微信支付"],
      ["expense", 31, "餐饮", "食堂午餐", makeMonthDate(-7), "校园卡"],
      ["expense", 82, "餐饮", "朋友早午餐", makeMonthDate(-10), "微信支付"],
      ["expense", 8, "交通", "地铁通勤", makeMonthDate(0), "交通卡"],
      ["expense", 62, "交通", "晚间打车", makeMonthDate(-3), "支付宝"],
      ["expense", 95, "交通", "城际列车", makeMonthDate(-8), "12306"],
      ["expense", 599, "购物", "换季外套", makeMonthDate(-4), "银行卡"],
      ["expense", 480, "学习", "研究方法课程", makeMonthDate(-6), "银行卡"],
      ["expense", 288, "娱乐", "周末音乐会", makeMonthDate(-2), "支付宝"],
      ["expense", 2600, "居住", "本月房租", makeMonthDate(-18), "银行卡"],
      ["expense", 158, "日常", "生活用品补货", makeMonthDate(-9), "支付宝"],
      ["expense", 102, "日常", "手机话费", makeMonthDate(-12), "微信支付"],
      ["income", 8400, "工资", "本月实习工资", makeMonthDate(-17), "银行卡"]
    ].map(([type, amount, category, note, date, account], index) => ({
      id: `seed-tx-${index + 1}`,
      type,
      amount,
      category,
      note,
      date,
      account,
      createdAt: Date.now() - index * 1000
    }));

    const reminder = (title, type, daysLater, time, offset, note) => ({
      id: uid("rem"),
      title,
      type,
      date: dateKey(addDays(now, daysLater)),
      time,
      offset,
      note,
      done: false,
      notified: false,
      createdAt: Date.now()
    });

    return {
      version: 1,
      budget: 6000,
      transactions: tx,
      reminders: [
        reminder("传播学论文初稿", "DDL", 2, "23:59", 1440, "提交至学习通，并附上查重报告"),
        reminder("口腔科复诊", "预约", 4, "10:00", 60, "带上医保卡与既往病历"),
        reminder("市场调研方法期末考", "考试", 7, "09:00", 1440, "第三教学楼 402，记得带学生证")
      ],
      todos: [
        {
          id: "seed-todo-1",
          title: "整理论文资料 30 分钟",
          date: dateKey(now),
          done: false,
          createdAt: Date.now() - 1000
        },
        {
          id: "seed-todo-2",
          title: "确认周末行程",
          date: dateKey(now),
          done: true,
          createdAt: Date.now() - 2000
        }
      ],
      settings: {
        notificationsRequested: false
      },
      focus: {
        durations: {
          focus: 25,
          short: 5,
          long: 15
        },
        active: null,
        sessions: [
          {
            id: "seed-focus-1",
            date: dateKey(addDays(now, -1)),
            duration: 25,
            label: "论文资料整理",
            completedAt: addDays(now, -1).setHours(20, 25, 0, 0)
          },
          {
            id: "seed-focus-2",
            date: dateKey(addDays(now, -1)),
            duration: 25,
            label: "市场调研笔记",
            completedAt: addDays(now, -1).setHours(15, 50, 0, 0)
          },
          {
            id: "seed-focus-3",
            date: dateKey(addDays(now, -2)),
            duration: 25,
            label: "课程阅读",
            completedAt: addDays(now, -2).setHours(19, 30, 0, 0)
          }
        ]
      },
      createdAt: Date.now()
    };
  }

  function normalizeState(parsed) {
    if (!parsed.focus || typeof parsed.focus !== "object") {
      parsed.focus = {
        durations: { focus: 25, short: 5, long: 15 },
        active: null,
        sessions: []
      };
    }
    if (!parsed.focus.durations) {
      parsed.focus.durations = { focus: 25, short: 5, long: 15 };
    }
    if (!Array.isArray(parsed.focus.sessions)) parsed.focus.sessions = [];
    if (!Object.prototype.hasOwnProperty.call(parsed.focus, "active")) parsed.focus.active = null;
    if (!parsed.settings) parsed.settings = { notificationsRequested: false };
    if (!Array.isArray(parsed.todos)) parsed.todos = [];
    return parsed;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = buildSeedState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.transactions) || !Array.isArray(parsed.reminders)) {
        throw new Error("invalid saved state");
      }
      return normalizeState(parsed);
    } catch (error) {
      const seed = buildSeedState();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      } catch (_) {
        // The prototype still works for the current session if storage is blocked.
      }
      return seed;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      showToast("浏览器存储不可用，本次修改只保留在当前页面", "error");
    }
  }

  function showToast(message, type = "success") {
    const toast = $("#toast");
    $("#toastText").textContent = message;
    toast.classList.toggle("error", type === "error");
    const use = $("use", toast);
    use.setAttribute("href", type === "error" ? "#i-close" : "#i-check");
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
  }

  function monthTransactions() {
    const key = monthKey();
    return state.transactions.filter((tx) => tx.date.startsWith(key));
  }

  function financialSummary() {
    const txs = monthTransactions();
    const income = txs.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + Number(tx.amount), 0);
    const expense = txs.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + Number(tx.amount), 0);
    return { income, expense, balance: income - expense, txs };
  }

  function sortedPendingReminders() {
    return state.reminders
      .filter((reminder) => !reminder.done)
      .slice()
      .sort((a, b) => reminderTimestamp(a) - reminderTimestamp(b));
  }

  function sortedPendingTodos() {
    return state.todos
      .filter((todo) => !todo.done)
      .slice()
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return (a.createdAt || 0) - (b.createdAt || 0);
      });
  }

  function pendingAgendaCount() {
    return sortedPendingReminders().length + sortedPendingTodos().length;
  }

  function reminderTimestamp(reminder) {
    const date = parseDateKey(reminder.date);
    const [hours, minutes] = reminder.time.split(":").map(Number);
    date.setHours(hours, minutes, 0, 0);
    return date.getTime();
  }

  function daysUntil(dateString) {
    return Math.round((parseDateKey(dateString) - startOfDay()) / 86400000);
  }

  function renderAll() {
    renderHome();
    renderTodayPlan();
    renderLedger();
    renderSchedule();
    renderProfileState();
    renderFocus();
    updateNavBadge();
  }

  function renderHome() {
    const now = new Date();
    $("#homeDate").textContent = `${now.getMonth() + 1}月${now.getDate()}日 · ${weekdayLabel(now)}`;
    const summary = financialSummary();
    const pending = sortedPendingReminders();
    const next = pending[0];
    const todayTodoCount = state.todos.filter((todo) => !todo.done && todo.date === dateKey(now)).length;
    const totalPending = pendingAgendaCount();

    $("#homeBalance").textContent = formatMoney(summary.balance);
    $("#homePendingCount").textContent = totalPending;
    $("#navBadge").textContent = totalPending;
    $("#navBadge").style.display = totalPending ? "grid" : "none";

    if (next) {
      const diff = Math.max(0, daysUntil(next.date));
      const when = diff === 0 ? `今天 ${next.time}` : `${diff} 天后`;
      $("#homeNextHint").textContent = `最近：${when}`;
      $("#briefTitle").textContent = diff <= 1
        ? `明天有件要事，小序已经替你排好提醒。`
        : `今天很从容，只有一件事需要你上心。`;
      $("#briefCopy").textContent = diff <= 1
        ? `「${next.title}」将在${diff === 0 ? "今天" : "明天"} ${next.time} 到来，提前准备会更安心。`
        : `距离「${next.title}」还有 ${diff} 天，建议先完成资料整理。`;
    } else if (todayTodoCount) {
      $("#homeNextHint").textContent = `今日计划：${todayTodoCount} 项`;
      $("#briefTitle").textContent = "今天没有紧急期限，按你的计划慢慢推进。";
      $("#briefCopy").textContent = `还有 ${todayTodoCount} 件今日计划没有完成，做完一件就勾掉一件。`;
    } else {
      $("#homeNextHint").textContent = "目前无待办";
      $("#briefTitle").textContent = "今天的安排都完成了，好好休息。";
      $("#briefCopy").textContent = "小序会继续替你留意接下来的事务，也可以随手添加一件今日计划。";
    }

    const upcoming = pending.slice(0, 3);
    $("#homeTimeline").innerHTML = upcoming.length
      ? upcoming.map((reminder) => homeEventMarkup(reminder)).join("")
      : emptyMarkup("i-check", "今天没有待办", "有新安排时，随时告诉我");

  }

  function renderTodayPlan() {
    const todayKey = dateKey(new Date());
    const todos = state.todos
      .filter((todo) => todo.date === todayKey)
      .slice()
      .sort((a, b) => Number(a.done) - Number(b.done) || (a.createdAt || 0) - (b.createdAt || 0));
    const completed = todos.filter((todo) => todo.done).length;
    const remaining = todos.length - completed;
    const progress = todos.length ? Math.round((completed / todos.length) * 100) : 0;

    $("#todayPlanProgress").textContent = `${completed} / ${todos.length}`;
    $("#todayPlanProgressBar").style.width = `${progress}%`;
    $("#todayPlanHeadline").textContent = !todos.length
      ? "今天想把哪些事做好？"
      : remaining === 0 ? "今日计划全部完成" : `还有 ${remaining} 件事，一件一件来`;
    $("#todayPlanList").innerHTML = todos.length
      ? todos.map((todo) => `
        <div class="today-plan-row ${todo.done ? "done" : ""}" data-edit-todo="${todo.id}" role="button" tabindex="0" aria-label="编辑计划 ${escapeHtml(todo.title)}">
          <button class="today-plan-check" type="button" data-toggle-todo="${todo.id}" aria-label="${todo.done ? "恢复为待完成" : "标记为已完成"}">${icon("i-check")}</button>
          <div class="today-plan-copy">
            <b>${escapeHtml(todo.title)}</b>
            <small>${todo.done ? "已完成" : "待完成"} · 点按可修改</small>
          </div>
          <span class="today-plan-edit">${icon("i-edit")}</span>
        </div>`).join("")
      : `<div class="today-plan-empty"><span>${icon("i-spark")}</span><p>还没有计划，在下面输入一件今天想完成的事。</p></div>`;
  }

  function homeEventMarkup(reminder) {
    const date = parseDateKey(reminder.date);
    const diff = daysUntil(reminder.date);
    const typeClass = reminder.type === "DDL" ? "ddl" : reminder.type === "考试" ? "exam" : "";
    const typeSlug = reminder.type === "DDL" ? "is-ddl" : diff <= 1 ? "is-urgent" : "";
    const countdown = diff === 0 ? "今天" : diff === 1 ? "明天" : diff === 2 ? "后天" : `还有 ${diff} 天`;
    return `
      <article class="home-event ${typeSlug}" data-edit-reminder="${reminder.id}" role="button" tabindex="0" aria-label="编辑提醒 ${escapeHtml(reminder.title)}">
        <div class="event-date-tile"><b>${date.getDate()}</b><small>${weekdayLabel(date)}</small></div>
        <div class="event-copy">
          <b>${escapeHtml(reminder.title)}</b>
          <p><span class="event-type ${typeClass}">${escapeHtml(reminder.type)}</span>${reminder.time} · ${countdown}</p>
        </div>
        <button class="event-done-btn" type="button" data-complete-reminder="${reminder.id}" aria-label="完成 ${escapeHtml(reminder.title)}">${icon("i-check")}</button>
      </article>`;
  }

  function compactTransactionMarkup(tx) {
    const meta = CATEGORY_META[tx.category] || CATEGORY_META["其他"];
    const sign = tx.type === "income" ? "+" : "-";
    return `
      <div class="compact-row" data-edit-transaction="${tx.id}" role="button" tabindex="0" aria-label="编辑账单 ${escapeHtml(tx.note || tx.category)}">
        <span class="tx-icon ${meta.cls}">${icon(meta.icon)}</span>
        <div><b>${escapeHtml(tx.note || tx.category)}</b><small>${escapeHtml(tx.category)} · ${relativeDayLabel(tx.date)}</small></div>
        <span class="compact-amount ${tx.type}">${sign}${formatMoney(tx.amount)}</span>
      </div>`;
  }

  function emptyMarkup(iconName, title, copy) {
    return `<div class="empty-state"><span>${icon(iconName)}</span><b>${title}</b><p>${copy}</p></div>`;
  }

  function sortTransactions(a, b) {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return (b.createdAt || 0) - (a.createdAt || 0);
  }

  function renderLedger() {
    const now = new Date();
    const summary = financialSummary();
    const budgetSpent = summary.expense;
    const budgetPctRaw = state.budget > 0 ? Math.min(100, Math.round((budgetSpent / state.budget) * 100)) : 100;
    const budgetRemaining = state.budget - budgetSpent;

    $("#ledgerMonthTitle").textContent = `${now.getMonth() + 1}月收支`;
    $("#ledgerMonthChip").textContent = `${now.getFullYear()}.${pad(now.getMonth() + 1)}`;
    $("#ledgerBalance").textContent = formatMoney(summary.balance);
    $("#ledgerIncome").textContent = formatMoney(summary.income);
    $("#ledgerExpense").textContent = formatMoney(summary.expense);
    $("#ledgerInsight").textContent = summary.expense <= state.budget
      ? `本月预算还剩 ${formatCompactMoney(budgetRemaining)}。餐饮与学习类支出清晰，照这个节奏月底会很从容。`
      : `本月已超出预算 ${formatCompactMoney(Math.abs(budgetRemaining))}，接下来可以优先留意餐饮与购物支出。`;

    $("#budgetRemaining").textContent = `${budgetRemaining >= 0 ? "" : "-"}${formatCompactMoney(Math.abs(budgetRemaining))}`;
    $("#budgetSpent").textContent = formatCompactMoney(budgetSpent);
    $("#budgetTotal").textContent = formatCompactMoney(state.budget);
    $("#budgetRing").style.setProperty("--p", `${budgetPctRaw}%`);
    $("#budgetRing b").textContent = `${budgetPctRaw}%`;
    $("#budgetProgress").style.width = `${budgetPctRaw}%`;

    renderWeekBars();
    renderCategories();
    renderLedgerTransactions();
    renderReport();
  }

  function renderWeekBars() {
    const today = startOfDay();
    const days = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));
    const values = days.map((date) => {
      const key = dateKey(date);
      return state.transactions
        .filter((tx) => tx.type === "expense" && tx.date === key)
        .reduce((sum, tx) => sum + Number(tx.amount), 0);
    });
    const maxValue = Math.max(...values, 1);
    const total = values.reduce((sum, value) => sum + value, 0);
    $("#weekTotal").textContent = formatMoney(total);
    $("#weekBars").innerHTML = values.map((value, index) => {
      const height = value > 0 ? Math.max(8, Math.round((value / maxValue) * 72)) : 4;
      return `<i class="spark-bar ${index === 6 ? "is-today" : ""}" style="height:${height}px" data-value="${value ? COMPACT_MONEY.format(value) : ""}"></i>`;
    }).join("");
    $("#weekLabels").innerHTML = days.map((date, index) => `<span>${index === 6 ? "今天" : weekdayLabel(date).replace("周", "")}</span>`).join("");
  }

  function categoryTotals() {
    const map = new Map();
    monthTransactions().filter((tx) => tx.type === "expense").forEach((tx) => {
      map.set(tx.category, (map.get(tx.category) || 0) + Number(tx.amount));
    });
    return Array.from(map, ([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }

  function renderCategories() {
    const cats = categoryTotals();
    const total = cats.reduce((sum, item) => sum + item.amount, 0) || 1;
    $("#categoryCount").textContent = `${cats.length} 个分类`;
    $("#categoryList").innerHTML = cats.length
      ? cats.map((item) => {
        const meta = CATEGORY_META[item.category] || CATEGORY_META["其他"];
        const pct = Math.round((item.amount / total) * 100);
        return `
          <div class="category-row">
            <span class="tx-icon ${meta.cls}">${icon(meta.icon)}</span>
            <div class="category-copy">
              <div><b>${escapeHtml(item.category)}</b><span>${pct}%</span></div>
              <div class="category-bar"><i style="width:${pct}%;--cat-color:${meta.color}"></i></div>
            </div>
            <span class="category-value">${formatCompactMoney(item.amount)}</span>
          </div>`;
      }).join("")
      : emptyMarkup("i-wallet", "本月还没有支出", "记下一笔后，这里会出现分类");
  }

  function renderLedgerTransactions() {
    const txs = monthTransactions().slice().sort(sortTransactions);
    if (!txs.length) {
      $("#ledgerTransactions").innerHTML = emptyMarkup("i-wallet", "还没有本月记录", "点右上角加号记下第一笔");
      return;
    }

    const groups = new Map();
    txs.forEach((tx) => {
      if (!groups.has(tx.date)) groups.set(tx.date, []);
      groups.get(tx.date).push(tx);
    });

    let html = "";
    groups.forEach((items, date) => {
      const dateObj = parseDateKey(date);
      const dayTotal = items.reduce((sum, tx) => sum + (tx.type === "expense" ? Number(tx.amount) : -Number(tx.amount)), 0);
      html += `<div class="transaction-day-label">${relativeDayLabel(date)} · ${dateObj.getMonth() + 1}月${dateObj.getDate()}日 <span style="float:right">${dayTotal >= 0 ? "支出" : "收入"} ${formatMoney(Math.abs(dayTotal))}</span></div>`;
      html += items.map((tx) => transactionRowMarkup(tx)).join("");
    });
    $("#ledgerTransactions").innerHTML = html;
  }

  function transactionRowMarkup(tx) {
    const meta = CATEGORY_META[tx.category] || CATEGORY_META["其他"];
    const sign = tx.type === "income" ? "+" : "-";
    return `
      <div class="transaction-row" data-edit-transaction="${tx.id}" role="button" tabindex="0" aria-label="编辑账单 ${escapeHtml(tx.note || tx.category)}">
        <span class="tx-icon ${meta.cls}">${icon(meta.icon)}</span>
        <div><b>${escapeHtml(tx.note || tx.category)}</b><small>${escapeHtml(tx.category)} · ${escapeHtml(tx.account || "其他账户")}</small></div>
        <span class="transaction-amount ${tx.type}">${sign}${formatMoney(tx.amount)}</span>
      </div>`;
  }

  function renderSchedule() {
    renderWeekDays();
    const pending = sortedPendingReminders();
    const pendingTodos = sortedPendingTodos();
    const done = state.reminders.filter((reminder) => reminder.done)
      .slice()
      .sort((a, b) => reminderTimestamp(b) - reminderTimestamp(a));
    const doneTodos = state.todos.filter((todo) => todo.done)
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
    const current = currentScheduleTab === "upcoming" ? pending : done;
    const currentTodos = currentScheduleTab === "upcoming" ? pendingTodos : doneTodos;
    const pendingTotal = pending.length + pendingTodos.length;
    const upcomingCount = pending.filter((item) => daysUntil(item.date) <= 7).length
      + pendingTodos.filter((todo) => daysUntil(todo.date) <= 7).length;

    $("#pendingTabCount").textContent = pendingTotal;
    $("#scheduleSummaryTitle").textContent = pendingTotal
      ? `近期有 ${upcomingCount} 件待办事务`
      : "近期没有待办事项";
    if (pending[0]) {
      const diff = Math.max(0, daysUntil(pending[0].date));
      $("#scheduleSummaryCopy").textContent = diff === 0 ? `下一件是今天 ${pending[0].time}` : `最近一件在 ${diff} 天后 · ${pending[0].title}`;
    } else if (pendingTodos[0]) {
      const diff = Math.max(0, daysUntil(pendingTodos[0].date));
      $("#scheduleSummaryCopy").textContent = diff === 0 ? `今天还有 ${pendingTodos.filter((todo) => todo.date === dateKey(new Date())).length} 项计划` : `最近计划在 ${diff} 天后 · ${pendingTodos[0].title}`;
    } else {
      $("#scheduleSummaryCopy").textContent = "可以安心享受自己的时间";
    }

    $$("[data-schedule-tab]").forEach((button) => {
      button.classList.toggle("active", button.dataset.scheduleTab === currentScheduleTab);
    });

    if (!current.length && !currentTodos.length) {
      $("#scheduleGroups").innerHTML = emptyMarkup(
        currentScheduleTab === "upcoming" ? "i-spark" : "i-check",
        currentScheduleTab === "upcoming" ? "暂时没有待办" : "还没有完成记录",
        currentScheduleTab === "upcoming" ? "可以在首页今日计划中手动记录，也可以添加考试、DDL 和预约" : "完成后点一下圆圈，就会收进这里"
      );
      return;
    }

    const groups = new Map();
    const groupLabelForDate = (date) => {
      const diff = daysUntil(date);
      if (diff < 0) return "已过期";
      if (diff === 0) return "今天";
      if (diff === 1) return "明天";
      if (diff <= 7) return "未来 7 天";
      if (diff <= 30) return "这个月";
      return "之后";
    };
    currentTodos.forEach((todo) => {
      const label = groupLabelForDate(todo.date);
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push({ kind: "todo", item: todo });
    });
    current.forEach((reminder) => {
      const label = groupLabelForDate(reminder.date);
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push({ kind: "reminder", item: reminder });
    });

    $("#scheduleGroups").innerHTML = Array.from(groups, ([label, entries]) => `
      <section class="schedule-group">
        <div class="schedule-group-title">${label}<span>${entries.length} 项</span></div>
        ${entries.map((entry) => entry.kind === "todo" ? todoScheduleCardMarkup(entry.item) : scheduleCardMarkup(entry.item)).join("")}
      </section>
    `).join("");
  }

  function renderWeekDays() {
    const today = startOfDay();
    const mondayOffset = today.getDay() === 0 ? -6 : 1 - today.getDay();
    const monday = addDays(today, mondayOffset);
    const eventDates = new Set([
      ...state.reminders.filter((reminder) => !reminder.done).map((reminder) => reminder.date),
      ...state.todos.filter((todo) => !todo.done).map((todo) => todo.date)
    ]);
    $("#weekDays").innerHTML = Array.from({ length: 7 }, (_, index) => {
      const day = addDays(monday, index);
      const isToday = dateKey(day) === dateKey(today);
      const hasEvent = eventDates.has(dateKey(day));
      return `<div class="week-day ${isToday ? "today" : ""} ${hasEvent ? "has-event" : ""}"><small>${weekdayLabel(day).replace("周", "")}</small><b>${day.getDate()}</b></div>`;
    }).join("");
  }

  function scheduleCardMarkup(reminder) {
    const date = parseDateKey(reminder.date);
    const diff = daysUntil(reminder.date);
    const typeSlug = reminder.type === "考试" ? "exam" : reminder.type === "DDL" ? "ddl" : "";
    const countdown = reminder.done
      ? "已完成"
      : diff < 0 ? "已过期" : diff === 0 ? "就是今天" : diff === 1 ? "明天" : `还有 ${diff} 天`;
    return `
      <article class="schedule-card ${typeSlug} ${reminder.done ? "done" : ""}" data-edit-reminder="${reminder.id}" role="button" tabindex="0" aria-label="编辑提醒 ${escapeHtml(reminder.title)}">
        <div class="schedule-time"><b>${escapeHtml(reminder.time)}</b><small>${date.getMonth() + 1}/${date.getDate()} ${weekdayLabel(date)}</small></div>
        <div class="schedule-main">
          <h3>${escapeHtml(reminder.title)}</h3>
          <p>${icon("i-pin")}${escapeHtml(reminder.note || "未填写地点与备注")}</p>
          <div class="schedule-tags">
            <span>${escapeHtml(reminder.type)}</span>
            <span class="${!reminder.done && diff <= 1 ? "urgent" : ""}">${countdown}</span>
            <span>提前 ${formatOffset(reminder.offset)}</span>
          </div>
        </div>
        <button class="schedule-check" type="button" data-complete-reminder="${reminder.id}" aria-label="${reminder.done ? "恢复为待完成" : "标记为已完成"}">${icon("i-check")}</button>
      </article>`;
  }

  function todoScheduleCardMarkup(todo) {
    const date = parseDateKey(todo.date);
    const diff = daysUntil(todo.date);
    const countdown = todo.done
      ? "已完成"
      : diff < 0 ? "已过期" : diff === 0 ? "就是今天" : diff === 1 ? "明天" : `还有 ${diff} 天`;
    return `
      <article class="schedule-card todo-schedule-card ${todo.done ? "done" : ""}" data-edit-todo="${todo.id}" role="button" tabindex="0" aria-label="编辑计划 ${escapeHtml(todo.title)}">
        <div class="schedule-time"><b>计划</b><small>${date.getMonth() + 1}/${date.getDate()} ${weekdayLabel(date)}</small></div>
        <div class="schedule-main">
          <h3>${escapeHtml(todo.title)}</h3>
          <p>${icon("i-edit")}手动待办 · 点按可修改或删除</p>
          <div class="schedule-tags">
            <span>今日计划</span>
            <span class="${!todo.done && diff <= 1 ? "urgent" : ""}">${countdown}</span>
          </div>
        </div>
        <button class="schedule-check" type="button" data-toggle-todo="${todo.id}" aria-label="${todo.done ? "恢复为待完成" : "标记为已完成"}">${icon("i-check")}</button>
      </article>`;
  }

  function formatOffset(minutes) {
    const value = Number(minutes) || 0;
    if (value >= 1440) return `${Math.round(value / 1440)} 天`;
    if (value >= 60) return `${Math.round(value / 60)} 小时`;
    return `${value} 分钟`;
  }

  /* 番茄专注 */
  function focusDurationSeconds(mode) {
    const minutes = Number(state.focus.durations?.[mode]) || 0;
    const fallback = mode === "focus" ? 25 : mode === "short" ? 5 : 15;
    return (minutes > 0 ? minutes : fallback) * 60;
  }

  function focusRemainingSeconds(mode = selectedFocusMode) {
    const active = state.focus.active;
    if (!active || active.mode !== mode) return focusDurationSeconds(mode);
    if (active.running) {
      return Math.max(0, Math.ceil((Number(active.targetAt) - Date.now()) / 1000));
    }
    return Math.max(0, Number(active.remainingSec) || 0);
  }

  function formatFocusTime(totalSeconds) {
    const seconds = Math.max(0, Math.round(totalSeconds));
    const minutesPart = Math.floor(seconds / 60);
    return `${pad(minutesPart)}:${pad(seconds % 60)}`;
  }

  function renderFocus() {
    const active = state.focus.active;
    const mode = active?.mode || selectedFocusMode;
    selectedFocusMode = mode;
    const durationSec = focusDurationSeconds(mode);
    const remainingSec = focusRemainingSeconds(mode);
    const meta = FOCUS_MODES[mode];
    const progress = Math.min(1, Math.max(0, (durationSec - remainingSec) / durationSec));

    $$("#focusModeTabs [data-focus-mode]").forEach((button) => {
      const buttonMode = button.dataset.focusMode;
      button.classList.toggle("active", buttonMode === mode);
      const minutes = Math.round(focusDurationSeconds(buttonMode) / 60);
      $("span", button).textContent = `${minutes} 分钟`;
    });

    renderFocusTaskOptions();
    updateFocusDisplay(mode, remainingSec, durationSec, progress, meta);
    renderFocusStats();
    renderFocusHistory();
    renderHomeFocusCard();
  }

  function renderFocusTaskOptions() {
    const select = $("#focusTaskSelect");
    if (!select) return;
    const active = state.focus.active;
    const pendingTitles = sortedPendingReminders().map((reminder) => reminder.title);
    const todoTitles = sortedPendingTodos().map((todo) => todo.title);
    const choices = ["自由专注", ...new Set([...todoTitles, ...pendingTitles])];
    const desired = active?.label || selectedFocusTask || "自由专注";
    if (!choices.includes(desired)) choices.push(desired);
    select.innerHTML = choices.map((choice) => `<option value="${escapeHtml(choice)}">${escapeHtml(choice)}</option>`).join("");
    select.value = desired;
    select.disabled = Boolean(active);
    if (!active) selectedFocusTask = desired;
  }

  function updateFocusDisplay(mode, remainingSec, durationSec, progress, meta) {
    const active = state.focus.active;
    const timeText = formatFocusTime(remainingSec);
    const isRunning = Boolean(active?.running);
    const isPaused = Boolean(active && !active.running);
    const stateText = isRunning
      ? mode === "focus" ? "正在专注，保持当下" : "放松一下，不必赶路"
      : isPaused ? "已暂停，随时继续" : "准备好了就开始";
    const statusText = isRunning
      ? mode === "focus" ? "正在专注" : mode === "short" ? "正在小憩" : "正在长休"
      : isPaused ? "计时已暂停" : meta.status;

    $("#focusTimeDisplay").textContent = timeText;
    $("#focusStateDisplay").textContent = stateText;
    $("#focusRingLabel").textContent = meta.ringLabel;
    $("#focusModeStatus").textContent = statusText;
    $("#focusModeStatus").previousElementSibling?.classList.toggle("running", isRunning);
    $("#focusRunningLabel").textContent = active?.label || selectedFocusTask || "自由专注";
    $("#focusRingProgress").style.strokeDashoffset = String(FOCUS_RING_CIRCUMFERENCE * progress);
    const orbitDot = $(".focus-orbit-dot");
    if (orbitDot) orbitDot.style.transform = `translateX(-50%) rotate(${progress * 360}deg)`;

    const button = $("#focusToggleBtn");
    button.classList.toggle("pause", isRunning);
    const buttonLabel = isRunning
      ? mode === "focus" ? "暂停一下" : "暂停休息"
      : isPaused ? "继续计时" : mode === "focus" ? "开始专注" : mode === "short" ? "开始小憩" : "开始长休";
    $("b", button).textContent = buttonLabel;
    $("use", button).setAttribute("href", isRunning ? "#i-pause" : "#i-clock");

    if (active) {
      document.title = isRunning
        ? `${timeText} · ${active.label || meta.label} | 小序`
        : `${timeText} · 已暂停 | 小序`;
    } else {
      document.title = "小序 · 私人管家";
    }
  }

  function renderHomeFocusCard() {
    const active = state.focus.active;
    const todaySessions = state.focus.sessions.filter((session) => session.date === dateKey(new Date()));
    const todayCount = todaySessions.length;
    $("#homeFocusBadge").textContent = `今日 ${todayCount} 个`;
    if (active?.running) {
      $("#homeFocusTitle").textContent = `${formatFocusTime(focusRemainingSeconds(active.mode))} · ${FOCUS_MODES[active.mode].label}中`;
      $("#homeFocusSub").textContent = `${active.label || "自由专注"} · 点一下查看`;
    } else if (active) {
      $("#homeFocusTitle").textContent = `${formatFocusTime(focusRemainingSeconds(active.mode))} · 已暂停`;
      $("#homeFocusSub").textContent = `${active.label || "自由专注"} · 回来继续`;
    } else {
      $("#homeFocusTitle").textContent = `25:00 · 番茄专注`;
      $("#homeFocusSub").textContent = "把一件事，只做 25 分钟";
    }
  }

  function focusStreakDays() {
    const activeDates = new Set(state.focus.sessions.map((session) => session.date));
    let cursor = startOfDay(new Date());
    if (!activeDates.has(dateKey(cursor))) cursor = addDays(cursor, -1);
    let streak = 0;
    while (activeDates.has(dateKey(cursor))) {
      streak += 1;
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  function renderFocusStats() {
    const now = new Date();
    const todayKey = dateKey(now);
    const todaySessions = state.focus.sessions.filter((session) => session.date === todayKey);
    const minutes = todaySessions.reduce((sum, session) => sum + Number(session.duration || 0), 0);
    $("#focusTodayDate").textContent = `${now.getMonth() + 1}月${now.getDate()}日`;
    $("#focusTodayCount").textContent = todaySessions.length;
    $("#focusTodayMinutes").textContent = Math.round(minutes);
    $("#focusStreak").textContent = focusStreakDays();
  }

  function renderFocusHistory() {
    const sessions = state.focus.sessions
      .slice()
      .sort((a, b) => Number(b.completedAt) - Number(a.completedAt))
      .slice(0, 5);
    $("#focusHistory").innerHTML = sessions.length
      ? sessions.map((session) => {
        const completed = new Date(Number(session.completedAt));
        return `
          <div class="focus-history-row">
            <span>${icon("i-timer")}</span>
            <div><b>${escapeHtml(session.label || "自由专注")}</b><small>${relativeDayLabel(session.date)} · ${pad(completed.getHours())}:${pad(completed.getMinutes())}</small></div>
            <strong>${Math.round(Number(session.duration) || 0)} 分钟</strong>
          </div>`;
      }).join("")
      : emptyMarkup("i-timer", "还没有专注记录", "开始一轮 25 分钟番茄钟吧");
  }

  function primeFocusAudio() {
    if (focusAudioContext) {
      if (focusAudioContext.state === "suspended") focusAudioContext.resume().catch(() => {});
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    try {
      focusAudioContext = new AudioContextClass();
    } catch (_) {
      focusAudioContext = null;
    }
  }

  function playFocusChime() {
    primeFocusAudio();
    if (!focusAudioContext) return;
    try {
      const start = focusAudioContext.currentTime + 0.03;
      [0, 0.18, 0.36].forEach((delay, index) => {
        const oscillator = focusAudioContext.createOscillator();
        const gain = focusAudioContext.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = [523.25, 659.25, 783.99][index];
        gain.gain.setValueAtTime(0.0001, start + delay);
        gain.gain.exponentialRampToValueAtTime(0.13, start + delay + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + delay + 0.18);
        oscillator.connect(gain);
        gain.connect(focusAudioContext.destination);
        oscillator.start(start + delay);
        oscillator.stop(start + delay + 0.2);
      });
    } catch (_) {}
  }

  function toggleFocusTimer() {
    primeFocusAudio();
    let active = state.focus.active;
    if (!active) {
      const durationSec = focusDurationSeconds(selectedFocusMode);
      active = {
        mode: selectedFocusMode,
        durationSec,
        remainingSec: durationSec,
        running: true,
        targetAt: Date.now() + durationSec * 1000,
        label: selectedFocusTask || "自由专注",
        startedAt: Date.now()
      };
      state.focus.active = active;
    } else if (active.running) {
      active.remainingSec = focusRemainingSeconds(active.mode);
      active.running = false;
      active.targetAt = null;
    } else {
      active.running = true;
      active.targetAt = Date.now() + Math.max(1, Number(active.remainingSec)) * 1000;
    }
    saveState();
    renderAll();
    startFocusTicker();
  }

  function resetFocusTimer() {
    const hadActiveTimer = Boolean(state.focus.active);
    state.focus.active = null;
    saveState();
    renderAll();
    if (hadActiveTimer) showToast("本轮计时已重置");
  }

  function switchFocusMode(mode) {
    if (!FOCUS_MODES[mode]) return;
    const active = state.focus.active;
    if (active?.running) {
      showToast("先暂停或重置当前计时，再切换模式", "error");
      return;
    }
    state.focus.active = null;
    selectedFocusMode = mode;
    saveState();
    renderAll();
  }

  function focusNextMode(currentMode) {
    if (currentMode !== "focus") return "focus";
    const todayKey = dateKey(new Date());
    const completedToday = state.focus.sessions.filter((session) => session.date === todayKey).length;
    return (completedToday + 1) % 4 === 0 ? "long" : "short";
  }

  function skipFocusStage() {
    const active = state.focus.active;
    const currentMode = active?.mode || selectedFocusMode;
    selectedFocusMode = focusNextMode(currentMode);
    state.focus.active = null;
    saveState();
    renderAll();
    showToast(currentMode === "focus"
      ? `已跳过本轮专注，接下来${FOCUS_MODES[selectedFocusMode].label}`
      : "休息结束，准备下一轮专注");
  }

  function completeFocusStage() {
    const active = state.focus.active;
    if (!active || !active.running) return;
    const completedMode = active.mode;
    const finishedAt = Date.now();
    const nextMode = focusNextMode(completedMode);
    if (completedMode === "focus") {
      state.focus.sessions.push({
        id: uid("focus"),
        date: dateKey(new Date(finishedAt)),
        duration: Math.round(Number(active.durationSec) / 60),
        label: active.label || "自由专注",
        completedAt: finishedAt
      });
    }
    selectedFocusMode = nextMode;
    state.focus.active = null;
    saveState();
    renderAll();
    playFocusChime();
    if (navigator.vibrate) navigator.vibrate([120, 80, 160]);
    const wasFocus = completedMode === "focus";
    showToast(wasFocus
      ? `完成一个番茄！接下来${FOCUS_MODES[selectedFocusMode].label} ${Math.round(focusDurationSeconds(selectedFocusMode) / 60)} 分钟`
      : "休息结束，准备好再开始下一轮专注");
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(wasFocus ? "一个番茄完成了" : "休息结束", {
          body: wasFocus ? `「${active.label || "自由专注"}」已专注 ${Math.round(active.durationSec / 60)} 分钟，起来活动一下吧。` : "准备好后，再开启下一轮专注。",
          tag: "xiaoxu-focus"
        });
      } catch (_) {}
    }
  }

  function tickFocusTimer() {
    const active = state.focus.active;
    if (!active || !active.running) return;
    const remaining = focusRemainingSeconds(active.mode);
    if (remaining <= 0) {
      completeFocusStage();
      return;
    }
    const durationSec = Number(active.durationSec) || focusDurationSeconds(active.mode);
    const progress = Math.min(1, Math.max(0, (durationSec - remaining) / durationSec));
    updateFocusDisplay(active.mode, remaining, durationSec, progress, FOCUS_MODES[active.mode]);
    renderHomeFocusCard();
  }

  function startFocusTicker() {
    if (focusTickHandle) return;
    focusTickHandle = setInterval(tickFocusTimer, 250);
  }

  function renderProfileState() {
    const granted = "Notification" in window && Notification.permission === "granted";
    const denied = "Notification" in window && Notification.permission === "denied";
    const toggle = $("#notificationToggle");
    toggle.classList.toggle("on", granted);
    $("#notificationDesc").textContent = granted
      ? "已开启；本页打开时会到点通知"
      : denied ? "浏览器已阻止通知，请在浏览器设置中开启" : "开启后，本页打开时到点提醒";
  }

  function updateNavBadge() {
    const count = pendingAgendaCount();
    const badge = $("#navBadge");
    badge.textContent = count;
    badge.style.display = count ? "grid" : "none";
  }

  function navigate(screenName) {
    const target = $(`#screen-${screenName}`);
    if (!target) return;
    $("#app").classList.toggle("focus-mode", screenName === "focus");
    $$(".screen").forEach((screen) => screen.classList.toggle("active", screen === target));
    $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.nav === screenName));
    $("#screens").scrollTop = 0;
    target.scrollTop = 0;
    if (screenName === "ledger") renderLedger();
    if (screenName === "schedule") renderSchedule();
    if (screenName === "focus") {
      renderFocus();
      startFocusTicker();
    }
  }

  function openLayer(id) {
    const layer = $(`#${id}Layer`) || $(`#${id}`);
    if (!layer) return;
    layer.classList.add("open");
    layer.setAttribute("aria-hidden", "false");
  }

  function closeLayer(id) {
    const layer = $(`#${id}Layer`) || $(`#${id}`);
    if (!layer) return;
    layer.classList.remove("open");
    layer.setAttribute("aria-hidden", "true");
  }

  function closeAddMenu() {
    closeLayer("addMenu");
    $("#centerAddBtn").classList.remove("open");
  }

  function openAddMenu() {
    openLayer("addMenu");
    $("#centerAddBtn").classList.add("open");
  }

  function resetExpenseForm(options = {}) {
    expenseType = options.type || "expense";
    selectedCategory = options.category || (expenseType === "income" ? "工资" : "餐饮");
    $("#transactionAmount").value = options.amount ?? "";
    $("#transactionNote").value = options.note || "";
    $("#transactionDate").value = options.date || dateKey(new Date());
    $("#transactionAccount").value = options.account || (expenseType === "income" ? "银行卡" : "微信支付");
    updateExpenseTabs();
    renderCategoryPicker();
    $("#voiceInlineHint").textContent = "例：“午餐花了 28 元”";
  }

  function openExpense(options = {}) {
    closeAddMenu();
    const existing = options.editId
      ? state.transactions.find((transaction) => transaction.id === options.editId)
      : null;
    editingTransactionId = existing?.id || null;
    resetExpenseForm(existing || options);
    $("#deleteTransactionBtn").hidden = !existing;
    $("#saveTransactionPrimary span").textContent = existing ? "保存修改" : "保存这笔记录";
    openLayer("expense");
    setTimeout(() => $("#transactionAmount").focus(), 360);
  }

  function updateExpenseTabs() {
    $$("[data-tx-type]").forEach((button) => {
      button.classList.toggle("active", button.dataset.txType === expenseType);
    });
    $("#expenseTitle").textContent = editingTransactionId
      ? expenseType === "income" ? "编辑这笔收入" : "编辑这笔支出"
      : expenseType === "income" ? "记一笔收入" : "记一笔支出";
  }

  function renderCategoryPicker() {
    const categories = expenseType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!categories.includes(selectedCategory)) selectedCategory = categories[0];
    $("#categoryPicker").innerHTML = categories.map((category) => {
      const meta = CATEGORY_META[category] || CATEGORY_META["其他"];
      return `<button class="category-option ${category === selectedCategory ? "active" : ""}" type="button" data-category="${category}">
        <span>${icon(meta.icon)}</span>${category}
      </button>`;
    }).join("");
  }

  function saveTransaction() {
    const amount = Number($("#transactionAmount").value);
    const note = $("#transactionNote").value.trim();
    const date = $("#transactionDate").value;
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast("请先填写正确的金额", "error");
      $("#transactionAmount").focus();
      return;
    }
    if (!date) {
      showToast("请选择这笔记录的日期", "error");
      return;
    }
    const existing = editingTransactionId
      ? state.transactions.find((transaction) => transaction.id === editingTransactionId)
      : null;
    const transaction = {
      id: existing?.id || uid("tx"),
      type: expenseType,
      amount: Math.round(amount * 100) / 100,
      category: selectedCategory,
      note: note || selectedCategory,
      date,
      account: $("#transactionAccount").value,
      createdAt: existing?.createdAt || Date.now()
    };
    if (existing) Object.assign(existing, transaction);
    else state.transactions.push(transaction);
    saveState();
    renderAll();
    closeLayer("expense");
    editingTransactionId = null;
    showToast(existing
      ? `已更新这笔${expenseType === "income" ? "收入" : "支出"}为 ${formatMoney(amount)}`
      : `${expenseType === "income" ? "收入" : "支出"} ${formatMoney(amount)} 已记好`);
  }

  function deleteEditingTransaction() {
    const transaction = state.transactions.find((item) => item.id === editingTransactionId);
    if (!transaction) return;
    const label = transaction.note || transaction.category;
    if (!window.confirm(`确定删除「${label}」这笔记录吗？删除后预算和月报会同步更新。`)) return;
    state.transactions = state.transactions.filter((item) => item.id !== editingTransactionId);
    editingTransactionId = null;
    saveState();
    renderAll();
    closeLayer("expense");
    showToast(`已删除「${label}」这笔记录`);
  }

  function resetReminderForm(options = {}) {
    reminderType = options.type || "其他";
    reminderOffset = options.offset ?? 60;
    $("#reminderTitleInput").value = options.title || "";
    $("#reminderDateInput").value = options.date || makeDateForOffset(1);
    $("#reminderTimeInput").value = options.time || "09:00";
    $("#reminderNoteInput").value = options.note || "";
    renderReminderTypePicker();
    renderReminderOffsetPicker();
  }

  function makeDateForOffset(days) {
    return dateKey(addDays(new Date(), days));
  }

  function openReminder(options = {}) {
    closeAddMenu();
    const existing = options.editId
      ? state.reminders.find((reminder) => reminder.id === options.editId)
      : null;
    editingReminderId = existing?.id || null;
    resetReminderForm(existing || options);
    $("#reminderTitle").textContent = existing ? "编辑待办" : "新提醒";
    $("#deleteReminderBtn").hidden = !existing;
    $("#saveReminderPrimary span").textContent = existing ? "保存修改" : "交给小序记住";
    openLayer("reminder");
    setTimeout(() => $("#reminderTitleInput").focus(), 360);
  }

  function renderReminderTypePicker() {
    $$("#reminderTypePicker [data-reminder-type]").forEach((button) => {
      button.classList.toggle("active", button.dataset.reminderType === reminderType);
    });
  }

  function renderReminderOffsetPicker() {
    $$("#reminderOffsetPicker [data-offset]").forEach((button) => {
      button.classList.toggle("active", Number(button.dataset.offset) === Number(reminderOffset));
    });
  }

  function saveReminder() {
    const title = $("#reminderTitleInput").value.trim();
    const date = $("#reminderDateInput").value;
    const time = $("#reminderTimeInput").value;
    if (!title) {
      showToast("先告诉小序要提醒你什么事", "error");
      $("#reminderTitleInput").focus();
      return;
    }
    if (!date || !time) {
      showToast("请补全提醒日期和时间", "error");
      return;
    }
    const timestamp = new Date(parseDateKey(date).setHours(...time.split(":").map(Number), 0, 0)).getTime();
    const existing = editingReminderId
      ? state.reminders.find((reminder) => reminder.id === editingReminderId)
      : null;
    if (!existing && timestamp < Date.now()) {
      showToast("这个时间已经过去了，请选择稍后的时间", "error");
      return;
    }
    const changedSchedule = !existing || existing.date !== date || existing.time !== time || Number(existing.offset) !== Number(reminderOffset);
    const reminder = {
      id: existing?.id || uid("rem"),
      title,
      type: reminderType,
      date,
      time,
      offset: reminderOffset,
      note: $("#reminderNoteInput").value.trim(),
      done: existing?.done || false,
      notified: changedSchedule ? timestamp < Date.now() : Boolean(existing?.notified),
      createdAt: existing?.createdAt || Date.now()
    };
    if (existing) Object.assign(existing, reminder);
    else state.reminders.push(reminder);
    saveState();
    renderAll();
    closeLayer("reminder");
    editingReminderId = null;
    showToast(existing
      ? `已更新待办「${title}」`
      : `已记住「${title}」，会提前 ${formatOffset(reminderOffset)}提醒你`);
    scheduleNotificationCheck();
  }

  function deleteEditingReminder() {
    const reminder = state.reminders.find((item) => item.id === editingReminderId);
    if (!reminder) return;
    if (!window.confirm(`确定删除待办「${reminder.title}」吗？删除后无法恢复。`)) return;
    state.reminders = state.reminders.filter((item) => item.id !== editingReminderId);
    editingReminderId = null;
    saveState();
    renderAll();
    closeLayer("reminder");
    showToast(`已删除待办「${reminder.title}」`);
  }

  function addTodayPlanTodo(title) {
    const cleanTitle = String(title || "").trim();
    if (!cleanTitle) {
      showToast("先写下今天想完成的一件事", "error");
      return;
    }
    state.todos.push({
      id: uid("todo"),
      title: cleanTitle,
      date: dateKey(new Date()),
      done: false,
      createdAt: Date.now()
    });
    saveState();
    renderAll();
    showToast(`已加入今日计划：${cleanTitle}`);
  }

  function openTodoEdit(id) {
    const todo = state.todos.find((item) => item.id === id);
    if (!todo) return;
    editingTodoId = todo.id;
    $("#todoTitleInput").value = todo.title;
    $("#todoDateInput").value = todo.date;
    openLayer("todo");
    setTimeout(() => $("#todoTitleInput").focus(), 360);
  }

  function saveTodoEdit() {
    const todo = state.todos.find((item) => item.id === editingTodoId);
    if (!todo) return;
    const title = $("#todoTitleInput").value.trim();
    const date = $("#todoDateInput").value;
    if (!title) {
      showToast("计划内容不能为空", "error");
      $("#todoTitleInput").focus();
      return;
    }
    if (!date) {
      showToast("请选择计划安排的日期", "error");
      return;
    }
    todo.title = title;
    todo.date = date;
    editingTodoId = null;
    saveState();
    renderAll();
    closeLayer("todo");
    showToast(`计划已更新为「${title}」`);
  }

  function deleteEditingTodo() {
    const todo = state.todos.find((item) => item.id === editingTodoId);
    if (!todo) return;
    if (!window.confirm(`确定删除计划「${todo.title}」吗？`)) return;
    state.todos = state.todos.filter((item) => item.id !== editingTodoId);
    editingTodoId = null;
    saveState();
    renderAll();
    closeLayer("todo");
    showToast(`已删除计划「${todo.title}」`);
  }

  function toggleTodoDone(id) {
    const todo = state.todos.find((item) => item.id === id);
    if (!todo) return;
    todo.done = !todo.done;
    saveState();
    renderAll();
    showToast(todo.done ? `已完成「${todo.title}」` : `「${todo.title}」已移回待完成`);
  }

  function toggleReminderDone(id) {
    const reminder = state.reminders.find((item) => item.id === id);
    if (!reminder) return;
    reminder.done = !reminder.done;
    saveState();
    renderAll();
    showToast(reminder.done ? `「${reminder.title}」已完成` : `「${reminder.title}」已移回待办`);
  }

  /* 语音识别与解析 */
  function startVoice(context) {
    closeAddMenu();
    closeLayer("expense");
    closeLayer("reminder");
    voiceContext = context || { mode: "transaction", from: "home" };
    voiceHasResult = false;
    pendingVoiceIntent = null;
    $("#voiceTranscript").textContent = voiceContext.mode === "reminder" || voiceContext.from === "schedule"
      ? "例如：“周五下午三点提醒我交传播学报告”"
      : "例如：“午餐花了 28 元”";
    $("#voiceHeadline").textContent = voiceContext.mode === "reminder" || voiceContext.from === "schedule"
      ? "说说要提醒你的事"
      : "今天花了什么，说给我听";
    $("#voiceStatusText").textContent = "正在听你说";
    $("#voiceOrb").classList.add("listening");
    $("#voiceActions").hidden = true;
    $("#voiceFallbackBtn").hidden = true;
    $("#voiceTypeInput").value = "";
    $$(".voice-examples button").forEach((button) => { button.style.display = ""; });
    openLayer("voice");

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      $("#voiceStatusText").textContent = "当前浏览器暂不支持自动识别";
      $("#voiceTranscript").textContent = "可以点下方示例，体验完整的语音处理流程。";
      $("#voiceOrb").classList.remove("listening");
      $("#voiceFallbackBtn").hidden = false;
      return;
    }

    try {
      if (voiceRecognition) voiceRecognition.abort();
      voiceRecognition = new SpeechRecognition();
      voiceRecognition.lang = "zh-CN";
      voiceRecognition.interimResults = true;
      voiceRecognition.continuous = false;
      voiceRecognition.maxAlternatives = 1;

      voiceRecognition.onstart = () => {
        $("#voiceStatusText").textContent = "正在听你说";
        $("#voiceOrb").classList.add("listening");
      };

      voiceRecognition.onresult = (event) => {
        let text = "";
        let isFinal = false;
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          text += event.results[index][0].transcript;
          if (event.results[index].isFinal) isFinal = true;
        }
        text = text.trim();
        if (text) {
          voiceHasResult = true;
          $("#voiceTranscript").textContent = `“${text}”`;
          $("#voiceHeadline").textContent = isFinal ? "听清楚了，我这样理解" : "我正认真听着…";
          $("#voiceStatusText").textContent = isFinal ? "识别完成" : "正在识别";
          if (isFinal) handleVoiceResult(text);
        }
      };

      voiceRecognition.onerror = (event) => {
        const permissionIssue = ["not-allowed", "service-not-allowed"].includes(event.error);
        $("#voiceStatusText").textContent = permissionIssue ? "没有获得麦克风权限" : "没听清，再试一次";
        $("#voiceTranscript").textContent = permissionIssue
          ? "请在浏览器地址栏允许使用麦克风，也可以点示例继续体验。"
          : "可以在安静一点的环境重试，或点下方示例继续。";
        $("#voiceOrb").classList.remove("listening");
        $("#voiceFallbackBtn").hidden = false;
      };

      voiceRecognition.onend = () => {
        $("#voiceOrb").classList.remove("listening");
        if (!voiceHasResult) {
          $("#voiceStatusText").textContent = "还没听到内容";
          $("#voiceTranscript").textContent = "点一个示例即可继续体验，也可以关闭后重新说。";
          $("#voiceFallbackBtn").hidden = false;
        }
      };

      voiceRecognition.start();
      clearTimeout(voiceListenTimer);
      voiceListenTimer = setTimeout(() => {
        if (!voiceHasResult && voiceRecognition) {
          try { voiceRecognition.stop(); } catch (_) {}
        }
      }, 8000);
    } catch (_) {
      $("#voiceStatusText").textContent = "语音服务暂时不可用";
      $("#voiceTranscript").textContent = "可以点下方示例，体验完整的语音处理流程。";
      $("#voiceOrb").classList.remove("listening");
      $("#voiceFallbackBtn").hidden = false;
    }
  }

  function stopVoiceRecognition() {
    clearTimeout(voiceListenTimer);
    if (voiceRecognition) {
      voiceRecognition.onend = null;
      voiceRecognition.onerror = null;
      try { voiceRecognition.abort(); } catch (_) {}
      voiceRecognition = null;
    }
  }

  function closeVoice() {
    stopVoiceRecognition();
    closeLayer("voice");
  }

  function chineseNumber(text) {
    if (/^\d+$/.test(text)) return Number(text);
    const digits = { "零": 0, "一": 1, "二": 2, "两": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9 };
    if (text === "十") return 10;
    if (text.includes("十")) {
      const [left, right] = text.split("十");
      return (left ? digits[left] : 1) * 10 + (right ? digits[right] : 0);
    }
    return digits[text] ?? NaN;
  }

  function parseTransactionIntent(text) {
    const amountMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:元|块钱|块|人民币)?/);
    const amount = amountMatch ? Number(amountMatch[1]) : NaN;
    const income = /收入|到账|工资|奖金|报销|赚了|收到/.test(text);
    let category = income ? "工资" : "其他";
    const categoryRules = income
      ? [["报销", /报销/], ["奖金", /奖金|红包/], ["工资", /工资|到账|收入/], ["其他收入", /收到|赚了/]]
      : [
        ["餐饮", /早餐|午餐|晚餐|吃饭|咖啡|奶茶|外卖|餐|饭|食堂|水果/],
        ["交通", /地铁|公交|打车|出租|滴滴|高铁|火车|机票|加油|停车|通勤/],
        ["购物", /买|购物|衣服|鞋|包|淘宝|京东|超市/],
        ["学习", /书|课程|学费|文具|打印|考试|资料/],
        ["居住", /房租|水费|电费|燃气|物业|宽带/],
        ["娱乐", /电影|演出|音乐会|游戏|唱歌|会员/],
        ["日常", /话费|日用品|理发|洗衣|快递/]
      ];
    for (const [name, rule] of categoryRules) {
      if (rule.test(text)) { category = name; break; }
    }
    let note = text
      .replace(/(?:今天|昨天|刚才|刚刚|这个月)?/g, "")
      .replace(/(?:我|帮我|记一下|记一笔|花了|用了|消费了|支出|收入|到账|收到)/g, "")
      .replace(/(?:工资|奖金|报销)?\s*\d+(?:\.\d+)?\s*(?:元|块钱|块|人民币)?/g, "")
      .replace(/[，。,.！!]/g, "")
      .trim();
    if (!note) note = income ? (category === "工资" ? "工资到账" : category) : category;
    return { mode: "transaction", type: income ? "income" : "expense", amount, category, note };
  }

  function parseReminderIntent(text) {
    const now = startOfDay();
    let target = addDays(now, 1);
    let dateFound = false;

    if (/今天|今晚|今夜/.test(text)) {
      target = now;
      dateFound = true;
    } else if (/后天/.test(text)) {
      target = addDays(now, 2);
      dateFound = true;
    } else if (/明天|明早|明晚|明儿/.test(text)) {
      target = addDays(now, 1);
      dateFound = true;
    }

    const weekdayMatch = text.match(/(?:下下|下)?周([一二三四五六日天])/);
    if (weekdayMatch) {
      const map = { "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "日": 0, "天": 0 };
      const wanted = map[weekdayMatch[1]];
      let offset = (wanted - now.getDay() + 7) % 7;
      if (text.startsWith("下周") || text.includes("下下周")) offset += text.includes("下下") ? 14 : 7;
      else if (offset === 0 && /下午|上午|晚上|点/.test(text)) offset = offset || 0;
      target = addDays(now, offset);
      dateFound = true;
    }

    const numericDate = text.match(/(\d{1,2})月(\d{1,2})[日号]/);
    if (numericDate) {
      let candidate = new Date(now.getFullYear(), Number(numericDate[1]) - 1, Number(numericDate[2]));
      if (candidate < now) candidate = new Date(now.getFullYear() + 1, Number(numericDate[1]) - 1, Number(numericDate[2]));
      target = candidate;
      dateFound = true;
    }

    let hours = 9;
    let minutes = 0;
    const timeMatch = text.match(/(上午|早上|早晨|中午|下午|傍晚|晚上|今晚|明晚)?\s*(\d{1,2}|[一二两三四五六七八九十]{1,3})\s*[点:：](半|(\d{1,2})分?)?/);
    if (timeMatch) {
      const period = timeMatch[1] || "";
      hours = chineseNumber(timeMatch[2]);
      minutes = timeMatch[3] === "半" ? 30 : chineseNumber(timeMatch[4] || "0") || 0;
      if (/下午|傍晚|晚上|今晚|明晚/.test(period) && hours < 12) hours += 12;
      if (/中午/.test(period) && hours < 11) hours += 12;
    } else if (/上午|早上|早晨/.test(text)) {
      hours = 9;
    } else if (/下午/.test(text)) {
      hours = 15;
    } else if (/晚上|明晚|今晚/.test(text)) {
      hours = 20;
    }
    if (!dateFound && timeMatch && !/明天|后天|今天|周/.test(text)) target = now;

    let type = "其他";
    if (/考试|测验|期末|开卷|闭卷/.test(text)) type = "考试";
    else if (/ddl|截止|提交|交.+报告|作业|论文|初稿/i.test(text)) type = "DDL";
    else if (/预约|复诊|挂号|门诊|医院|看牙|体检|面试/.test(text)) type = "预约";

    let title = text
      .replace(/(今天|明天|后天|今晚|明晚|明早|上午|早上|早晨|中午|下午|傍晚|晚上|下周[一二三四五六日天]|周[一二三四五六日天]|\d{1,2}月\d{1,2}[日号])/g, "")
      .replace(/[零一二两三四五六七八九十\d]{1,3}\s*[点:：](半|[零一二两三四五六七八九十\d]{1,2}分?)?/g, "")
      .replace(/请|帮我|提醒我|提醒|记一下|记个|安排|别忘了|到时候/g, "")
      .replace(/^[，。,.、\s]+|[，。,.、\s]+$/g, "")
      .trim();
    if (!title) title = type === "DDL" ? "提交材料" : type === "其他" ? "待办事项" : type;

    return {
      mode: "reminder",
      title,
      type,
      date: dateKey(target),
      time: `${pad(hours)}:${pad(minutes)}`,
      note: ""
    };
  }

  function looksLikeReminder(text) {
    return /(提醒|别忘|叫我|DDL|ddl|截止|提交|考试|测验|期末|预约|复诊|挂号|门诊|面试|开会|报到|交.{0,8}(报告|作业|材料|论文)|周[一二三四五六日天].*(去|到|交|考|约))/.test(text);
  }

  function parseSmartIntent(text) {
    return looksLikeReminder(text) ? parseReminderIntent(text) : parseTransactionIntent(text);
  }

  function handleVoiceResult(text) {
    stopVoiceRecognition();
    voiceHasResult = true;
    const autoMode = voiceContext.mode === "auto" || voiceContext.from === "smart";
    const isReminder = voiceContext.mode === "reminder"
      || voiceContext.from === "schedule"
      || (autoMode && looksLikeReminder(text));
    pendingVoiceIntent = isReminder ? parseReminderIntent(text) : parseTransactionIntent(text);
    $("#voiceHeadline").textContent = "我理解了，先这样记";
    $("#voiceStatusText").textContent = "识别完成";
    $("#voiceOrb").classList.remove("listening");
    $("#voiceTranscript").innerHTML = isReminder
      ? `“${escapeHtml(pendingVoiceIntent.title)}”<br>${relativeDayLabel(pendingVoiceIntent.date)} ${pendingVoiceIntent.time} · ${pendingVoiceIntent.type}`
      : `${pendingVoiceIntent.type === "income" ? "收入" : "支出"} ${formatMoney(pendingVoiceIntent.amount || 0)} · ${escapeHtml(pendingVoiceIntent.category)} · ${escapeHtml(pendingVoiceIntent.note)}`;
    $("#voiceActions").hidden = false;
    $("#voiceFallbackBtn").hidden = true;
    $$(".voice-examples button").forEach((button) => { button.style.display = "none"; });
  }

  function confirmVoiceIntent() {
    if (!pendingVoiceIntent) return;
    const intent = pendingVoiceIntent;
    closeVoice();
    if (intent.mode === "reminder") {
      openReminder({
        title: intent.title,
        type: intent.type,
        date: intent.date,
        time: intent.time,
        offset: 60,
        note: intent.note
      });
    } else {
      openExpense({
        type: intent.type,
        amount: Number.isFinite(intent.amount) && intent.amount > 0 ? intent.amount : "",
        category: intent.category,
        note: intent.note
      });
    }
    showToast("小序已帮你填好，核对后保存即可");
  }

  function submitSmartText(rawText) {
    const text = String(rawText || "").trim();
    if (!text) {
      showToast("先输入一句话，例如“午餐花了 28 元”", "error");
      return;
    }
    pendingVoiceIntent = parseSmartIntent(text);
    confirmVoiceIntent();
  }

  /* 图片识别流程（原型演示结果可编辑） */
  function resetScan() {
    clearTimeout(scanProcessingTimer);
    clearTimeout(scanStepTimer);
    $("#scanUploadStage").hidden = false;
    $("#scanProcessingStage").hidden = true;
    $("#scanResultStage").hidden = true;
    $("#imageFileInput").value = "";
    const preview = $("#scanPreview");
    if (preview.src.startsWith("blob:")) URL.revokeObjectURL(preview.src);
    preview.removeAttribute("src");
  }

  function openScan() {
    closeAddMenu();
    resetScan();
    openLayer("scan");
  }

  function handleImageFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      showToast("请选择一张票据图片", "error");
      return;
    }
    const preview = $("#scanPreview");
    preview.src = URL.createObjectURL(file);
    $("#scanUploadStage").hidden = true;
    $("#scanProcessingStage").hidden = false;
    $("#scanResultStage").hidden = true;
    $("#processingTitle").textContent = "正在看懂这张票据…";
    $("#processingStep").textContent = "读取商家与日期";

    clearTimeout(scanStepTimer);
    scanStepTimer = setTimeout(() => {
      $("#processingStep").textContent = "核对金额与消费品类";
    }, 650);

    clearTimeout(scanProcessingTimer);
    scanProcessingTimer = setTimeout(() => {
      showScanResult(file.name);
    }, 1500);
  }

  function demoOcrForFile(fileName = "") {
    if (/地铁|公交|打车|交通|metro|taxi/i.test(fileName)) {
      return { merchant: "城市交通", amount: 8, category: "交通", icon: "行" };
    }
    if (/餐|饭|food|meal/i.test(fileName)) {
      return { merchant: "山野食堂", amount: 68, category: "餐饮", icon: "食" };
    }
    if (/购物|超市|shop|store/i.test(fileName)) {
      return { merchant: "日常超市", amount: 126.4, category: "购物", icon: "购" };
    }
    return { merchant: "瑞幸咖啡", amount: 28.5, category: "餐饮", icon: "咖" };
  }

  function showScanResult(fileName) {
    const result = demoOcrForFile(fileName);
    selectedOcrCategory = result.category;
    $("#scanProcessingStage").hidden = true;
    $("#scanResultStage").hidden = false;
    $("#ocrMerchantIcon").textContent = result.icon;
    $("#ocrMerchant").textContent = result.merchant;
    $("#ocrMeta").textContent = `${new Date().getMonth() + 1}月${new Date().getDate()}日 · ${result.category}`;
    $("#ocrAmount").textContent = formatMoney(result.amount);
    $("#ocrMerchantInput").value = result.merchant;
    $("#ocrAmountInput").value = Number(result.amount).toFixed(2);
    $("#ocrCategoryInput").value = result.category;
    $("#ocrDateInput").value = dateKey(new Date());
  }

  function syncOcrPreview() {
    const merchant = $("#ocrMerchantInput").value.trim() || "未命名商家";
    const amount = Number($("#ocrAmountInput").value) || 0;
    selectedOcrCategory = $("#ocrCategoryInput").value;
    const date = parseDateKey($("#ocrDateInput").value || dateKey(new Date()));
    $("#ocrMerchant").textContent = merchant;
    $("#ocrAmount").textContent = formatMoney(amount);
    $("#ocrMerchantIcon").textContent = merchant.slice(0, 1);
    $("#ocrMeta").textContent = `${date.getMonth() + 1}月${date.getDate()}日 · ${selectedOcrCategory}`;
  }

  function saveOcrTransaction() {
    const amount = Number($("#ocrAmountInput").value);
    const merchant = $("#ocrMerchantInput").value.trim();
    const date = $("#ocrDateInput").value;
    if (!merchant || !Number.isFinite(amount) || amount <= 0 || !date) {
      showToast("请核对商家、金额和日期", "error");
      return;
    }
    state.transactions.push({
      id: uid("tx"),
      type: "expense",
      amount: Math.round(amount * 100) / 100,
      category: selectedOcrCategory,
      note: merchant,
      date,
      account: "图片识别",
      createdAt: Date.now()
    });
    saveState();
    renderAll();
    closeLayer("scan");
    showToast(`已把「${merchant}」记入账本`);
  }

  /* 月报 */
  function renderReport() {
    const summary = financialSummary();
    const now = new Date();
    const cats = categoryTotals();
    const totalExpense = summary.expense || 1;
    $("#reportTitle").textContent = `${now.getMonth() + 1} 月生活账单`;
    $("#reportBalance").textContent = formatMoney(summary.balance);
    $("#reportIncome").textContent = formatCompactMoney(summary.income);
    $("#reportExpense").textContent = formatCompactMoney(summary.expense);
    $("#reportCompare").textContent = summary.expense <= state.budget
      ? `预算使用 ${Math.round((summary.expense / state.budget) * 100)}%`
      : `超出预算 ${formatCompactMoney(summary.expense - state.budget)}`;
    $("#reportCategories").innerHTML = cats.slice(0, 6).map((item) => {
      const meta = CATEGORY_META[item.category] || CATEGORY_META["其他"];
      const pct = Math.round((item.amount / totalExpense) * 100);
      return `<div class="report-cat"><span>${escapeHtml(item.category)}</span><div><i style="width:${pct}%;--cat-color:${meta.color}"></i></div><b>${formatCompactMoney(item.amount)}</b></div>`;
    }).join("");

    const top = cats[0];
    if (top) {
      $("#reportQuote").textContent = `“${top.category}是这个月的支出重心，共 ${formatCompactMoney(top.amount)}。记账不是为了苛责自己，而是让每一笔花费都更接近你想要的生活。”`;
      const budgetPct = Math.round((summary.expense / state.budget) * 100);
      $("#reportTip").textContent = budgetPct <= 100
        ? `下月继续保持这个节奏，预计可结余 ${formatCompactMoney(Math.max(0, summary.income - summary.expense))}。`
        : `下月可以先为「${top.category}」设定单独限额，会比月底临时控制更轻松。`;
    }
  }

  function buildReportText() {
    const now = new Date();
    const summary = financialSummary();
    const cats = categoryTotals();
    return [
      `小序 · ${now.getFullYear()}年${now.getMonth() + 1}月生活账单`,
      "----------------------------------------",
      `本月收入：${formatMoney(summary.income)}`,
      `本月支出：${formatMoney(summary.expense)}`,
      `本月结余：${formatMoney(summary.balance)}`,
      `本月预算：${formatMoney(state.budget)}`,
      "",
      "消费分类：",
      ...cats.map((item) => `- ${item.category}：${formatMoney(item.amount)}`),
      "",
      "小序的话：",
      $("#reportQuote").textContent.replaceAll("“", "").replaceAll("”", ""),
      "",
      `生成时间：${now.toLocaleString("zh-CN")}`
    ].join("\n");
  }

  function downloadBlob(content, fileName, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  function saveMonthlyReport() {
    const now = new Date();
    downloadBlob(buildReportText(), `小序-${now.getFullYear()}-${pad(now.getMonth() + 1)}-月度总结.txt`, "text/plain;charset=utf-8");
    showToast("月度总结已保存为文本文件");
  }

  function exportData() {
    downloadBlob(JSON.stringify(state, null, 2), `xiaoxu-data-${dateKey(new Date())}.json`, "application/json;charset=utf-8");
    showToast("数据已导出到下载目录");
  }

  /* 通知与安装 */
  async function toggleNotifications() {
    if (!("Notification" in window)) {
      showToast("当前浏览器不支持系统通知", "error");
      return;
    }
    if (Notification.permission === "granted") {
      showToast("通知已经开启；可在浏览器设置中随时关闭");
      return;
    }
    if (Notification.permission === "denied") {
      showToast("通知已被浏览器阻止，请在网站权限设置中重新开启", "error");
      return;
    }
    state.settings.notificationsRequested = true;
    saveState();
    const permission = await Notification.requestPermission();
    renderProfileState();
    if (permission === "granted") {
      showToast("通知已开启，小序会按时提醒你");
      new Notification("小序已准备好提醒你", { body: "重要事务到点前，我会在这里告诉你。" });
      checkDueNotifications();
    } else {
      showToast("未获得通知权限，仍会在应用内展示待办", "error");
    }
  }

  function checkDueNotifications() {
    const now = Date.now();
    let changed = false;
    sortedPendingReminders().forEach((reminder) => {
      if (reminder.notified) return;
      const eventAt = reminderTimestamp(reminder);
      const remindAt = eventAt - Number(reminder.offset || 0) * 60000;
      if (now >= remindAt && now <= eventAt + 10 * 60000) {
        const title = reminder.type === "DDL" ? "重要 DDL 快到了" : reminder.type === "考试" ? "考试提醒" : reminder.type === "预约" ? "预约提醒" : "小序提醒";
        const body = `${reminder.title} · ${reminder.time}${reminder.note ? ` · ${reminder.note}` : ""}`;
        if ("Notification" in window && Notification.permission === "granted") {
          try { new Notification(title, { body, tag: reminder.id }); } catch (_) {}
        } else {
          showToast(`${title}：${reminder.title}`);
        }
        reminder.notified = true;
        changed = true;
      }
    });
    if (changed) {
      saveState();
      renderAll();
    }
  }

  function scheduleNotificationCheck() {
    checkDueNotifications();
  }

  async function useInstallPrompt() {
    if (!installPromptEvent) {
      showToast("请打开浏览器菜单，选择“添加到主屏幕”");
      return;
    }
    installPromptEvent.prompt();
    const choice = await installPromptEvent.userChoice;
    if (choice.outcome === "accepted") showToast("小序已添加到桌面");
    installPromptEvent = null;
  }

  function resetDemoData() {
    if (!window.confirm("将清除当前设备上的所有记账与提醒，并恢复演示数据。确定继续吗？")) return;
    state.budget = buildSeedState().budget;
    state.transactions = buildSeedState().transactions;
    state.reminders = buildSeedState().reminders;
    state.todos = buildSeedState().todos;
    state.settings = buildSeedState().settings;
    state.focus = buildSeedState().focus;
    saveState();
    renderAll();
    showToast("已恢复为演示数据");
  }

  function bindEvents() {
    document.addEventListener("click", (event) => {
      const nav = event.target.closest("[data-nav]");
      if (nav) {
        navigate(nav.dataset.nav);
        return;
      }

      const go = event.target.closest("[data-go]");
      if (go) {
        navigate(go.dataset.go);
        return;
      }

      const closer = event.target.closest("[data-close]");
      if (closer) {
        const name = closer.dataset.close;
        if (name === "addMenu") closeAddMenu();
        else closeLayer(name);
        return;
      }

      const opener = event.target.closest("[data-open]");
      if (opener) {
        closeAddMenu();
        if (opener.dataset.open === "expense") openExpense();
        if (opener.dataset.open === "reminder") openReminder();
        return;
      }

      const complete = event.target.closest("[data-complete-reminder]");
      if (complete) {
        toggleReminderDone(complete.dataset.completeReminder);
        return;
      }

      const todoToggle = event.target.closest("[data-toggle-todo]");
      if (todoToggle) {
        toggleTodoDone(todoToggle.dataset.toggleTodo);
        return;
      }

      const editTodoTarget = event.target.closest("[data-edit-todo]");
      if (editTodoTarget) {
        openTodoEdit(editTodoTarget.dataset.editTodo);
        return;
      }

      const editReminderTarget = event.target.closest("[data-edit-reminder]");
      if (editReminderTarget) {
        openReminder({ editId: editReminderTarget.dataset.editReminder });
        return;
      }

      const editTransactionTarget = event.target.closest("[data-edit-transaction]");
      if (editTransactionTarget) {
        openExpense({ editId: editTransactionTarget.dataset.editTransaction });
        return;
      }

      const scheduleTab = event.target.closest("[data-schedule-tab]");
      if (scheduleTab) {
        currentScheduleTab = scheduleTab.dataset.scheduleTab;
        renderSchedule();
        return;
      }

      const focusModeButton = event.target.closest("[data-focus-mode]");
      if (focusModeButton) {
        switchFocusMode(focusModeButton.dataset.focusMode);
        return;
      }

      const txTypeButton = event.target.closest("[data-tx-type]");
      if (txTypeButton) {
        expenseType = txTypeButton.dataset.txType;
        selectedCategory = expenseType === "income" ? "工资" : "餐饮";
        updateExpenseTabs();
        renderCategoryPicker();
        return;
      }

      const categoryButton = event.target.closest("[data-category]");
      if (categoryButton) {
        selectedCategory = categoryButton.dataset.category;
        renderCategoryPicker();
        return;
      }

      const reminderTypeButton = event.target.closest("[data-reminder-type]");
      if (reminderTypeButton) {
        reminderType = reminderTypeButton.dataset.reminderType;
        renderReminderTypePicker();
        return;
      }

      const offsetButton = event.target.closest("[data-offset]");
      if (offsetButton) {
        reminderOffset = Number(offsetButton.dataset.offset);
        renderReminderOffsetPicker();
        return;
      }

      const voiceSample = event.target.closest("[data-voice-sample]");
      if (voiceSample) {
        stopVoiceRecognition();
        const sample = voiceSample.dataset.voiceSample;
        $("#voiceTranscript").textContent = `“${sample}”`;
        handleVoiceResult(sample);
        return;
      }

      const smartExample = event.target.closest("[data-smart-example]");
      if (smartExample) {
        const input = $("#smartEntryInput");
        input.value = smartExample.dataset.smartExample;
        $("#smartEntryForm").requestSubmit();
      }
    });

    $("#centerAddBtn").addEventListener("click", () => {
      const layer = $("#addMenuLayer");
      if (layer.classList.contains("open")) closeAddMenu();
      else openAddMenu();
    });

    $("#focusBackBtn").addEventListener("click", () => navigate("home"));
    $("#focusToggleBtn").addEventListener("click", toggleFocusTimer);
    $("#focusResetBtn").addEventListener("click", resetFocusTimer);
    $("#focusSkipBtn").addEventListener("click", skipFocusStage);
    $("#focusTaskSelect").addEventListener("change", (event) => {
      selectedFocusTask = event.target.value;
      renderFocus();
    });
    $("#focusFullscreenBtn").addEventListener("click", async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
        else showToast("当前浏览器不支持全屏模式", "error");
      } catch (_) {
        showToast("无法进入全屏，请使用浏览器菜单", "error");
      }
    });

    $("#saveTransactionBtn").addEventListener("click", saveTransaction);
    $("#saveTransactionPrimary").addEventListener("click", saveTransaction);
    $("#deleteTransactionBtn").addEventListener("click", deleteEditingTransaction);
    $("#saveReminderTop").addEventListener("click", saveReminder);
    $("#saveReminderPrimary").addEventListener("click", saveReminder);
    $("#deleteReminderBtn").addEventListener("click", deleteEditingReminder);
    $("#saveTodoTop").addEventListener("click", saveTodoEdit);
    $("#saveTodoPrimary").addEventListener("click", saveTodoEdit);
    $("#deleteTodoBtn").addEventListener("click", deleteEditingTodo);
    $("#todayPlanForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const input = $("#todayPlanInput");
      const title = input.value.trim();
      if (!title) {
        showToast("先写下今天想完成的一件事", "error");
        input.focus();
        return;
      }
      input.value = "";
      addTodayPlanTodo(title);
    });
    $("#saveOcrBtn").addEventListener("click", saveOcrTransaction);
    $("#openReportBtn").addEventListener("click", () => {
      renderReport();
      openLayer("report");
    });
    $("#reportShareBtn").addEventListener("click", saveMonthlyReport);

    $("#inlineVoiceBtn").addEventListener("click", () => startVoice({ mode: "transaction", from: "expense" }));
    $("#menuVoiceBtn").addEventListener("click", () => startVoice({ mode: "transaction", from: "menu" }));
    $("#scheduleVoiceBtn").addEventListener("click", () => startVoice({ mode: "reminder", from: "schedule" }));
    $("#reminderVoiceBtn").addEventListener("click", () => startVoice({ mode: "reminder", from: "reminder" }));
    $("#smartEntryMic").addEventListener("click", () => startVoice({ mode: "auto", from: "smart" }));
    $("#smartEntryForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const input = $("#smartEntryInput");
      const text = input.value.trim();
      if (!text) {
        showToast("先输入一句话，例如“午餐花了 28 元”", "error");
        input.focus();
        return;
      }
      input.value = "";
      submitSmartText(text);
    });
    $("#voiceTypeForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const input = $("#voiceTypeInput");
      const text = input.value.trim();
      if (!text) {
        showToast("先输入一句话，小序才能理解", "error");
        input.focus();
        return;
      }
      $("#voiceTranscript").textContent = `“${text}”`;
      handleVoiceResult(text);
    });
    $("#voiceTypeInput").addEventListener("focus", () => {
      if (!voiceHasResult) {
        stopVoiceRecognition();
        $("#voiceOrb").classList.remove("listening");
        $("#voiceStatusText").textContent = "已切换为文字输入";
      }
    });
    $("#voiceCloseBtn").addEventListener("click", closeVoice);
    $("#voiceCancelAction").addEventListener("click", () => startVoice(voiceContext));
    $("#voiceConfirmAction").addEventListener("click", confirmVoiceIntent);
    $("#voiceFallbackBtn").addEventListener("click", () => {
      const sample = voiceContext.mode === "reminder" || voiceContext.from === "schedule"
        ? "周五下午三点提醒我交传播学报告"
        : "午餐花了28元";
      $("#voiceTranscript").textContent = `“${sample}”`;
      handleVoiceResult(sample);
    });

    $("#homeScanBtn").addEventListener("click", openScan);
    $("#menuScanBtn").addEventListener("click", openScan);
    $("#transactionScanMini").addEventListener("click", openScan);
    $("#settingsScan").addEventListener("click", openScan);
    $("#chooseImageBtn").addEventListener("click", () => $("#imageFileInput").click());
    $("#imageFileInput").addEventListener("change", (event) => handleImageFile(event.target.files[0]));
    $("#rescanBtn").addEventListener("click", () => {
      resetScan();
      setTimeout(() => $("#imageFileInput").click(), 50);
    });
    ["ocrMerchantInput", "ocrAmountInput", "ocrCategoryInput", "ocrDateInput"].forEach((id) => {
      $(`#${id}`).addEventListener("input", syncOcrPreview);
      $(`#${id}`).addEventListener("change", syncOcrPreview);
    });

    $("#settingsVoice").addEventListener("click", () => startVoice({ mode: "auto", from: "smart" }));
    $("#notificationRow").addEventListener("click", toggleNotifications);
    $("#exportRow").addEventListener("click", exportData);
    $("#resetRow").addEventListener("click", resetDemoData);
    $("#installBtnDesktop").addEventListener("click", useInstallPrompt);
    $("#installBtnMobile").addEventListener("click", useInstallPrompt);

    document.addEventListener("keydown", (event) => {
      if ((event.key === "Enter" || event.key === " ") && document.activeElement?.matches?.("[data-edit-todo], [data-edit-reminder], [data-edit-transaction]")) {
        event.preventDefault();
        document.activeElement.click();
        return;
      }
      if (event.code === "Space"
        && $("#screen-focus").classList.contains("active")
        && !["INPUT", "SELECT", "BUTTON", "TEXTAREA"].includes(document.activeElement?.tagName)) {
        event.preventDefault();
        toggleFocusTimer();
        return;
      }
      if (event.key !== "Escape") return;
      if ($("#voiceLayer").classList.contains("open")) return closeVoice();
      const openSheets = $$(".sheet-layer.open");
      if (openSheets.length) {
        const top = openSheets[openSheets.length - 1];
        top.classList.remove("open");
        top.setAttribute("aria-hidden", "true");
        $("#centerAddBtn").classList.remove("open");
      }
    });

    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      installPromptEvent = event;
    });

    window.addEventListener("online", () => showToast("网络已恢复"));
    window.addEventListener("offline", () => showToast("当前已离线，小序仍可继续记账与提醒", "error"));
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    if (!["http:", "https:"].includes(window.location.protocol)) return;
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        // Offline installation is an enhancement; all core prototype flows still work without it.
      });
    });
  }

  renderAll();
  bindEvents();
  registerServiceWorker();
  startFocusTicker();
  checkDueNotifications();
  setInterval(checkDueNotifications, 30000);
})();
