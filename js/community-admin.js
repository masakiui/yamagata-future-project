
/* =========================================
   YAMAGATA FUTURE PROJECT
   COMMUNITY ADMIN SYSTEM v1
========================================= */

// =========================================
// SUPABASE SETTINGS
// =========================================

const SUPABASE_URL =
  "https://crktpinmcizkgnitapxm.supabase.co";

// community.js に設定している既存の
// Publishable key をここにも設定する
const SUPABASE_KEY =
  "sb_publishable_CMnhdVLulSGBbLVyqfsV5Q_-urygkBw";

// 管理者専用の認証セッションを使用する。
// 一般利用者の匿名セッションとは分離する。
const { createClient } = window.supabase;

const adminDB = createClient(
  SUPABASE_URL,
  SUPABASE_KEY,
  {
    auth: {
      storageKey: "yamagata-community-admin-auth",
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false
    }
  }
);

// =========================================
// ELEMENTS
// =========================================

const loginSection =
  document.getElementById("admin-login-section");

const dashboardSection =
  document.getElementById("admin-dashboard-section");

const loginForm =
  document.getElementById("admin-login-form");

const emailInput =
  document.getElementById("admin-email");

const passwordInput =
  document.getElementById("admin-password");

const loginButton =
  document.getElementById("admin-login-button");

const loginStatus =
  document.getElementById("admin-login-status");

const adminStatus =
  document.getElementById("admin-status");

const logoutButton =
  document.getElementById("admin-logout-button");

const reportList =
  document.getElementById("admin-report-list");


// =========================================
// STATUS
// =========================================

function setLoginStatus(message) {
  loginStatus.textContent = message;
}

function setAdminStatus(message) {
  adminStatus.textContent = message;
}


// =========================================
// LOGIN / DASHBOARD DISPLAY
// =========================================

function showLogin() {
  loginSection.classList.remove("admin-hidden");
  dashboardSection.classList.add("admin-hidden");
}

function showDashboard() {
  loginSection.classList.add("admin-hidden");
  dashboardSection.classList.remove("admin-hidden");
}


// =========================================
// ADMIN AUTHORIZATION
// =========================================

async function verifyAdmin() {
  const {
    data: { user },
    error: userError
  } = await adminDB.auth.getUser();

  if (userError || !user) {
    throw new Error("ログイン情報を確認できません。");
  }

  // 管理者専用RPCで権限を確認する。
  // 一般ユーザーや匿名ユーザーは拒否される。
  const {
    data,
    error
  } = await adminDB.rpc("get_admin_reports");

  if (error) {
    throw new Error("管理者権限を確認できませんでした。");
  }

  return data;
}


// =========================================
// INITIALIZE
// =========================================

async function initializeAdmin() {
  showLogin();

  setLoginStatus("認証状態を確認しています...");

  try {
    const {
      data: { session },
      error
    } = await adminDB.auth.getSession();

    if (error) throw error;

    if (!session) {
      setLoginStatus("管理者アカウントでログインしてください。");
      return;
    }

    // セッションがあっても管理者権限を必ず検証
    const reports = await verifyAdmin();

    showDashboard();
    renderReports(reports);

    setAdminStatus("管理者としてログインしています。");

  } catch (error) {
    console.error(error);

    await adminDB.auth.signOut();

    showLogin();
    setLoginStatus(
      "認証できませんでした。管理者アカウントを確認してください。"
    );
  }
}


// =========================================
// LOGIN
// =========================================

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      setLoginStatus("メールアドレスとパスワードを入力してください。");
      return;
    }

    loginButton.disabled = true;
    setLoginStatus("ログインしています...");

    try {
      const {
        data,
        error
      } = await adminDB.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      if (!data.user) {
        throw new Error("ユーザー情報を取得できませんでした。");
      }

      // ログイン成功だけでは管理画面を開かない。
      // データ取得RPCで管理者権限を確認する。
      const reports = await verifyAdmin();

      passwordInput.value = "";

      showDashboard();
      renderReports(reports);

      setAdminStatus("管理者としてログインしました。");
      setLoginStatus("");

    } catch (error) {
      console.error(error);

      await adminDB.auth.signOut();

      setLoginStatus(
        "ログインできませんでした。認証情報と管理者権限を確認してください。"
      );

    } finally {
      loginButton.disabled = false;
    }
  });
}


// =========================================
// LOAD REPORTS
// =========================================

async function loadReports() {
  setAdminStatus("通報データを取得しています...");

  reportList.replaceChildren();

  const loading = document.createElement("p");
  loading.textContent = "読み込み中...";
  reportList.appendChild(loading);

  try {
    const {
      data,
      error
    } = await adminDB.rpc("get_admin_reports");

    if (error) throw error;

    renderReports(data);

    setAdminStatus(
      `${data.length}件の通報を取得しました。`
    );

  } catch (error) {
    console.error(error);

    reportList.replaceChildren();

    const message = document.createElement("p");
    message.textContent =
      "通報データを取得できませんでした。";

    reportList.appendChild(message);

    setAdminStatus(
      "取得に失敗しました。管理者権限と通信状態を確認してください。"
    );
  }
}


