
/* =========================================
   COMMUNITY MEMBERS
   MEMBER MANAGEMENT v1
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  initializeCommunityMembers();
});

const MEMBER_TYPES = {
  individual: "個人",
  company: "企業",
  organization: "団体",
  sole_proprietor: "個人事業主"
};

const VERIFICATION_LABELS = {
  unverified: "未確認",
  pending: "確認申請中",
  verified: "確認済み"
};

async function initializeCommunityMembers() {
  const section = document.getElementById(
    "community-members"
  );

  if (!section) return;

  try {
    if (window.communityReady) {
      await window.communityReady;
    }

    if (!window.communityDB ||
        !window.communityCurrentUser) {
      throw new Error("COMMUNITY認証が完了していません。");
    }

    buildCommunityMembersInterface(section);
    await loadCommunityMembers();

  } catch (error) {
    console.error("MEMBERS初期化エラー:", error);

    section.textContent =
      "メンバー管理を読み込めませんでした。";
  }
}

function buildCommunityMembersInterface(section) {
  section.replaceChildren();

  const title = document.createElement("h2");
  title.textContent = "COMMUNITY MEMBERS";

  const description = document.createElement("p");
  description.textContent =
    "あなたの参加する立場を登録・管理できます。";

  const status = document.createElement("p");
  status.id = "community-members-status";
  status.setAttribute("role", "status");

  const listTitle = document.createElement("h3");
  listTitle.textContent = "登録済みメンバー";

  const list = document.createElement("div");
  list.id = "community-members-list";

  const formTitle = document.createElement("h3");
  formTitle.textContent = "新しいメンバーを登録";

  const form = document.createElement("form");
  form.id = "community-member-form";

  const typeLabel = document.createElement("label");
  typeLabel.textContent = "参加する立場";

  const typeSelect = document.createElement("select");
  typeSelect.id = "member-type";
  typeSelect.required = true;

  Object.entries(MEMBER_TYPES).forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    typeSelect.appendChild(option);
  });

  typeLabel.appendChild(typeSelect);

  const nameLabel = document.createElement("label");
  nameLabel.textContent = "表示名";

  const nameInput = document.createElement("input");
  nameInput.id = "member-display-name";
  nameInput.type = "text";
  nameInput.maxLength = 40;
  nameInput.required = true;
  nameInput.placeholder = "例：株式会社〇〇";

  nameLabel.appendChild(nameInput);

  const descriptionLabel = document.createElement("label");
  descriptionLabel.textContent = "活動内容・説明（任意）";

  const descriptionInput = document.createElement("textarea");
  descriptionInput.id = "member-description";
  descriptionInput.maxLength = 200;
  descriptionInput.rows = 3;
  descriptionInput.placeholder = "活動内容などを入力";

  descriptionLabel.appendChild(descriptionInput);

  const submitButton = document.createElement("button");
  submitButton.type = "submit";
  submitButton.className = "button button-primary";
  submitButton.textContent = "メンバーを登録";

  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "button button-secondary";
  cancelButton.textContent = "編集をキャンセル";
  cancelButton.hidden = true;

  form.append(
    typeLabel,
    nameLabel,
    descriptionLabel,
    submitButton,
    cancelButton
  );

  section.append(
    title,
    description,
    status,
    listTitle,
    list,
    formTitle,
    form
  );

  form.addEventListener("submit", handleMemberSubmit);

  cancelButton.addEventListener("click", () => {
    resetMemberForm();
  });
}

async function loadCommunityMembers() {
  const list = document.getElementById(
    "community-members-list"
  );

  if (!list) return;

  list.textContent = "読み込み中...";

  try {
    const { data, error } =
      await window.communityDB.rpc(
        "get_my_community_members"
      );

    if (error) throw error;

    list.replaceChildren();

    if (!data || data.length === 0) {
      list.textContent =
        "まだメンバーが登録されていません。";
      return;
    }

    data.forEach(member => {
      list.appendChild(createMemberCard(member));
    });

  } catch (error) {
    console.error("メンバー取得エラー:", error);
    list.textContent =
      "メンバー情報を取得できませんでした。";
  }
}

function createMemberCard(member) {
  const card = document.createElement("article");
  card.className = "community-member-card";

  const name = document.createElement("h4");
  name.textContent = member.display_name;

  const type = document.createElement("p");
  type.textContent =
    MEMBER_TYPES[member.member_type] || "その他";

  const status = document.createElement("p");
  status.textContent =
    VERIFICATION_LABELS[member.verification_status] ||
    "状態不明";

  const description = document.createElement("p");
  description.textContent =
    member.description || "説明は登録されていません。";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "button button-secondary";
  editButton.textContent = "編集";

  editButton.addEventListener("click", () => {
    startMemberEdit(member);
  });

  card.append(
    name,
    type,
    status,
    description,
    editButton
  );

  if (member.verification_status === "unverified") {
    const requestButton = document.createElement("button");

    requestButton.type = "button";
    requestButton.className = "button button-primary";
    requestButton.textContent = "確認申請";

    requestButton.addEventListener("click", () => {
      requestMemberVerification(member.id, requestButton);
    });

    card.appendChild(requestButton);
  }

  return card;
}

async function handleMemberSubmit(event) {
  event.preventDefault();

  const status = document.getElementById(
    "community-members-status"
  );

  const memberId = document.getElementById(
    "community-member-form"
  ).dataset.editId;

  const memberType = document.getElementById(
    "member-type"
  ).value;

  const displayName = document.getElementById(
    "member-display-name"
  ).value.trim();

  const description = document.getElementById(
    "member-description"
  ).value.trim();

  const button = event.currentTarget.querySelector(
    'button[type="submit"]'
  );

  button.disabled = true;

  try {
    const rpcName = memberId
      ? "update_community_member"
      : "create_community_member";

    const args = memberId
      ? {
          p_member_id: Number(memberId),
          p_member_type: memberType,
          p_display_name: displayName,
          p_description: description || null
        }
      : {
          p_member_type: memberType,
          p_display_name: displayName,
          p_description: description || null
        };

    const { error } = await window.communityDB.rpc(
      rpcName,
      args
    );

    if (error) throw error;

    status.textContent = memberId
      ? "メンバー情報を更新しました。"
      : "メンバーを登録しました。";

    resetMemberForm();
    await loadCommunityMembers();

  } catch (error) {
    console.error("メンバー保存エラー:", error);
    status.textContent =
      error.message || "保存に失敗しました。";

  } finally {
    button.disabled = false;
  }
}

function startMemberEdit(member) {
  const form = document.getElementById(
    "community-member-form"
  );

  form.dataset.editId = member.id;

  document.getElementById("member-type").value =
    member.member_type;

  document.getElementById("member-display-name").value =
    member.display_name;

  document.getElementById("member-description").value =
    member.description || "";

  form.querySelector('button[type="submit"]').textContent =
    "変更を保存";

  form.querySelector('button[type="button"]').hidden = false;

  document.getElementById(
    "community-members-status"
  ).textContent = "編集中です。";
}

function resetMemberForm() {
  const form = document.getElementById(
    "community-member-form"
  );

  form.reset();
  delete form.dataset.editId;

  form.querySelector('button[type="submit"]').textContent =
    "メンバーを登録";

  form.querySelector('button[type="button"]').hidden = true;
}

async function requestMemberVerification(memberId, button) {
  const status = document.getElementById(
    "community-members-status"
  );

  if (!window.confirm(
    "このメンバーの確認申請を行いますか？"
  )) return;

  button.disabled = true;

  try {
    const { error } = await window.communityDB.rpc(
      "request_community_member_verification",
      {
        p_member_id: memberId
      }
    );

    if (error) throw error;

    status.textContent =
      "確認申請を受け付けました。";

    await loadCommunityMembers();

  } catch (error) {
    console.error("確認申請エラー:", error);
    status.textContent =
      error.message || "確認申請に失敗しました。";

    button.disabled = false;
  }
}
