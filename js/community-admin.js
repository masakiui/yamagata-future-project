
/* =========================================
   YAMAGATA FUTURE PROJECT
   COMMUNITY ADMIN SYSTEM v2
   REPORT + MEMBERS REVIEW
========================================= */

// =========================================
// SUPABASE SETTINGS
// =========================================

const SUPABASE_URL =
  "https://crktpinmcizkgnitapxm.supabase.co";

// 現在使用しているPublishable Keyを設定する
const SUPABASE_KEY =
  "sb_publishable_CMnhdVLulSGBbLVyqfsV5Q_-urygkBw";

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

const memberList =
  document.getElementById("admin-member-list");

const memberStatus =
  document.getElementById("admin-member-status");

const reportRefreshButton =
  document.getElementById("admin-report-refresh-button");

const memberRefreshButton =
  document.getElementById("admin-member-refresh-button");


// =========================================
// STATUS
// =========================================

function setLoginStatus(message) {
  loginStatus.textContent = message;
}

function setAdminStatus(message) {
  adminStatus.textContent = message;
}

function setMemberStatus(message) {
  memberStatus.textContent = message;
}


// =========================================
// DISPLAY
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
// LOAD ALL ADMIN DATA
// =========================================

async function loadAdminData() {
  await Promise.all([
    loadReports(),
    loadMemberRequests()
  ]);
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
      setLoginStatus(
        "管理者アカウントでログインしてください。"
      );
      return;
    }

    await verifyAdmin();

    showDashboard();

    setAdminStatus(
      "管理者としてログインしています。"
    );

    await loadAdminData();

  } catch (error) {
    console.error("管理者初期化エラー:", error);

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
      setLoginStatus(
        "メールアドレスとパスワードを入力してください。"
      );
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
        throw new Error(
          "ユーザー情報を取得できませんでした。"
        );
      }

      await verifyAdmin();

      passwordInput.value = "";

      showDashboard();

      setLoginStatus("");

      setAdminStatus(
        "管理者としてログインしました。"
      );

      await loadAdminData();

    } catch (error) {
      console.error("管理者ログインエラー:", error);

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
// LOAD REPORTS
// =========================================

async function loadReports() {
  reportList.replaceChildren();

  const loading = document.createElement("p");
  loading.textContent = "通報データを読み込んでいます...";

  reportList.appendChild(loading);

  try {
    const {
      data,
      error
    } = await adminDB.rpc("get_admin_reports");

    if (error) throw error;

    renderReports(data);

  } catch (error) {
    console.error("通報取得エラー:", error);

    reportList.replaceChildren();

    const message = document.createElement("p");
    message.textContent =
      "通報データを取得できませんでした。";

    reportList.appendChild(message);
  }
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

    const date = document.createElement("p");
    date.className = "admin-report-meta";
    date.textContent =
      `通報日時：${new Date(report.reported_at).toLocaleString("ja-JP")}`;

    const target = document.createElement("p");
    target.className = "admin-report-meta";
    target.textContent =
      `${getTargetLabel(report.target_type)} ID：${report.target_id}`;

    const reason = document.createElement("h3");
    reason.textContent =
      `通報理由：${getReasonLabel(report.reason)}`;

    const contentTitle = document.createElement("strong");
    contentTitle.textContent = "通報対象の内容";

    const content = document.createElement("p");
    content.className = "admin-report-content";
    content.textContent =
      report.content_body ||
      "対象の内容を取得できませんでした。";

    const detailTitle = document.createElement("strong");
    detailTitle.textContent = "通報者からの詳細";

    const detail = document.createElement("p");
    detail.textContent =
      report.details || "詳細情報はありません。";

    const currentStatus = document.createElement("p");
    currentStatus.textContent =
      `現在の対応状況：${getStatusLabel(report.status)}`;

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
      throw new Error(
        "通報情報を更新できませんでした。"
      );
    }

    setAdminStatus("対応状況を更新しました。");

    await loadReports();

  } catch (error) {
    console.error("通報更新エラー:", error);

    setAdminStatus(
      "更新できませんでした。管理者権限や通信状態を確認してください。"
    );

    button.disabled = false;
    button.textContent = "対応状況を保存";
  }
}


// =========================================
// MEMBER LABELS
// =========================================

function getMemberTypeLabel(type) {
  const labels = {
    individual: "個人",
    company: "企業",
    organization: "団体",
    sole_proprietor: "個人事業主"
  };

  return labels[type] || "不明";
}


// =========================================
// LOAD MEMBER REQUESTS
// =========================================

async function loadMemberRequests() {
  memberList.replaceChildren();

  const loading = document.createElement("p");
  loading.textContent =
    "確認申請を読み込んでいます...";

  memberList.appendChild(loading);

  setMemberStatus("申請を取得しています...");

  try {
    const {
      data,
      error
    } = await adminDB.rpc(
      "get_admin_community_member_requests"
    );

    if (error) throw error;

    renderMemberRequests(data);

    setMemberStatus(
      `${data ? data.length : 0}件の確認申請があります。`
    );

  } catch (error) {
    console.error("MEMBERS申請取得エラー:", error);

    memberList.replaceChildren();

    const message = document.createElement("p");
    message.textContent =
      "確認申請を取得できませんでした。";

    memberList.appendChild(message);

    setMemberStatus(
      "取得に失敗しました。管理者権限とRPC設定を確認してください。"
    );
  }
}


