
/* =========================================
   YAMAGATA FUTURE PROJECT
   COMMUNITY SYSTEM v1
========================================= */

// =========================================
// SUPABASE SETTINGS
// =========================================

// Supabaseの Project URL と Publishable key を設定する
const SUPABASE_URL = "ここにProject URL";
const SUPABASE_KEY = "ここにPublishable key";

const { createClient } = window.supabase;

const communityDB = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// =========================================
// ELEMENTS
// =========================================

const statusElement =
  document.getElementById("community-status");

const postForm =
  document.getElementById("community-post-form");

const postInput =
  document.getElementById("community-post-body");

const postList =
  document.getElementById("community-post-list");

const profileForm =
  document.getElementById("community-profile-form");

const nameInput =
  document.getElementById("community-display-name");

const profileStatus =
  document.getElementById("community-profile-status");

let currentUser = null;

// =========================================
// STATUS
// =========================================

function setStatus(message) {
  if (statusElement) {
    statusElement.textContent = message;
  }
}

// =========================================
// ANONYMOUS AUTHENTICATION
// =========================================

async function initializeCommunity() {
  try {
    setStatus("コミュニティに接続しています...");

    const {
      data: { session },
      error: sessionError
    } = await communityDB.auth.getSession();

    if (sessionError) throw sessionError;

    if (session) {
      currentUser = session.user;
    } else {
      const {
        data,
        error
      } = await communityDB.auth.signInAnonymously();

      if (error) throw error;

      currentUser = data.user;
    }

    await loadProfile();
    await loadPosts();

    setStatus("匿名で参加しています。投稿できます。");

  } catch (error) {
    console.error(error);

    setStatus(
      "接続できませんでした。設定や通信状態を確認してください。"
    );
  }
}

// =========================================
// PROFILE
// =========================================

async function loadProfile() {
  const { data, error } = await communityDB
    .from("profiles")
    .select("display_name")
    .eq("id", currentUser.id)
    .single();

  if (error) throw error;

  nameInput.value = data.display_name || "";
}

function getDisplayName(name) {
  return name || "匿名ユーザー";
}

// ニックネーム設定・変更・解除
profileForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const displayName = nameInput.value.trim();

  if (displayName.length > 20) {
    profileStatus.textContent =
      "ニックネームは20文字以内にしてください。";
    return;
  }

  const { error } = await communityDB
    .from("profiles")
    .update({
      display_name: displayName || null,
      updated_at: new Date().toISOString()
    })
    .eq("id", currentUser.id);

  if (error) {
    console.error(error);
    profileStatus.textContent =
      "プロフィールを更新できませんでした。";
    return;
  }

  profileStatus.textContent = displayName
    ? "公開名を変更しました。"
    : "匿名表示に戻しました。";

  await loadPosts();
});

// =========================================
// POST
// =========================================

postForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) {
    setStatus("接続が完了していません。");
    return;
  }

  const body = postInput.value.trim();

  if (!body || body.length > 500) {
    setStatus("投稿は1〜500文字で入力してください。");
    return;
  }

  const submitButton =
    postForm.querySelector("button[type='submit']");

  submitButton.disabled = true;
  setStatus("投稿しています...");

  try {
    const { error } = await communityDB
      .from("posts")
      .insert({
        user_id: currentUser.id,
        body: body
      });

    if (error) throw error;

    postInput.value = "";

    setStatus("投稿しました。");

    await loadPosts();

  } catch (error) {
    console.error(error);
    setStatus("投稿に失敗しました。");
  } finally {
    submitButton.disabled = false;
  }
});

// =========================================
// LOAD POSTS
// =========================================

async function loadPosts() {
  const { data, error } = await communityDB
    .from("posts")
    .select(`
      id,
      user_id,
      body,
      created_at,
      profiles (
        display_name
      )
    `)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;

  postList.replaceChildren();

  if (!data || data.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "community-empty";
    emptyMessage.textContent =
      "まだ投稿はありません。最初の投稿をしてみよう。";

    postList.appendChild(emptyMessage);
    return;
  }

  data.forEach((post) => {
    postList.appendChild(createPostElement(post));
  });
}

// =========================================
// CREATE POST ELEMENT
// =========================================

function createPostElement(post) {
  const article = document.createElement("article");
  article.className = "community-post";

  const header = document.createElement("div");
  header.className = "community-post-user";

  const avatar = document.createElement("div");
  avatar.className = "community-avatar";
  avatar.textContent = "匿";

  const userInfo = document.createElement("div");

  const name = document.createElement("strong");
  name.textContent = getDisplayName(
    post.profiles?.display_name
  );

  const date = document.createElement("span");
  date.textContent = new Date(
    post.created_at
  ).toLocaleString("ja-JP");

  userInfo.append(name, date);
  header.append(avatar, userInfo);

  const body = document.createElement("p");
  body.className = "community-post-text";
  body.textContent = post.body;

  article.append(header, body);

  // 自分の投稿だけ削除できる
  if (currentUser && post.user_id === currentUser.id) {
    const actions = document.createElement("div");
    actions.className = "community-post-actions";

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "自分の投稿を削除";
    deleteButton.addEventListener("click", async () => {
      if (!confirm("この投稿を削除しますか？")) return;

      const { error } = await communityDB
        .from("posts")
        .delete()
        .eq("id", post.id)
        .eq("user_id", currentUser.id);

      if (error) {
        alert("削除できませんでした。");
        return;
      }

      await loadPosts();
    });

    actions.appendChild(deleteButton);
    article.appendChild(actions);
  }

  return article;
}

// =========================================
// START
// =========================================

initializeCommunity();
