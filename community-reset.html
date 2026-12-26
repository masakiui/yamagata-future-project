
(() => {
  "use strict";

  // ==========================================
  // Supabase設定
  // ==========================================

  const SUPABASE_URL =
    "https://crktpinmcizkgnitapxm.supabase.co";

  // 現在設定しているPublishable keyをそのまま残す
  const SUPABASE_KEY = "sb_publishable_CMnhdVLulSGBbLVyqfsV5Q_-urygkBw";

  // 管理画面と共通の認証ストレージ
  const AUTH_STORAGE_KEY =
    "yamagata-community-admin-auth";

  // ==========================================
  // DOM
  // ==========================================

  const form = document.getElementById("community-reset-form");
  const passwordInput = document.getElementById("reset-password");
  const confirmInput = document.getElementById("reset-password-confirm");
  const submitButton = document.getElementById("reset-submit-button");
  const status = document.getElementById("reset-status");

  if (!form || !passwordInput || !confirmInput ||
      !submitButton || !status) {
    console.error("Reset page elements not found.");
    return;
  }

  function showStatus(message, type = "info") {
    status.textContent = message;

    status.style.color =
      type === "error" ? "#FF9999" :
      type === "success" ? "#C4D9B9" :
      "#AABBB0";
  }

  function setFormEnabled(enabled) {
    passwordInput.disabled = !enabled;
    confirmInput.disabled = !enabled;
    submitButton.disabled = !enabled;
    submitButton.style.opacity = enabled ? "1" : "0.6";
  }

  // ==========================================
  // Supabase初期化
  // ==========================================

  if (!window.supabase ||
      typeof window.supabase.createClient !== "function") {
    showStatus(
      "Supabaseの読み込みに失敗しました。",
      "error"
    );
    return;
  }

  if (!SUPABASE_KEY ||
      SUPABASE_KEY === "ここに現在のPublishable key") {
    showStatus(
      "SupabaseのPublishable keyが設定されていません。",
      "error"
    );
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

        // URLの認証情報はこのファイルで処理する
        detectSessionInUrl: false,

        flowType: "pkce"
      }
    }
  );

  // ==========================================
  // 認証状態
  // ==========================================

  let recoveryReady = false;
  let isUpdating = false;

  // ==========================================
  // URL認証情報の処理
  // ==========================================

  async function processRecoveryUrl() {
    setFormEnabled(false);

    showStatus("再設定リンクを確認しています...");

    try {
      const url = new URL(window.location.href);

      const queryError =
        url.searchParams.get("error_description") ||
        url.searchParams.get("error");

      if (queryError) {
        throw new Error(
          "再設定リンクが無効、または期限切れです。"
        );
      }

      // ----------------------------------------
      // 方式1：PKCE（?code=...）
      // ----------------------------------------

      const code = url.searchParams.get("code");

      if (code) {
        const { data, error } =
          await supabase.auth.exchangeCodeForSession(code);

        if (error) {
          throw error;
        }

        if (!data.session || !data.user) {
          throw new Error(
            "認証セッションを取得できませんでした。"
          );
        }

        recoveryReady = true;

        // 認証コードをURLから除去
        window.history.replaceState(
          {},
          document.title,
          url.pathname
        );

        enablePasswordForm();
        return;
      }

      // ----------------------------------------
      // 方式2：従来のトークン方式（#...）
      // ----------------------------------------

      const hashParams = new URLSearchParams(
        url.hash.substring(1)
      );

      const tokenError =
        hashParams.get("error_description") ||
        hashParams.get("error");

      if (tokenError) {
        throw new Error(
          "再設定リンクが無効、または期限切れです。"
        );
      }

      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      const tokenType = hashParams.get("type");

      if (
        accessToken &&
        refreshToken &&
        tokenType === "recovery"
      ) {
        const { data, error } =
          await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });

        if (error) {
          throw error;
        }

        if (!data.session || !data.user) {
          throw new Error(
            "認証セッションを取得できませんでした。"
          );
        }

        recoveryReady = true;

        // トークンをURLから除去
        window.history.replaceState(
          {},
          document.title,
          url.pathname
        );

        enablePasswordForm();
        return;
      }

      throw new Error(
        "再設定用の認証情報が見つかりません。メール内のリンクからアクセスしてください。"
      );

    } catch (error) {
      console.error("Recovery authentication error:", error);

      recoveryReady = false;

      setFormEnabled(false);

      showStatus(
        error.message ||
        "認証に失敗しました。再設定リンクを確認してください。",
        "error"
      );
    }
  }

  // ==========================================
  // 認証成功
  // ==========================================

  function enablePasswordForm() {
    recoveryReady = true;

    setFormEnabled(true);

    showStatus(
      "認証に成功しました。新しいパスワードを入力してください。",
      "success"
    );
  }

  // ==========================================
  // パスワード更新
  // ==========================================

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (isUpdating) return;

    if (!recoveryReady) {
      showStatus(
        "再設定用の認証が完了していません。",
        "error"
      );
      return;
    }

    const password = passwordInput.value;
    const confirmPassword = confirmInput.value;

    if (password.length < 8) {
      showStatus(
        "パスワードは8文字以上にしてください。",
        "error"
      );
      return;
    }

    if (password !== confirmPassword) {
      showStatus(
        "2つのパスワードが一致していません。",
        "error"
      );
      return;
    }

    isUpdating = true;
    setFormEnabled(false);

    submitButton.textContent = "更新しています...";

    try {
      // 更新直前にもセッションを確認
      const {
        data: { session },
        error: sessionError
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (!session) {
        throw new Error(
          "認証セッションが失効しました。"
        );
      }

      const { data, error } =
        await supabase.auth.updateUser({
          password: password
        });

      if (error) {
        throw error;
      }

      if (!data.user) {
        throw new Error(
          "ユーザー情報を確認できませんでした。"
        );
      }

      passwordInput.value = "";
      confirmInput.value = "";

      recoveryReady = false;

      showStatus(
        "パスワードを更新しました。管理画面から新しいパスワードでログインしてください。",
        "success"
      );

      submitButton.textContent = "更新完了";

      // 管理画面へのリンク
      const loginLink = document.createElement("a");

      loginLink.href = "./community-admin.html";
      loginLink.textContent = "管理画面へ戻る";
      loginLink.className = "button button-primary";
      loginLink.style.display = "inline-block";
      loginLink.style.marginTop = "20px";

      status.appendChild(
        document.createElement("br")
      );

      status.appendChild(loginLink);

    } catch (error) {
      console.error("Password update error:", error);

      showStatus(
        error.message ||
        "パスワードの更新に失敗しました。",
        "error"
      );

      setFormEnabled(true);

      submitButton.textContent =
        "パスワードを更新する";

    } finally {
      isUpdating = false;
    }
  });

  // ==========================================
  // Supabase認証イベント
  // ==========================================

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY" && session) {
      enablePasswordForm();
    }
  });

  // ==========================================
  // 起動
  // ==========================================

  processRecoveryUrl();

})();
