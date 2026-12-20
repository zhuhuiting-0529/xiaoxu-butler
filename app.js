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
  const DAILY_LIBRARY = [
    {
      category: "心理学",
      title: "注意力会疲劳，也会恢复",
      body: "持续专注于任务会消耗定向注意，让人更容易分心、烦躁或拖延。卡普兰的注意力恢复理论认为，接触有吸引力但不要求持续控制的自然环境，例如看树、散步或观察远处的天空，可以给定向注意留出恢复空间。有效的不一定是“更长休息”，也可以是一段真正不处理信息的短时间。",
      source: "根据 Kaplan 注意力恢复理论整理"
    },
    {
      category: "人文",
      title: "城市为什么需要公共空间",
      body: "公共空间的价值不只在面积，更在于它让不同背景的人能够低门槛地相遇。街道、广场、公园和图书馆既提供通行，也提供观察、停留和偶然交流的机会。简·雅各布斯曾强调，城市的安全感来自持续的日常活动和彼此可见的街道生活。",
      source: "城市研究知识摘编 · 简·雅各布斯《美国大城市的死与生》"
    },
    {
      category: "美文",
      title: "陶渊明笔下的“见”",
      body: "“采菊东篱下，悠然见南山。”这句诗的关键在“见”。它不是刻意抬头寻找，而是在采菊的日常动作中，南山自然进入视野。诗人的悠闲并非什么都不做，而是人与当下活动之间没有割裂。短短一个“见”字，让景物、动作和心境落在同一个瞬间。",
      source: "陶渊明《饮酒·其五》赏析"
    },
    {
      category: "心理学",
      title: "给情绪命名，强度可能下降",
      body: "当人把模糊的不适准确说成“失望”“担心”或“被忽视”时，大脑会从单纯的情绪反应转向对感受的辨认。研究发现，这种“情绪标签化”有助于降低部分情绪反应强度。重点不是急着评价情绪是否合理，而是先尽可能准确地描述它。",
      source: "心理学知识摘编 · 情绪标签化研究"
    },
    {
      category: "人文",
      title: "翻译不只是替换词语",
      body: "两种语言中看似对应的词，往往携带不同的生活经验和价值背景。翻译既要保留原文的信息，也要重建它在另一种语言中的语气、节奏和语境。因此，好的翻译不是逐字搬运，而是在“准确”和“可读”之间做持续判断。",
      source: "语言学与翻译研究知识摘编"
    },
    {
      category: "美文",
      title: "《记承天寺夜游》的留白",
      body: "苏轼写月夜，只用“庭下如积水空明”数语，便让月色具有了体积。庭中的竹柏影被比作水草，现实的影子转化为水下的景象。文章短，却不急于说明全部感受；恰恰是那些没有说尽的空白，让读者得以走进那个安静的夜晚。",
      source: "苏轼《记承天寺夜游》赏析"
    },
    {
      category: "心理学",
      title: "未完成的事为什么总被想起",
      body: "蔡格尼克效应描述了人们对未完成任务的记忆往往强于已完成任务。尚未结束的事情会保持一定的心理张力，更容易反复进入意识。可以利用这一点：把大任务留下一个明确的下一步，比只写“完成报告”更容易重新开始。",
      source: "心理学知识摘编 · 蔡格尼克效应"
    },
    {
      category: "人文",
      title: "博物馆展签也是作品的一部分",
      body: "一件展品不会自动说明自己。展签通过年代、材料、出土地和用途，为观众建立理解框架；展览顺序和灯光也在改变我们看见什么。策展并非把物品摆出来这么简单，而是在不同解释之间做出选择。",
      source: "博物馆学知识摘编"
    },
    {
      category: "美文",
      title: "湖为什么能成为思想的尺度",
      body: "《瓦尔登湖》写的并不只是隐居生活，更是人如何重新测量自己的需要。湖水有清楚的四季、深度和边界，使抽象的生活选择变得可以观察。当环境足够简单，人反而更容易分辨哪些活动真正需要，哪些只是习惯性的占有。",
      source: "亨利·戴维·梭罗《瓦尔登湖》主题赏析"
    },
    {
      category: "心理学",
      title: "先行动，再等待动力",
      body: "行为激活的基本观点是：情绪低落时，人常等待“有动力”再行动，但行动本身也会反过来改变情绪。把目标缩小到十分钟、整理桌面或走出门，能够增加获得反馈的机会。重点不是强迫自己积极，而是恢复行动与结果之间的联系。",
      source: "心理学知识摘编 · 行为激活"
    },
    {
      category: "人文",
      title: "纸币出现之前，信任已经存在",
      body: "货币并非只是印出来的纸。它依赖共同承认的规则、可兑现的承诺和稳定的交易习惯。从称量金属到记账、票据再到纸币，货币形态不断变化，但核心始终是：人们相信别人会接受它，并相信它能在未来换取商品。",
      source: "经济史知识摘编"
    },
    {
      category: "美文",
      title: "《秋夜》开头为什么重复",
      body: "鲁迅写“一株是枣树，还有一株也是枣树”，表面重复，实际改变了观看速度。读者先看见一株，随后才被迫看见另一株，院中的单调和空旷因此变得可感。重复并不总是啰嗦，它也可能是一种精确的节奏。",
      source: "鲁迅《秋夜》语言赏析"
    },
    {
      category: "心理学",
      title: "睡前反刍为何让大脑更清醒",
      body: "反刍是对同一问题反复思考，却很少产生新结论。夜间环境安静、外部任务减少，未解决的问题更容易占据注意，身体也会维持较高唤醒水平。把担心写成清单、区分“现在能做的下一步”和“暂时无解的问题”，有助于减少无目标的循环。",
      source: "心理学知识摘编 · 反刍与睡眠"
    },
    {
      category: "人文",
      title: "丝绸之路不是一条固定的路",
      body: "“丝绸之路”是一组不断变化的贸易与交流网络。商旅会根据战争、气候、政权和市场需求选择不同路线，货物也常由多段接力运输。除了丝绸，技术、宗教、音乐、作物和疾病都沿着这些网络流动。",
      source: "世界史知识摘编"
    },
    {
      category: "美文",
      title: "王维如何写出“空”",
      body: "《鹿柴》中，“空山不见人，但闻人语响”。人语没有破坏空山，反而让空旷被听见；随后夕阳进入深林，光线落在青苔上。诗人不直接解释寂静，而是用声音和短暂的光线让读者感到空间的存在。",
      source: "王维《鹿柴》赏析"
    },
    {
      category: "心理学",
      title: "自主感为什么能维持动力",
      body: "自我决定理论认为，自主、胜任和关系是持续内在动机的重要条件。自主不等于没有规则，而是个体能够理解目标，并在方法或节奏上拥有一定选择。被控制的任务容易只维持到外部奖惩结束；能体现个人选择的任务更可能被长期坚持。",
      source: "心理学知识摘编 · 自我决定理论"
    },
    {
      category: "人文",
      title: "经典为什么值得反复阅读",
      body: "经典并不是因为所有人都同意它，而是因为它能持续提供可讨论的问题。不同年龄、经验和知识背景的人，会从同一文本里看到不同结构。反复阅读的价值不在于找到唯一答案，而在于发现自己第一次阅读时忽略了什么。",
      source: "文学教育知识摘编"
    },
    {
      category: "美文",
      title: "《蒹葭》中的距离感",
      body: "“所谓伊人，在水一方。”诗中的追求始终隔着水、芦苇和道路。目标似乎可以抵达，却总在移动。正是这种反复靠近却没有真正到达的过程，构成了诗的节奏。它写的不只是爱情，也可以是人对理想状态持续向往的经验。",
      source: "《诗经·秦风·蒹葭》赏析"
    }
  ];
  const FOCUS_RING_CIRCUMFERENCE = 2 * Math.PI * 108;

  const state = loadState();
  let currentScheduleTab = "upcoming";
  let selectedFocusMode = "focus";
  let selectedFocusTask = "自由专注";
  let focusTickHandle = null;
  let editingTransactionId = null;
  let editingReminderId = null;
  let editingTodoId = null;
  let editingRoutineId = null;
  let loggingRoutineId = null;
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
    return {
      version: 3,
      budget: 6000,
      transactions: [],
      reminders: [],
      todos: [],
      routines: [],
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
        sessions: []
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
    if (!Array.isArray(parsed.routines)) parsed.routines = [];
    return parsed;
  }

  function removePreloadedRecords(parsed) {
    if (Number(parsed.version) >= 2) return false;
    const legacyReminderSignatures = [
      "传播学论文初稿|DDL|23:59|1440",
      "口腔科复诊|预约|10:00|60",
      "市场调研方法期末考|考试|09:00|1440"
    ];
    parsed.transactions = parsed.transactions.filter((transaction) => !String(transaction.id).startsWith("seed-tx-"));
    parsed.todos = parsed.todos.filter((todo) => !String(todo.id).startsWith("seed-todo-"));
    parsed.reminders = parsed.reminders.filter((reminder) => {
      const signature = `${reminder.title}|${reminder.type}|${reminder.time}|${reminder.offset}`;
      return !String(reminder.id).startsWith("seed-rem-") && !legacyReminderSignatures.includes(signature);
    });
    parsed.focus.sessions = parsed.focus.sessions.filter((session) => !String(session.id).startsWith("seed-focus-"));
    parsed.version = 2;
    return true;
  }

  function addRequestedRoutine(parsed) {
    if (Number(parsed.version) >= 3) return false;
    if (!parsed.routines.some((routine) => routine.title === "刷酸")) {
      parsed.routines.push({
        id: "user-plan-shuasuan",
        title: "刷酸",
        totalCount: 5,
        completedCount: 1,
        lastCompletedDate: "2026-12-16",
        minIntervalDays: 14,
        maxIntervalDays: 21,
        reminderLeadDays: 7,
        note: "共约 5 次，每次间隔约 2–3 周；完成本次后按实际日期顺延。",
        notifiedKey: null,
        createdAt: Date.now()
      });
    }
    parsed.version = 3;
    return true;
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
      const normalized = normalizeState(parsed);
      const removedPreloaded = removePreloadedRecords(normalized);
      const addedRoutine = addRequestedRoutine(normalized);
      if (removedPreloaded || addedRoutine) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      }
      return normalized;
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
    const pendingRoutines = state.routines.filter((routine) => Number(routine.completedCount) < Number(routine.totalCount)).length;
    return sortedPendingReminders().length + sortedPendingTodos().length + pendingRoutines;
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
    renderRoutines();
    renderDailyRead();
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
    const routineAlert = activeRoutineAlerts()[0];

    $("#homeBalance").textContent = formatMoney(summary.balance);
    $(".money-card .trend-up").textContent = summary.txs.length
      ? `本月已记 ${summary.txs.length} 笔`
      : "开始记录本月收支";
    $("#homePendingCount").textContent = totalPending;
    $("#navBadge").textContent = totalPending;
    $("#navBadge").style.display = totalPending ? "grid" : "none";

    if (routineAlert) {
      const { routine, status } = routineAlert;
      const nextCount = Number(routine.completedCount) + 1;
      const startText = formatMonthDay(dateKey(status.nextStart));
      const endText = formatMonthDay(dateKey(status.nextEnd));
      $("#homeNextHint").textContent = status.stage === "booking"
        ? `周期提醒：${formatMonthDay(dateKey(status.remindDate))}`
        : status.stage === "window" ? "周期计划进行中" : "周期计划已超时";
      $("#briefTitle").textContent = status.stage === "booking"
        ? `${routine.title}：预约提醒（${nextCount}/${routine.totalCount}）`
        : status.stage === "window"
          ? `${routine.title}：进入建议时间窗`
          : `${routine.title}：已超过建议日期`;
      $("#briefCopy").textContent = status.stage === "overdue"
        ? `第 ${nextCount} 次建议日期为 ${endText}。`
        : status.stage === "window"
          ? `第 ${nextCount} 次建议在 ${endText} 前完成。`
          : `第 ${nextCount} 次建议在 ${startText}—${endText} 完成。`;
    } else if (next) {
      const diff = Math.max(0, daysUntil(next.date));
      const when = diff === 0 ? `今天 ${next.time}` : `${diff} 天后`;
      $("#homeNextHint").textContent = `最近：${when}`;
      $("#briefTitle").textContent = diff <= 1
        ? diff === 0 ? "今天有 1 项重要事务。" : "明天有 1 项重要事务。"
        : `最近一项事务在 ${diff} 天后。`;
      $("#briefCopy").textContent = `「${next.title}」· ${next.date.slice(5)} ${next.time}`;
    } else if (todayTodoCount) {
      $("#homeNextHint").textContent = `今日计划：${todayTodoCount} 项`;
      $("#briefTitle").textContent = `今天还有 ${todayTodoCount} 项计划未完成。`;
      const firstTodo = state.todos.find((todo) => !todo.done && todo.date === dateKey(now));
      $("#briefCopy").textContent = firstTodo ? `下一项：${firstTodo.title}` : "暂无未完成计划。";
    } else {
      $("#homeNextHint").textContent = "目前无待办";
      $("#briefTitle").textContent = "今天暂无待办。";
      $("#briefCopy").textContent = "今日计划和提醒均为空。";
    }

    const upcoming = pending.slice(0, 3);
    $("#homeTimeline").innerHTML = upcoming.length
      ? upcoming.map((reminder) => homeEventMarkup(reminder)).join("")
      : emptyMarkup("i-check", "暂无待办", "没有未完成的提醒");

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
      ? "暂无计划"
      : remaining === 0 ? "全部已完成" : `还有 ${remaining} 项未完成`;
    $("#todayPlanList").innerHTML = todos.length
      ? todos.map((todo) => `
        <div class="today-plan-row ${todo.done ? "done" : ""}" data-edit-todo="${todo.id}" role="button" tabindex="0" aria-label="编辑计划 ${escapeHtml(todo.title)}">
          <button class="today-plan-check" type="button" data-toggle-todo="${todo.id}" aria-label="${todo.done ? "恢复为待完成" : "标记为已完成"}">${icon("i-check")}</button>
          <div class="today-plan-copy">
            <b>${escapeHtml(todo.title)}</b>
            <small>${todo.done ? "已完成" : "待完成"}</small>
          </div>
          <span class="today-plan-edit">${icon("i-edit")}</span>
        </div>`).join("")
      : `<div class="today-plan-empty"><span>${icon("i-spark")}</span><p>暂无计划</p></div>`;
  }

  function formatMonthDay(dateString) {
    const date = parseDateKey(dateString);
    return `${date.getMonth() + 1}月${date.getDate()}日`;
  }

  function routineStatus(routine) {
    if (Number(routine.completedCount) >= Number(routine.totalCount)) {
      return {
        completed: true,
        stage: "completed",
        label: "已完成",
        nextStart: null,
        nextEnd: null,
        remindDate: null
      };
    }
    const lastDate = parseDateKey(routine.lastCompletedDate);
    const nextStart = addDays(lastDate, Number(routine.minIntervalDays) || 0);
    const nextEnd = addDays(lastDate, Number(routine.maxIntervalDays) || 0);
    const remindDate = addDays(nextStart, -Number(routine.reminderLeadDays || 0));
    const today = startOfDay();
    let stage = "waiting";
    let label = "等待预约提醒";
    if (today >= remindDate && today < nextStart) {
      stage = "booking";
      label = "预约提醒";
    } else if (today >= nextStart && today <= nextEnd) {
      stage = "window";
      label = "建议时间内";
    } else if (today > nextEnd) {
      stage = "overdue";
      label = "已超过建议日期";
    }
    return {
      completed: false,
      stage,
      label,
      nextStart,
      nextEnd,
      remindDate
    };
  }

  function activeRoutineAlerts() {
    return state.routines
      .map((routine) => ({ routine, status: routineStatus(routine) }))
      .filter((item) => ["booking", "window", "overdue"].includes(item.status.stage));
  }

  function renderRoutines() {
    const routines = state.routines
      .slice()
      .sort((a, b) => {
        const aDone = Number(a.completedCount) >= Number(a.totalCount);
        const bDone = Number(b.completedCount) >= Number(b.totalCount);
        if (aDone !== bDone) return Number(aDone) - Number(bDone);
        return String(a.lastCompletedDate).localeCompare(String(b.lastCompletedDate));
      });
    if (!routines.length) {
      $("#routineList").innerHTML = `<div class="routine-empty">暂无周期计划</div>`;
      return;
    }
    $("#routineList").innerHTML = routines.map((routine) => {
      const status = routineStatus(routine);
      const completed = Number(routine.completedCount) || 0;
      const total = Number(routine.totalCount) || 1;
      const pct = Math.min(100, Math.round((completed / total) * 100));
      const alert = ["booking", "window", "overdue"].includes(status.stage);
      const intervalMin = (Number(routine.minIntervalDays) / 7).toFixed(Number(routine.minIntervalDays) % 7 === 0 ? 0 : 1);
      const intervalMax = (Number(routine.maxIntervalDays) / 7).toFixed(Number(routine.maxIntervalDays) % 7 === 0 ? 0 : 1);
      return `
        <article class="routine-card ${alert ? "is-active" : ""} ${status.completed ? "is-completed" : ""}" data-edit-routine="${routine.id}" role="button" tabindex="0" aria-label="编辑周期计划 ${escapeHtml(routine.title)}">
          <div class="routine-card-top">
            <b>${escapeHtml(routine.title)}</b>
            <span class="routine-status ${status.completed ? "done" : alert ? "alert" : ""}">${status.label}</span>
          </div>
          ${status.completed
            ? `<div class="routine-window">${icon("i-check")}已完成全部 ${total} 次</div>`
            : `<div class="routine-window">${icon("i-calendar")}第 ${completed + 1} 次建议：${formatMonthDay(dateKey(status.nextStart))}—${formatMonthDay(dateKey(status.nextEnd))}</div>`}
          <div class="routine-meta">
            <span>间隔 ${intervalMin}–${intervalMax} 周</span>
            ${status.completed ? "" : `<span>${formatMonthDay(dateKey(status.remindDate))}开始提醒</span>`}
            <span>最近一次 ${formatMonthDay(routine.lastCompletedDate)}</span>
          </div>
          <div class="routine-progress">
            <div class="routine-progress-track"><i style="width:${pct}%"></i></div>
            <b>${completed} / ${total}</b>
          </div>
          ${status.completed ? "" : `<button class="routine-log-btn" type="button" data-log-routine="${routine.id}">${icon("i-check")}记录本次完成</button>`}
        </article>`;
    }).join("");
  }

  function currentDailyEntry() {
    const now = new Date();
    const utcDay = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    return DAILY_LIBRARY[((utcDay % DAILY_LIBRARY.length) + DAILY_LIBRARY.length) % DAILY_LIBRARY.length];
  }

  function renderDailyRead() {
    const entry = currentDailyEntry();
    const excerpt = entry.body.length > 92 ? `${entry.body.slice(0, 92)}…` : entry.body;
    $("#dailyReadCategory").textContent = entry.category;
    $("#dailyReadTitle").textContent = entry.title;
    $("#dailyReadExcerpt").textContent = excerpt;
    $("#dailyReadSource").textContent = entry.source;
    $("#dailyModalCategory").textContent = entry.category;
    $("#dailyModalTitle").textContent = entry.title;
    $("#dailyModalBody").textContent = entry.body;
    $("#dailyModalSource").textContent = `资料说明：${entry.source}`;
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
    $("#ledgerInsight").textContent = !summary.txs.length
      ? "本月暂无收支记录。"
      : summary.expense <= state.budget
      ? `本月预算剩余 ${formatCompactMoney(budgetRemaining)}。`
      : `本月超出预算 ${formatCompactMoney(Math.abs(budgetRemaining))}。`;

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
    const routineCount = state.routines.filter((routine) => Number(routine.completedCount) < Number(routine.totalCount)).length;

    $("#pendingTabCount").textContent = pendingTotal;
    $("#scheduleSummaryTitle").textContent = pendingTotal + routineCount
      ? `共有 ${pendingTotal + routineCount} 项未完成事项`
      : "近期没有待办事项";
    if (pending[0]) {
      const diff = Math.max(0, daysUntil(pending[0].date));
      $("#scheduleSummaryCopy").textContent = diff === 0 ? `下一件是今天 ${pending[0].time}` : `最近一件在 ${diff} 天后 · ${pending[0].title}`;
    } else if (pendingTodos[0]) {
      const diff = Math.max(0, daysUntil(pendingTodos[0].date));
      $("#scheduleSummaryCopy").textContent = diff === 0 ? `今天还有 ${pendingTodos.filter((todo) => todo.date === dateKey(new Date())).length} 项计划` : `最近计划在 ${diff} 天后 · ${pendingTodos[0].title}`;
    } else {
      $("#scheduleSummaryCopy").textContent = "暂无未完成事项";
    }

    $$("[data-schedule-tab]").forEach((button) => {
      button.classList.toggle("active", button.dataset.scheduleTab === currentScheduleTab);
    });

    if (!current.length && !currentTodos.length) {
      $("#scheduleGroups").innerHTML = emptyMarkup(
        currentScheduleTab === "upcoming" ? "i-spark" : "i-check",
        currentScheduleTab === "upcoming" ? "暂时没有待办" : "还没有完成记录",
        currentScheduleTab === "upcoming" ? "可在首页添加今日计划或提醒" : "暂无已完成记录"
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
      ? mode === "focus" ? "专注中" : "休息中"
      : isPaused ? "已暂停" : "未开始";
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
      $("#homeFocusSub").textContent = `${active.label || "自由专注"} · 点击查看`;
    } else if (active) {
      $("#homeFocusTitle").textContent = `${formatFocusTime(focusRemainingSeconds(active.mode))} · 已暂停`;
      $("#homeFocusSub").textContent = `${active.label || "自由专注"} · 回来继续`;
    } else {
      $("#homeFocusTitle").textContent = `25:00 · 番茄专注`;
      $("#homeFocusSub").textContent = "25 分钟专注";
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
      : emptyMarkup("i-timer", "暂无专注记录", "完成番茄钟后会显示在这里");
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
    $("#saveReminderPrimary span").textContent = existing ? "保存修改" : "保存待办";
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
      showToast("请输入待办内容", "error");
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

  function openRoutineForm(editId = null) {
    const routine = editId ? state.routines.find((item) => item.id === editId) : null;
    editingRoutineId = routine?.id || null;
    const defaults = routine || {
      title: "",
      totalCount: 5,
      completedCount: 0,
      lastCompletedDate: dateKey(new Date()),
      minIntervalDays: 14,
      maxIntervalDays: 21,
      reminderLeadDays: 7,
      note: ""
    };
    $("#routineFormTitle").textContent = routine ? "编辑周期计划" : "新建周期计划";
    $("#routineTitleInput").value = defaults.title;
    $("#routineTotalInput").value = defaults.totalCount;
    $("#routineCompletedInput").value = defaults.completedCount;
    $("#routineLastDateInput").value = defaults.lastCompletedDate;
    $("#routineMinWeeksInput").value = Number(defaults.minIntervalDays) / 7;
    $("#routineMaxWeeksInput").value = Number(defaults.maxIntervalDays) / 7;
    $("#routineLeadDaysInput").value = defaults.reminderLeadDays;
    $("#routineNoteInput").value = defaults.note || "";
    $("#deleteRoutineBtn").hidden = !routine;
    $("#saveRoutinePrimary span").textContent = routine ? "保存修改" : "保存周期计划";
    openLayer("routine");
    setTimeout(() => $("#routineTitleInput").focus(), 360);
  }

  function saveRoutine() {
    const title = $("#routineTitleInput").value.trim();
    const totalCount = Number($("#routineTotalInput").value);
    const completedCount = Number($("#routineCompletedInput").value);
    const lastCompletedDate = $("#routineLastDateInput").value;
    const minWeeks = Number($("#routineMinWeeksInput").value);
    const maxWeeks = Number($("#routineMaxWeeksInput").value);
    const reminderLeadDays = Number($("#routineLeadDaysInput").value);
    if (!title) {
      showToast("请输入事项名称", "error");
      return;
    }
    if (!Number.isInteger(totalCount) || totalCount < 1 || !Number.isInteger(completedCount) || completedCount < 0 || completedCount > totalCount) {
      showToast("请填写正确的总次数和已完成次数", "error");
      return;
    }
    if (!lastCompletedDate || !Number.isFinite(minWeeks) || !Number.isFinite(maxWeeks) || minWeeks <= 0 || maxWeeks < minWeeks) {
      showToast("请核对最近日期和间隔周数", "error");
      return;
    }
    if (!Number.isFinite(reminderLeadDays) || reminderLeadDays < 0) {
      showToast("提前提醒天数不能小于 0", "error");
      return;
    }
    const existing = editingRoutineId
      ? state.routines.find((item) => item.id === editingRoutineId)
      : null;
    const routine = {
      id: existing?.id || uid("routine"),
      title,
      totalCount,
      completedCount,
      lastCompletedDate,
      minIntervalDays: Math.round(minWeeks * 7),
      maxIntervalDays: Math.round(maxWeeks * 7),
      reminderLeadDays: Math.round(reminderLeadDays),
      note: $("#routineNoteInput").value.trim(),
      notifiedKey: null,
      createdAt: existing?.createdAt || Date.now()
    };
    if (existing) Object.assign(existing, routine);
    else state.routines.push(routine);
    editingRoutineId = null;
    saveState();
    renderAll();
    closeLayer("routine");
    showToast(existing ? `已更新周期计划「${title}」` : `已创建周期计划「${title}」`);
    checkDueNotifications();
  }

  function deleteEditingRoutine() {
    const routine = state.routines.find((item) => item.id === editingRoutineId);
    if (!routine) return;
    if (!window.confirm(`确定删除周期计划「${routine.title}」吗？`)) return;
    state.routines = state.routines.filter((item) => item.id !== editingRoutineId);
    editingRoutineId = null;
    saveState();
    renderAll();
    closeLayer("routine");
    showToast(`已删除周期计划「${routine.title}」`);
  }

  function openRoutineLog(id) {
    const routine = state.routines.find((item) => item.id === id);
    if (!routine) return;
    loggingRoutineId = id;
    $("#routineLogTitle").textContent = `记录「${routine.title}」`;
    $("#routineLogSummary").textContent = `当前已完成 ${routine.completedCount} / ${routine.totalCount} 次。本次日期保存后，将按实际日期重新计算下一次建议时间窗。`;
    $("#routineLogDateInput").value = dateKey(new Date());
    openLayer("routineLog");
  }

  function saveRoutineLog() {
    const routine = state.routines.find((item) => item.id === loggingRoutineId);
    if (!routine) return;
    const actualDate = $("#routineLogDateInput").value;
    if (!actualDate || actualDate < routine.lastCompletedDate) {
      showToast("本次日期不能早于最近一次日期", "error");
      return;
    }
    routine.lastCompletedDate = actualDate;
    routine.completedCount = Math.min(Number(routine.totalCount), Number(routine.completedCount) + 1);
    routine.notifiedKey = null;
    loggingRoutineId = null;
    saveState();
    renderAll();
    closeLayer("routineLog");
    const finished = Number(routine.completedCount) >= Number(routine.totalCount);
    showToast(finished
      ? `「${routine.title}」已完成全部 ${routine.totalCount} 次`
      : `已记录第 ${routine.completedCount} 次，下一次按 ${formatMonthDay(actualDate)} 重新计算`);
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
          $("#voiceHeadline").textContent = isFinal ? "识别结果" : "正在识别…";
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
    $("#voiceHeadline").textContent = "识别结果，请确认";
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
      const topPct = Math.round((top.amount / totalExpense) * 100);
      $("#reportQuote").textContent = `本月支出最多的是「${top.category}」，共 ${formatCompactMoney(top.amount)}，占总支出的 ${topPct}%。`;
      const budgetPct = Math.round((summary.expense / state.budget) * 100);
      $("#reportTip").textContent = budgetPct <= 100
        ? `当前预算使用 ${budgetPct}%，剩余 ${formatCompactMoney(Math.max(0, state.budget - summary.expense))}。`
        : `当前预算使用 ${budgetPct}%，已超出 ${formatCompactMoney(Math.max(0, summary.expense - state.budget))}。`;
    } else {
      $("#reportQuote").textContent = "本月暂无支出记录。";
      $("#reportTip").textContent = "暂无预算摘要。";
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
    state.routines.forEach((routine) => {
      const status = routineStatus(routine);
      if (!["booking", "window", "overdue"].includes(status.stage)) return;
      const notifyKey = `${status.stage}|${routine.lastCompletedDate}|${routine.completedCount}`;
      if (routine.notifiedKey === notifyKey) return;
      const nextCount = Number(routine.completedCount) + 1;
      const startText = formatMonthDay(dateKey(status.nextStart));
      const endText = formatMonthDay(dateKey(status.nextEnd));
      const title = status.stage === "booking"
        ? `${routine.title}：预约下一次`
        : status.stage === "window" ? `${routine.title}：进入建议时间窗` : `${routine.title}：已超过建议日期`;
      const body = status.stage === "booking"
        ? `第 ${nextCount}/${routine.totalCount} 次建议在 ${startText}—${endText} 完成。`
        : status.stage === "window"
          ? `第 ${nextCount}/${routine.totalCount} 次建议在 ${endText} 前完成。`
          : `第 ${nextCount}/${routine.totalCount} 次已超过建议日期 ${endText}。`;
      if ("Notification" in window && Notification.permission === "granted") {
        try { new Notification(title, { body, tag: `routine-${routine.id}` }); } catch (_) {}
      } else {
        showToast(`${title}：${body}`);
      }
      routine.notifiedKey = notifyKey;
      changed = true;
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

  function clearAllData() {
    if (!window.confirm("将清空这台设备上的全部账目、今日计划、待办提醒、周期计划与专注记录，且无法恢复。确定继续吗？")) return;
    const emptyState = buildSeedState();
    state.version = emptyState.version;
    state.budget = emptyState.budget;
    state.transactions = [];
    state.reminders = [];
    state.todos = [];
    state.routines = [];
    state.settings = emptyState.settings;
    state.focus = emptyState.focus;
    saveState();
    renderAll();
    showToast("已清空本机全部数据");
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

      const routineLogTarget = event.target.closest("[data-log-routine]");
      if (routineLogTarget) {
        openRoutineLog(routineLogTarget.dataset.logRoutine);
        return;
      }

      const editRoutineTarget = event.target.closest("[data-edit-routine]");
      if (editRoutineTarget) {
        openRoutineForm(editRoutineTarget.dataset.editRoutine);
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
    $("#addRoutineBtn").addEventListener("click", () => openRoutineForm());
    $("#saveRoutineTop").addEventListener("click", saveRoutine);
    $("#saveRoutinePrimary").addEventListener("click", saveRoutine);
    $("#deleteRoutineBtn").addEventListener("click", deleteEditingRoutine);
    $("#saveRoutineLogTop").addEventListener("click", saveRoutineLog);
    $("#saveRoutineLogPrimary").addEventListener("click", saveRoutineLog);
    $("#dailyReadCard").addEventListener("click", () => openLayer("dailyRead"));
    $("#todayPlanForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const input = $("#todayPlanInput");
      const title = input.value.trim();
      if (!title) {
        showToast("请输入待办内容", "error");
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
    $("#resetRow").addEventListener("click", clearAllData);
    $("#installBtnDesktop").addEventListener("click", useInstallPrompt);
    $("#installBtnMobile").addEventListener("click", useInstallPrompt);

    document.addEventListener("keydown", (event) => {
      if ((event.key === "Enter" || event.key === " ") && document.activeElement?.matches?.("[data-edit-todo], [data-edit-routine], [data-edit-reminder], [data-edit-transaction], #dailyReadCard")) {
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
