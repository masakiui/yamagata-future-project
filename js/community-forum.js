
(() => {
  "use strict";

  const escapeHTML = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);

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

  const memberTypeNames = {
    individual: "個人",
    company: "企業",
    organization: "団体",
    sole_proprietor: "個人事業主"
  };

  const verificationNames = {
    unverified: "未確認",
    pending: "確認申請中",
    verified: "確認済み"
  };

  const styles = `
    #community-forum {
      width: 100%;
      color: inherit;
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

    #community-forum .forum-card,
    #community-forum .forum-detail,
    #community-forum .forum-form-panel {
      border: 1px solid rgba(128,128,128,.25);
      border-radius: 14px;
      padding: 20px;
      background: var(--card-bg, rgba(128,128,128,.04));
    }

    #community-forum .forum-card {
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

    #community-forum .forum-meta,
    #community-forum .forum-detail-meta {
      display: grid;
      gap: 8px;
      font-size: 13px;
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

    #community-forum .forum-button:disabled {
      opacity: .45;
      cursor: not-allowed;
    }

    #community-forum .forum-primary {
      background: #183c32;
      border-color: #183c32;
      color: #fff;
    }

    #community-forum .forum-card .forum-button {
      margin-top: auto;
    }

    #community-forum .forum-message,
    #community-forum .forum-loading {
      padding: 30px 20px;
      text-align: center;
      border: 1px dashed rgba(128,128,128,.4);
      border-radius: 14px;
      line-height: 1.8;
    }

    #community-forum .forum-detail {
      margin-top: 24px;
    }

    #community-forum .forum-detail h3 {
      font-size: 22px;
      line-height: 1.5;
      overflow-wrap: anywhere;
      margin: 8px 0 18px;
    }

    #community-forum .forum-detail-content {
      margin: 20px 0;
      line-height: 1.9;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    #community-forum .forum-detail-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 22px;
    }

    #community-forum .forum-form-panel {
      margin-bottom: 28px;
    }

    #community-forum .forum-form-panel h3 {
      margin: 0 0 8px;
      font-size: 21px;
    }

    #community-forum .forum-form-note {
      font-size: 13px;
      opacity: .7;
      line-height: 1.7;
    }

    #community-forum .forum-form {
      display: grid;
      gap: 17px;
      margin-top: 20px;
    }

    #community-forum .forum-field {
      display: grid;
      gap: 7px;
    }

    #community-forum .forum-field label {
      font-size: 14px;
      font-weight: 700;
    }

    #community-forum .forum-field input,
    #community-forum .forum-field textarea,
    #community-forum .forum-field select {
      width: 100%;
      box-sizing: border-box;
      border: 1px solid rgba(128,128,128,.4);
      border-radius: 8px;
      padding: 12px;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 15px;
    }

    #community-forum .forum-field textarea {
      min-height: 140px;
      resize: vertical;
    }

    #community-forum .forum-field select option {
      color: #222;
      background: #fff;
    }

    #community-forum .forum-inline-fields {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }

    #community-forum .forum-checkbox {
      display: flex;
      align-items: center;
      gap: 9px;
      font-size: 14px;
    }

    #community-forum .forum-checkbox input {
      width: auto;
    }

    #community-forum .forum-form-status {
      min-height: 24px;
      font-size: 14px;
      line-height: 1.6;
    }

    #community-forum .forum-error {
      color: #b42318;
    }

    #community-forum .forum-success {
      color: #16804a;
    }

    #community-forum .forum-form-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }

    @media (max-width: 600px) {
      #community-forum .forum-card,
      #community-forum .forum-detail,
      #community-forum .forum-form-panel {
        padding: 16px;
      }

      #community-forum .forum-inline-fields {
        grid-template-columns: 1fr;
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
        <div class="forum-card-category">
          ${escapeHTML(event.category_name || "その他")}
        </div>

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

        <button type="button"
          class="forum-button"
          data-forum-detail="${Number(event.event_id)}">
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
          FORUMを読み込めませんでした。時間をおいて再度お試しください。
        </div>
      `;
    }
  }

  async function loadCategories(db) {
    const { data, error } = await db.rpc("get_forum_categories");

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  }

  async function loadMyMembers(db) {
    const { data, error } = await db.rpc("get_my_community_members");

    if (error) {
      console.warn("[FORUM MEMBERS]", error);
      return [];
    }

    return Array.isArray(data) ? data : [];
  }

  async function loadEvents(root, db) {
    const [categories, members, result] = await Promise.all([
      loadCategories(db),
      loadMyMembers(db),
      db.rpc("get_forum_events", {
        p_category_id: null,
        p_region: null,
        p_starts_from: null,
        p_starts_before: null,
        p_limit: 50,
        p_offset: 0
      })
    ]);

    if (result.error) throw result.error;

    const events = Array.isArray(result.data) ? result.data : [];

    root.innerHTML = `
      <div class="forum-toolbar">
        <div class="forum-count">
          ${events.length}件のイベントを表示
        </div>

        <button type="button"
          class="forum-button forum-primary"
          id="forum-open-form">
          ＋ イベントを登録する
        </button>
      </div>

      <div id="forum-registration-area"></div>
      <div id="forum-event-list"></div>
      <div id="forum-event-detail"></div>
    `;

    const list = root.querySelector("#forum-event-list");

    if (events.length === 0) {
      list.innerHTML = `
        <div class="forum-message">
          <strong>現在、登録されているイベントはありません。</strong><br>
          新しいイベントを登録してみましょう。
        </div>
      `;
    } else {
      list.innerHTML = `
        <div class="forum-grid">
          ${events.map(renderEventCard).join("")}
        </div>
      `;
    }

    root.querySelector("#forum-open-form")
      .addEventListener("click", () => {
        showRegistrationForm(root, db, categories, members);
      });

    list.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-forum-detail]");
      if (!button) return;

      const eventId = Number(button.dataset.forumDetail);
      if (!Number.isSafeInteger(eventId) || eventId <= 0) return;

      await showEventDetail(root, db, eventId);
    });
  }

  function showRegistrationForm(root, db, categories, members) {
    const area = root.querySelector("#forum-registration-area");
    if (!area) return;

    if (!categories.length) {
      area.innerHTML = `
        <div class="forum-message forum-error">
          カテゴリーを取得できませんでした。時間をおいて再度お試しください。
        </div>
      `;
      return;
    }

    const categoryOptions = categories.map(category => `
      <option value="${Number(category.id)}">
        ${escapeHTML(category.name)}
      </option>
    `).join("");

    const memberOptions = members.map(member => `
      <option value="${Number(member.id)}">
        ${escapeHTML(member.display_name)}
        （${escapeHTML(memberTypeNames[member.member_type] || "メンバー")}
        ・${escapeHTML(verificationNames[member.verification_status] || "未確認")}）
      </option>
    `).join("");

    area.innerHTML = `
      <section class="forum-form-panel">
        <h3>イベントを登録する</h3>
        <p class="forum-form-note">
          必要な情報を入力してください。登録したイベントは即時公開されます。
        </p>

        <form id="forum-registration-form" class="forum-form">

          <div class="forum-field">
            <label for="forum-category">カテゴリー *</label>
            <select id="forum-category" required>
              <option value="">カテゴリーを選択してください</option>
              ${categoryOptions}
            </select>
          </div>

          <div class="forum-field">
            <label for="forum-title">イベント名 *</label>
            <input id="forum-title" type="text"
              maxlength="100" required
              placeholder="例：山形交流フェス">
            <span class="forum-form-note">100文字以内</span>
          </div>

          <div class="forum-field">
            <label for="forum-description">イベント内容 *</label>
            <textarea id="forum-description"
              maxlength="5000" required
              placeholder="イベントの内容、目的、参加方法などを入力してください。"></textarea>
            <span class="forum-form-note">5,000文字以内</span>
          </div>

          <div class="forum-field">
            <label for="forum-region">開催地域</label>
            <input id="forum-region" type="text"
              maxlength="100" placeholder="例：山形市">
          </div>

          <div class="forum-field">
            <label for="forum-venue">開催場所</label>
            <input id="forum-venue" type="text"
              maxlength="200" placeholder="例：山形市民会館">
          </div>

          <div class="forum-field">
            <label for="forum-online-url">オンライン参加URL</label>
            <input id="forum-online-url" type="url"
              maxlength="500" placeholder="https://...">
            <span class="forum-form-note">
              オンライン開催の場合はHTTPSのURLを入力してください。
            </span>
          </div>

          <div class="forum-inline-fields">
            <div class="forum-field">
              <label for="forum-starts-at">開催日時 *</label>
              <input id="forum-starts-at" type="datetime-local" required>
            </div>

            <div class="forum-field">
              <label for="forum-ends-at">終了日時</label>
              <input id="forum-ends-at" type="datetime-local">
            </div>
          </div>

          <div class="forum-field">
            <label for="forum-capacity">定員</label>
            <input id="forum-capacity" type="number"
              min="1" step="1" placeholder="例：30">
            <label class="forum-checkbox">
              <input id="forum-unlimited" type="checkbox">
              人数制限なし
            </label>
          </div>

          <div class="forum-field">
            <label for="forum-deadline">予約締切日時</label>
            <input id="forum-deadline" type="datetime-local">
          </div>

          <div class="forum-field">
            <label for="forum-member">主催者名</label>
            <select id="forum-member">
              <option value="">匿名ユーザーとして登録</option>
              ${memberOptions}
            </select>
            <span class="forum-form-note">
              MEMBERSに登録した個人・企業・団体などを選択できます。
              選択しなくても登録できます。
            </span>
          </div>

          <div id="forum-form-status"
            class="forum-form-status" role="status"></div>

          <div class="forum-form-actions">
            <button type="submit"
              class="forum-button forum-primary"
              id="forum-submit-button">
              イベントを公開する
            </button>

            <button type="button"
              class="forum-button"
              id="forum-cancel-form">
              キャンセル
            </button>
          </div>
        </form>
      </section>
    `;

    const form = area.querySelector("#forum-registration-form");
    const status = area.querySelector("#forum-form-status");
    const submitButton = area.querySelector("#forum-submit-button");
    const capacityInput = area.querySelector("#forum-capacity");
    const unlimitedCheckbox = area.querySelector("#forum-unlimited");

    unlimitedCheckbox.addEventListener("change", () => {
      capacityInput.disabled = unlimitedCheckbox.checked;
      if (unlimitedCheckbox.checked) capacityInput.value = "";
    });

    area.querySelector("#forum-cancel-form")
      .addEventListener("click", () => {
        area.innerHTML = "";
      });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (submitButton.disabled) return;

      status.textContent = "";
      status.className = "forum-form-status";

      const categoryId = Number(area.querySelector("#forum-category").value);
      const title = area.querySelector("#forum-title").value.trim();
      const description = area.querySelector("#forum-description").value.trim();
      const region = area.querySelector("#forum-region").value.trim();
      const venue = area.querySelector("#forum-venue").value.trim();
      const onlineUrl = area.querySelector("#forum-online-url").value.trim();
      const startsValue = area.querySelector("#forum-starts-at").value;
      const endsValue = area.querySelector("#forum-ends-at").value;
      const deadlineValue = area.querySelector("#forum-deadline").value;
      const memberValue = area.querySelector("#forum-member").value;

      const capacityValue = unlimitedCheckbox.checked
        ? null
        : capacityInput.value.trim() === ""
          ? null
          : Number(capacityInput.value);

      if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
        status.textContent = "カテゴリーを選択してください。";
        status.classList.add("forum-error");
        return;
      }

      if (!title || title.length > 100) {
        status.textContent = "イベント名は1〜100文字で入力してください。";
        status.classList.add("forum-error");
        return;
      }

      if (!description || description.length > 5000) {
        status.textContent = "イベント内容は1〜5,000文字で入力してください。";
        status.classList.add("forum-error");
        return;
      }

      if (!startsValue) {
        status.textContent = "開催日時を入力してください。";
        status.classList.add("forum-error");
        return;
      }

      const startsAt = new Date(startsValue);
      const endsAt = endsValue ? new Date(endsValue) : null;
      const deadline = deadlineValue ? new Date(deadlineValue) : null;

      if (Number.isNaN(startsAt.getTime())) {
        status.textContent = "開催日時が正しくありません。";
        status.classList.add("forum-error");
        return;
      }

      if (endsAt && (
        Number.isNaN(endsAt.getTime()) ||
        endsAt.getTime() <= startsAt.getTime()
      )) {
        status.textContent = "終了日時は開催日時より後にしてください。";
        status.classList.add("forum-error");
        return;
      }

      if (deadline && (
        Number.isNaN(deadline.getTime()) ||
        deadline.getTime() > startsAt.getTime()
      )) {
        status.textContent = "予約締切は開催日時以前にしてください。";
        status.classList.add("forum-error");
        return;
      }

      if (
        capacityValue !== null &&
        (!Number.isSafeInteger(capacityValue) || capacityValue < 1)
      ) {
        status.textContent = "定員は1人以上の整数で入力してください。";
        status.classList.add("forum-error");
        return;
      }

      let normalizedUrl = null;

      if (onlineUrl) {
        try {
          const parsedUrl = new URL(onlineUrl);
          if (parsedUrl.protocol !== "https:") {
            throw new Error("HTTPS only");
          }
          normalizedUrl = parsedUrl.href;
        } catch {
          status.textContent = "オンラインURLは正しいHTTPS形式で入力してください。";
          status.classList.add("forum-error");
          return;
        }
      }

      const memberId = memberValue ? Number(memberValue) : null;

      submitButton.disabled = true;
      submitButton.textContent = "登録しています...";
      status.textContent = "イベントを登録しています。";

      try {
        const { data, error } = await db.rpc("create_forum_event", {
          p_category_id: categoryId,
          p_member_id: memberId,
          p_title: title,
          p_description: description,
          p_region: region || null,
          p_venue: venue || null,
          p_online_url: normalizedUrl,
          p_starts_at: startsAt.toISOString(),
          p_ends_at: endsAt ? endsAt.toISOString() : null,
          p_capacity: capacityValue,
          p_booking_deadline: deadline ? deadline.toISOString() : null
        });

        if (error) throw error;

        if (!data) {
          throw new Error("登録結果を確認できませんでした。");
        }

        status.textContent = "イベントを公開しました！";
        status.classList.add("forum-success");

        await loadEvents(root, db);

      } catch (error) {
        console.error("[FORUM EVENT CREATE]", error);

        status.textContent =
          "登録できませんでした。入力内容を確認して、もう一度お試しください。";
        status.classList.add("forum-error");

        submitButton.disabled = false;
        submitButton.textContent = "イベントを公開する";
      }
    });

    area.scrollIntoView({
      behavior: "smooth",
      block: "start"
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

      let onlineLink = "";

      if (event.online_url) {
        try {
          const url = new URL(event.online_url);
          if (url.protocol === "https:") {
            onlineLink = `
              <div>
                オンライン会場：
                <a href="${escapeHTML(url.href)}"
                  target="_blank"
                  rel="noopener noreferrer">
                  参加URLを開く
                </a>
              </div>
            `;
          }
        } catch {
          onlineLink = "";
        }
      }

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
            <button type="button"
              class="forum-button"
              id="forum-detail-close">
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
