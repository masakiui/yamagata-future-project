
(() => {
  "use strict";

  // ==========================================
  // Supabase設定
  // ==========================================

  const SUPABASE_URL =
    "https://crktpinmcizkgnitapxm.supabase.co";

  // community.js に設定済みのPublishable keyをコピーする
  const SUPABASE_KEY = "sb_publishable_CMnhdVLulSGBbLVyqfsV5Q_-urygkBw";

  // 管理画面と同じ認証ストレージを使用する
  const AUTH_STORAGE_KEY = "yamagata-community-admin-auth";

  // ==========================================
  // DOM取得
  // ==========================================

  const form = document.getElementById("community-reset-form");
  const passwordInput = document.getElementById("reset-password");
  const confirmInput = document.getElementById("reset-password-confirm");
  const submitButton = document.getElementById("reset-submit-button");
  const status = document.getElementById("reset-status");

  if (
    !form ||
    !passwordInput ||
    !confirmInput ||
    !submitButton ||
    !status
  ) {
    console.error("Password reset: HTML elements not found.");
    return;
  }

  // ==========================================
  // Supabase初期化
  // ==========================================

  if (
    !window.supabase ||
    typeof window.supabase.createClient !== "function"
  ) {
    status.textContent =
      "Supabaseの読み込みに失敗しました。ページを再読み込みしてください。";
    return;
  }

  if (
    !SUPABASE_KEY ||
    SUPABASE_KEY === "ここにPublishable keyを設定"
  ) {
    status.textContent =
      "SupabaseのPublishable keyが設定されていません。";
    return;
  }

  const supabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
      auth: {
        storageKey: AUTH_STORAGE_KEY,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );

  // ==========================================
  // 認証状態
  // ==========================================

  let recoveryReady = false;
  let isUpdating = false;

  // SupabaseがURLから認証情報を取得する前に確認する
  const hashParams = new URLSearchParams(
    window.location.hash.substring(1)
  );

  const recoveryInUrl =
    hashParams.get("type") === "recovery";

  function setStatus(message, type = "info") {
    status.textContent = message;

    if (type === "error") {
      status.style.color = "#FF9999";
    } else if (type === "success") {
      status.style.color = "#C4D9B9";
    } else {
      status.style.color = "#AABBB0";
    }
  }

  function setFormEnabled(enabled) {
    passwordInput.disabled = !enabled;
    confirmInput.disabled = !enabled;
    submitButton.disabled = !enabled;

    submitButton.style.opacity = enabled ? "1" : "0.6";
  }

  // ==========================================
  // パスワード再設定セッションの確認
  // ==========================================

  async function initializeReset() {
    setFormEnabled(false);

    setStatus("再設定リンクを確認しています...");

    try {
      const {
        data: { session },
        error
      } = await supabase.auth.getSession();

      if (error) {
        throw error;
      }

      if (session && recoveryInUrl) {
        recoveryReady = true;
      }

      if (recoveryReady) {
        setFormEnabled(true);

        setStatus(
          "認証できました。新しいパスワードを入力してください。",
          "success"
        );

        return;
      }

      setStatus(
        "再設定用の認証情報を確認できませんでした。メール内のリンクが期限切れ、または無効になっている可能性があります。",
        "error"
      );

    } catch (error) {
      console.error("Reset initialization error:", error);

      setStatus(
        "認証の確認に失敗しました。再設定メールを確認してください。",
        "error"
      );
    }
  }

  // Supabaseからの認証イベントを監視
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY" && session) {
      recoveryReady = true;

      setFormEnabled(true);

      setStatus(
        "認証できました。新しいパスワードを入力してください。",
        "success"
      );
    }
  });

  // ==========================================
  // パスワード更新
  // ==========================================

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (isUpdating) {
      return;
    }

    if (!recoveryReady) {
      setStatus(
        "再設定用の認証が確認できません。メール内のリンクを確認してください。",
        "error"
      );
      return;
    }

    const password = passwordInput.value;
    const confirmPassword = confirmInput.value;

    if (password.length < 8) {
      setStatus(
        "パスワードは8文字以上にしてください。",
        "error"
      );
      return;
    }

    if (password !== confirmPassword) {
      setStatus(
        "2つのパスワードが一致していません。",
        "error"
      );
      return;
    }

    isUpdating = true;
    setFormEnabled(false);

    submitButton.textContent = "更新しています...";

    try {
      const { data, error } =
        await supabase.auth.updateUser({
          password: password
        });

      if (error) {
        throw error;
      }

      if (!data.user) {
        throw new Error("ユーザー情報を確認できませんでした。");
      }

      passwordInput.value = "";
      confirmInput.value = "";

      setStatus(
        "パスワードを更新しました。管理画面から新しいパスワードでログインしてください。",
        "success"
      );

      submitButton.textContent = "更新完了";

      recoveryReady = false;

      // 認証トークンをURLから除去
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );

      const loginLink = document.createElement("a");

      loginLink.href = "./community-admin.html";
      loginLink.textContent = "管理画面へ戻る";
      loginLink.className = "button button-primary";
      loginLink.style.display = "inline-block";
      loginLink.style.marginTop = "20px";

      status.appendChild(document.createElement("br"));
      status.appendChild(loginLink);

    } catch (error) {
      console.error("Password update error:", error);

      setStatus(
        "パスワードの更新に失敗しました。認証リンクの有効期限やパスワード設定を確認してください。",
        "error"
      );

      setFormEnabled(true);
      submitButton.textContent = "パスワードを更新する";

    } finally {
      isUpdating = false;
    }
  });

  // ==========================================
  // 起動
  // ==========================================

  initializeReset();

})();