// =========================================
// REPORT LABELS
// =========================================

function getReasonLabel(reason) {
  const labels = {
    harassment: "誹謗中傷・嫌がらせ",
    personal_info: "個人情報の公開",
    spam: "スパム・迷惑行為",
    impersonation: "なりすまし",
    copyright: "著作権・権利侵害",
    other: "その他"
  };

  return labels[reason] || "不明";
}

function getStatusLabel(status) {
  const labels = {
    pending: "未対応",
    reviewing: "確認中",
    resolved: "対応完了",
    rejected: "対応不要"
  };

  return labels[status] || "不明";
}

function getTargetLabel(type) {
  if (type === "post") return "投稿";
  if (type === "reply") return "返信";
  return "不明";
}


// =========================================
// RENDER REPORTS
// =========================================

function renderReports(reports) {
  reportList.replaceChildren();

  if (!reports || reports.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "現在、通報はありません。";

    reportList.appendChild(empty);
    return;
  }

  reports.forEach((report) => {
    const card = document.createElement("article");
    card.className = "admin-report";

    // 通報日時
    const date = document.createElement("p");
    date.className = "admin-report-meta";
    date.textContent =
      `通報日時：${new Date(report.reported_at).toLocaleString("ja-JP")}`;

    // 通報対象
    const target = document.createElement("p");
    target.className = "admin-report-meta";
    target.textContent =
      `${getTargetLabel(report.target_type)} ID：${report.target_id}`;

    // 通報理由
    const reason = document.createElement("h3");
    reason.textContent =
      `通報理由：${getReasonLabel(report.reason)}`;

    // 対象の投稿・返信
    const contentTitle = document.createElement("strong");
    contentTitle.textContent = "通報対象の内容";

    const content = document.createElement("p");
    content.className = "admin-report-content";
    content.textContent =
      report.content_body || "対象の内容を取得できませんでした。";

    // 詳細
    const detailTitle = document.createElement("strong");
    detailTitle.textContent = "通報者からの詳細";

    const detail = document.createElement("p");
    detail.textContent =
      report.details || "詳細情報はありません。";

    // 現在の状況
    const currentStatus = document.createElement("p");
    currentStatus.textContent =
      `現在の対応状況：${getStatusLabel(report.status)}`;

    // ステータス変更
    const actions = document.createElement("div");
    actions.className = "admin-report-actions";

    const select = document.createElement("select");
    select.setAttribute(
      "aria-label",
      `通報ID ${report.report_id} の対応状況`
    );

    const statuses = [
      { value: "pending", label: "未対応" },
      { value: "reviewing", label: "確認中" },
      { value: "resolved", label: "対応完了" },
      { value: "rejected", label: "対応不要" }
    ];

    statuses.forEach((item) => {
      const option = document.createElement("option");
      option.value = item.value;
      option.textContent = item.label;

      if (item.value === report.status) {
        option.selected = true;
      }

      select.appendChild(option);
    });

    const updateButton = document.createElement("button");
    updateButton.type = "button";
    updateButton.className = "button button-primary";
    updateButton.textContent = "対応状況を保存";

    updateButton.addEventListener("click", async () => {
      await updateReportStatus(
        report.report_id,
        select.value,
        updateButton
      );
    });

    actions.append(select, updateButton);

    card.append(
      date,
      target,
      reason,
      contentTitle,
      content,
      detailTitle,
      detail,
      currentStatus,
      actions
    );

    reportList.appendChild(card);
  });
}


// =========================================
// UPDATE REPORT STATUS
// =========================================

async function updateReportStatus(
  reportId,
  status,
  button
) {
  const confirmed = window.confirm(
    "この通報の対応状況を変更しますか？"
  );

  if (!confirmed) return;

  button.disabled = true;
  button.textContent = "保存中...";

  try {
    const {
      data,
      error
    } = await adminDB.rpc(
      "update_admin_report_status",
      {
        p_report_id: reportId,
        p_status: status
      }
    );

    if (error) throw error;

    if (data !== true) {
      throw new Error("通報情報を更新できませんでした。");
    }

    setAdminStatus("対応状況を更新しました。");

    await loadReports();

  } catch (error) {
    console.error(error);

    setAdminStatus(
      "更新できませんでした。管理者権限や通信状態を確認してください。"
    );

    button.disabled = false;
    button.textContent = "対応状況を保存";
  }
}


// =========================================
// LOGOUT
// =========================================

if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    const confirmed = window.confirm(
      "管理画面からログアウトしますか？"
    );

    if (!confirmed) return;

    logoutButton.disabled = true;

    try {
      const { error } = await adminDB.auth.signOut();

      if (error) throw error;

      showLogin();

      loginForm.reset();

      setLoginStatus("ログアウトしました。");
      setAdminStatus("");

      reportList.replaceChildren();

    } catch (error) {
      console.error(error);

      setAdminStatus("ログアウトに失敗しました。");

    } finally {
      logoutButton.disabled = false;
    }
  });
}


// =========================================
// START
// =========================================

initializeAdmin();