// =========================================
// RENDER MEMBER REQUESTS
// =========================================

function renderMemberRequests(members) {
  memberList.replaceChildren();

  if (!members || members.length === 0) {
    const empty = document.createElement("p");

    empty.textContent =
      "現在、確認申請中のメンバーはいません。";

    memberList.appendChild(empty);
    return;
  }

  members.forEach((member) => {
    const card = document.createElement("article");
    card.className = "admin-member";

    // RPCの戻り値がidまたはmember_idのどちらでも対応
    const memberId =
      member.id ?? member.member_id;

    if (memberId === undefined || memberId === null) {
      console.error(
        "メンバーIDが取得できません:",
        member
      );
      return;
    }

    const name = document.createElement("h3");
    name.textContent =
      member.display_name || "名称未設定";

    const type = document.createElement("p");
    type.className = "admin-member-meta";
    type.textContent =
      `登録区分：${getMemberTypeLabel(member.member_type)}`;

    const status = document.createElement("span");
    status.className = "admin-member-status";
    status.textContent = "確認申請中";

    const descriptionTitle =
      document.createElement("strong");

    descriptionTitle.textContent = "説明";

    const description = document.createElement("p");
    description.className =
      "admin-member-description";

    description.textContent =
      member.description || "説明は登録されていません。";

    const requestDate = document.createElement("p");
    requestDate.className = "admin-member-meta";

    const requestedAt =
      member.verification_requested_at ||
      member.created_at;

    requestDate.textContent =
      requestedAt
        ? `申請日時：${new Date(requestedAt).toLocaleString("ja-JP")}`
        : "申請日時：不明";

    const actions = document.createElement("div");
    actions.className = "admin-member-actions";

    // 確認済みにする
    const approveButton =
      document.createElement("button");

    approveButton.type = "button";
    approveButton.className =
      "button button-primary";

    approveButton.textContent = "確認済みにする";

    approveButton.addEventListener("click", async () => {
      await reviewMember(
        memberId,
        "verified",
        approveButton,
        rejectButton
      );
    });

    // 未確認に戻す
    const rejectButton =
      document.createElement("button");

    rejectButton.type = "button";
    rejectButton.className =
      "button button-secondary";

    rejectButton.textContent = "未確認に戻す";

    rejectButton.addEventListener("click", async () => {
      await reviewMember(
        memberId,
        "unverified",
        rejectButton,
        approveButton
      );
    });

    actions.append(
      approveButton,
      rejectButton
    );

    card.append(
      name,
      type,
      status,
      descriptionTitle,
      description,
      requestDate,
      actions
    );

    memberList.appendChild(card);
  });
}


// =========================================
// REVIEW MEMBER
// =========================================

async function reviewMember(
  memberId,
  decision,
  button,
  otherButton
) {
  const isApprove = decision === "verified";

  const message = isApprove
    ? "このメンバーを確認済みにしますか？"
    : "この申請を承認せず、未確認に戻しますか？";

  const confirmed = window.confirm(message);

  if (!confirmed) return;

  button.disabled = true;
  otherButton.disabled = true;

  button.textContent = "処理中...";

  try {
    const {
      data,
      error
    } = await adminDB.rpc(
      "review_community_member",
      {
        p_member_id: memberId,
        p_decision: decision
      }
    );

    if (error) throw error;

    if (data !== true) {
      throw new Error(
        "メンバー情報を更新できませんでした。"
      );
    }

    setMemberStatus(
      isApprove
        ? "メンバーを確認済みにしました。"
        : "メンバーを未確認に戻しました。"
    );

    await loadMemberRequests();

  } catch (error) {
    console.error("MEMBERS審査エラー:", error);

    setMemberStatus(
      "審査処理に失敗しました。管理者権限と通信状態を確認してください。"
    );

    button.disabled = false;
    otherButton.disabled = false;

    button.textContent =
      isApprove
        ? "確認済みにする"
        : "未確認に戻す";
  }
}


// =========================================
// REFRESH BUTTONS
// =========================================

if (reportRefreshButton) {
  reportRefreshButton.addEventListener(
    "click",
    loadReports
  );
}

if (memberRefreshButton) {
  memberRefreshButton.addEventListener(
    "click",
    loadMemberRequests
  );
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
      const { error } =
        await adminDB.auth.signOut();

      if (error) throw error;

      showLogin();

      loginForm.reset();

      setLoginStatus("ログアウトしました。");
      setAdminStatus("");
      setMemberStatus("");

      reportList.replaceChildren();
      memberList.replaceChildren();

    } catch (error) {
      console.error("ログアウトエラー:", error);

      setAdminStatus(
        "ログアウトに失敗しました。"
      );

    } finally {
      logoutButton.disabled = false;
    }
  });
}


// =========================================
// START
// =========================================

initializeAdmin();
