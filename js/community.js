/* =========================================
   YAMAGATA FUTURE PROJECT
   COMMUNITY SYSTEM v3
========================================= */

// SUPABASE SETTINGS
const SUPABASE_URL =
  "https://crktpinmcizkgnitapxm.supabase.co";

// 現在のPublishable keyをそのまま設定
const SUPABASE_KEY =
  "sb_publishable_CMnhdVLulSGBbLVyqfsV5Q_-urygkBw";

const { createClient } = window.supabase;

const communityDB = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// ELEMENTS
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

// STATUS
function setStatus(message) {
  if (statusElement) {
    statusElement.textContent = message;
  }
}

// ANONYMOUS AUTHENTICATION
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

    if (!currentUser) {
      throw new Error("ユーザー情報を取得できませんでした。");
    }

    await loadProfile();
    await loadPosts();

    setStatus("匿名で参加しています。投稿できます。");

  } catch (error) {
    console.error(error);
    setStatus("接続できませんでした。設定や通信状態を確認してください。");
  }
}

// PROFILE
async function loadProfile() {
  const { data, error } = await communityDB.rpc(
    "get_my_display_name"
  );

  if (error) throw error;

  if (nameInput) {
    nameInput.value = data || "";
  }
}

// UPDATE PROFILE
if (profileForm) {
  profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!currentUser) {
      profileStatus.textContent = "接続が完了していません。";
      return;
    }

    const displayName = nameInput.value.trim();

    if (displayName.length > 20) {
      profileStatus.textContent =
        "公開名は20文字以内にしてください。";
      return;
    }

    const button =
      profileForm.querySelector("button[type='submit']");

    if (button) button.disabled = true;

    try {
      const { error } = await communityDB.rpc(
        "set_my_display_name",
        {
          p_display_name: displayName || null
        }
      );

      if (error) throw error;

      profileStatus.textContent = displayName
        ? "公開名を保存しました。"
        : "匿名ユーザーに戻しました。";

      await loadPosts();

    } catch (error) {
      console.error(error);
      profileStatus.textContent =
        "公開名を変更できませんでした。";

    } finally {
      if (button) button.disabled = false;
    }
  });
}

// CREATE POST
if (postForm) {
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

    const button =
      postForm.querySelector("button[type='submit']");

    if (button) button.disabled = true;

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
      if (button) button.disabled = false;
    }
  });
}

// LOAD POSTS
async function loadPosts() {
  if (!postList) return;

  postList.replaceChildren();

  const loading = document.createElement("p");
  loading.textContent = "投稿を読み込んでいます...";
  postList.appendChild(loading);

  const { data, error } = await communityDB.rpc(
    "get_community_posts"
  );

  postList.replaceChildren();

  if (error) {
    console.error(error);

    const errorMessage = document.createElement("p");
    errorMessage.textContent =
      "投稿を取得できませんでした。";

    postList.appendChild(errorMessage);
    return;
  }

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

// DELETE POST
async function deletePost(postId, button) {
  if (!currentUser) {
    setStatus("接続が完了していません。");
    return;
  }

  const confirmed = window.confirm(
    "この投稿を削除しますか？\n削除した投稿は元に戻せません。"
  );

  if (!confirmed) return;

  button.disabled = true;
  setStatus("投稿を削除しています...");

  try {
    const { data, error } = await communityDB.rpc(
      "delete_my_post",
      {
        p_post_id: postId
      }
    );

    if (error) throw error;

    if (!data) {
      setStatus("投稿を削除できませんでした。");
      button.disabled = false;
      return;
    }

    setStatus("投稿を削除しました。");

    await loadPosts();

  } catch (error) {
    console.error(error);
    setStatus("投稿の削除に失敗しました。");
    button.disabled = false;
  }
}

// CREATE POST ELEMENT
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
  name.textContent =
    post.display_name || "匿名ユーザー";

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

  // 本人の投稿だけ削除ボタンを表示
  if (post.is_mine === true) {
    const actions = document.createElement("div");
    actions.className = "community-post-actions";

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "community-delete-button";
    deleteButton.textContent = "投稿を削除";

    deleteButton.addEventListener("click", () => {
      deletePost(post.id, deleteButton);
    });

    actions.appendChild(deleteButton);
    article.appendChild(actions);
  }

  return article;
}

// START
initializeCommunity();
