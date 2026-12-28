
(() => {
  "use strict";

  const CATEGORIES = [
    "お祭り・地域イベント",
    "音楽・文化",
    "スポーツ",
    "交流会・ミートアップ",
    "ボランティア",
    "セミナー・勉強会",
    "マーケット・フリーマーケット",
    "その他"
  ];

  const escapeHTML = (value) => {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  };

  const formatDate = (value) => {
    if (!value) return "日時未設定";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "日時未設定";

    return new Intl.DateTimeFormat("ja-JP", {
      year: "numeric",
      month: "long",
      day: "numeric",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  };

  const formatEndDate = (value) => {
    if (!value) return "";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat("ja-JP", {
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  };

  const isFuture = (value) => {
    const date = new Date(value);
    return !Number.isNaN(date.getTime()) && date.getTime() >= Date.now();
  };

  const styles = `
    #community-forum {
      color: inherit;
      width: 100%;
    }

    #community-forum .forum-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 24px;
    }

    #community-forum .forum-count {
      font-size: 14px;
      opacity: .7;
    }

    #community-forum .forum-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
      gap: 18px;
    }

    #community-forum .forum-card {
      border: 1px solid rgba(128,128,128,.25);
      border-radius: 14px;
      padding: 20px;
      background: var(--card-bg, rgba(128,128,128,.04));
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }

    #community-forum .forum-card-category {
      font-size: 12px;
      font-weight: 700;
      opacity: .75;
    }

    #community-forum .forum-card-title {
      font-size: 19px;
      font-weight: 700;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }

    #community-forum .forum-card-description {
      font-size: 14px;
      line-height: 1.7;
      opacity: .8;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    #community-forum .forum-meta {
      display: grid;
      gap: 7px;
      font-size: 13px;
      opacity: .85;
    }

    #community-forum .forum-status {
      display: inline-block;
      width: fit-content;
      border-radius: 999px;
      padding: 4px 10px;
      background: rgba(128,128,128,.13);
      font-size: 12px;
      font-weight: 700;
    }

    #community-forum .forum-button {
      display: inline-flex;
      justify-content: center;
      align-items: center;
      border: 1px solid currentColor;
      border-radius: 8px;
      padding: 10px 16px;
      min-height: 42px;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      text-decoration: none;
    }

    #community-forum .forum-button:hover {
      opacity: .7;
    }

    #community-forum .forum-card .forum-button {
      margin-top: auto;
    }

    #community-forum .forum-message {
      padding: 36px 20px;
      text-align: center;
      border: 1px dashed rgba(128,128,128,.4);
      border-radius: 14px;
      line-height: 1.8;
    }

    #community-forum .forum-detail {
      margin-top: 24px;
      padding: 24px;
      border: 1px solid rgba(128,128,128,.3);
      border-radius: 14px;
      background: var(--card-bg, rgba(128,128,128,.04));
    }

    #community-forum .forum-detail h3 {
      font-size: 22px;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }

    #community-forum .forum-detail-content {
      margin: 20px 0;
      line-height: 1.9;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    #community-forum .forum-detail-meta {
      display: grid;
      gap: 10px;
      font-size: 14px;
    }

    #community-forum .forum-detail-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 22px;
    }

    #community-forum .forum-loading {
      text-align: center;
      padding: 36px 16px;
      opacity: .7;
    }

    #community-forum .forum-error {
      color: #b42318;
    }

    @media (max-width: 600px) {
      #community-forum .forum-card {
        padding: 16px;
      }

      #community-forum .forum-detail {
        padding: 18px;
      }

      #community-forum .forum-detail h3 {
        font-size: 19px;
      }
    }
  `;

  function addStyles() {
    if (document.getElementById("community-forum-styles")) return;

    const style = document.createElement("style");
    style.id = "community-forum-styles";
    style.textContent = styles;
    document.head.appendChild(style);
  }

  function renderEventCard(event) {
    const category = event.category_name || "その他";
    const location = event.venue || event.region || "場所未設定";
    const capacity = event.capacity
      ? `定員 ${event.capacity}人`
      : "人数制限なし";

    const description = String(event.description || "");
    const shortDescription = description.length > 120
      ? description.slice(0, 120) + "…"
      : description;

    return `
      <article class="forum-card">
        <div class="forum-card-category">${escapeHTML(category)}</div>

        <div class="forum-card-title">
          ${escapeHTML(event.title)}
        </div>

        <div class="forum-card-description">
          ${escapeHTML(shortDescription)}
        </div>

        <div class="forum-meta">
          <div>開催日時：${escapeHTML(formatDate(event.starts_at))}</div>
          <div>開催場所：${escapeHTML(location)}</div>
          <div>主催者：${escapeHTML(event.publisher_name)}</div>
          <div>${escapeHTML(capacity)}</div>
        </div>

        <span class="forum-status">
          ${isFuture(event.starts_at) ? "開催予定" : "開催済み"}
        </span>

        <button
          type="button"
          class="forum-button"
          data-forum-detail="${Number(event.event_id)}"
        >
          イベント詳細を見る
        </button>
      </article>
    `;
  }

  async function initializeForum() {
    const root = document.getElementById("community-forum");
    if (!root) return;

    addStyles();

    root.innerHTML = `
      <div class="forum-loading">イベント情報を読み込んでいます...</div>
    `;

    try {
      if (window.communityReady) {
        await window.communityReady;
      }

      const db = window.communityDB;

      if (!db) {
        throw new Error("COMMUNITYのデータベース接続を確認できません。");
      }

      await loadEvents(root, db);

    } catch (error) {
      console.error("[COMMUNITY FORUM]", error);

      root.innerHTML = `
        <div class="forum-message forum-error">
          イベント情報を読み込めませんでした。<br>
          時間をおいて再度お試しください。
        </div>
      `;
    }
  }

  async function loadEvents(root, db) {
    const { data, error } = await db.rpc("get_forum_events", {
      p_category_id: null,
      p_region: null,
      p_starts_from: null,
      p_starts_before: null,
      p_limit: 50,
      p_offset: 0
    });

    if (error) throw error;

    const events = Array.isArray(data) ? data : [];

    root.innerHTML = `
      <div class="forum-toolbar">
        <div class="forum-count">
          ${events.length}件のイベントを表示
        </div>
      </div>

      <div id="forum-event-list"></div>
      <div id="forum-event-detail"></div>
    `;

    const list = root.querySelector("#forum-event-list");

    if (events.length === 0) {
      list.innerHTML = `
        <div class="forum-message">
          <strong>現在、登録されているイベントはありません。</strong><br>
          新しいイベントが登録されると、ここに表示されます。
        </div>
      `;
      return;
    }

    list.innerHTML = `
      <div class="forum-grid">
        ${events.map(renderEventCard).join("")}
      </div>
    `;

    list.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-forum-detail]");
      if (!button) return;

      const eventId = Number(button.dataset.forumDetail);
      if (!Number.isSafeInteger(eventId) || eventId <= 0) return;

      await showEventDetail(root, db, eventId);
    });
  }

  async function showEventDetail(root, db, eventId) {
    const detailRoot = root.querySelector("#forum-event-detail");
    if (!detailRoot) return;

    detailRoot.innerHTML = `
      <div class="forum-loading">詳細情報を読み込んでいます...</div>
    `;

    try {
      const { data, error } = await db.rpc("get_forum_event", {
        p_event_id: eventId
      });

      if (error) throw error;

      const event = Array.isArray(data) ? data[0] : data;

      if (!event) {
        detailRoot.innerHTML = `
          <div class="forum-message">
            このイベントは現在表示できません。
          </div>
        `;
        return;
      }

      const location = event.venue || event.region || "場所未設定";
      const endDate = formatEndDate(event.ends_at);

      const capacity = event.capacity
        ? `定員：${event.capacity}人`
        : "人数制限：なし";

      const deadline = event.booking_deadline
        ? formatDate(event.booking_deadline)
        : "設定なし";

      const onlineLink = event.online_url
        ? `
          <div>
            オンライン会場：
            <a href="${escapeHTML(event.online_url)}"
               target="_blank"
               rel="noopener noreferrer">
              参加URLを開く
            </a>
          </div>
        `
        : "";

      detailRoot.innerHTML = `
        <section class="forum-detail">
          <div class="forum-card-category">
            ${escapeHTML(event.category_name || "その他")}
          </div>

          <h3>${escapeHTML(event.title)}</h3>

          <div class="forum-detail-meta">
            <div>主催者：${escapeHTML(event.publisher_name)}</div>
            <div>開催日時：${escapeHTML(formatDate(event.starts_at))}</div>
            ${endDate ? `<div>終了日時：${escapeHTML(endDate)}</div>` : ""}
            <div>開催場所：${escapeHTML(location)}</div>
            ${onlineLink}
            <div>${escapeHTML(capacity)}</div>
            <div>予約締切：${escapeHTML(deadline)}</div>
          </div>

          <div class="forum-detail-content">
            ${escapeHTML(event.description)}
          </div>

          <div class="forum-detail-actions">
            <button
              type="button"
              class="forum-button"
              id="forum-detail-close"
            >
              詳細を閉じる
            </button>
          </div>
        </section>
      `;

      detailRoot.querySelector("#forum-detail-close")
        ?.addEventListener("click", () => {
          detailRoot.innerHTML = "";
        });

      detailRoot.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

    } catch (error) {
      console.error("[COMMUNITY FORUM DETAIL]", error);

      detailRoot.innerHTML = `
        <div class="forum-message forum-error">
          詳細情報を取得できませんでした。
        </div>
      `;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeForum);
  } else {
    initializeForum();
  }
})();
