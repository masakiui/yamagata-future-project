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

// =========================================
// REPLIES
// =========================================

// 返信一覧の取得
async function loadReplies(postId, listElement) {
  listElement.replaceChildren();

  const loading = document.createElement("p");
  loading.textContent = "返信を読み込んでいます...";
  listElement.appendChild(loading);

  try {
    const { data, error } = await communityDB.rpc(
      "get_post_replies",
      { p_post_id: postId }
    );

    if (error) throw error;

    listElement.replaceChildren();

    if (!data || data.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "まだ返信はありません。";
      listElement.appendChild(empty);
      return;
    }

    data.forEach((reply) => {
      const item = document.createElement("article");
      item.className = "community-reply";

      const name = document.createElement("strong");
      name.textContent =
        reply.display_name || "匿名ユーザー";

      const date = document.createElement("small");
      date.textContent = new Date(
        reply.created_at
      ).toLocaleString("ja-JP");

      const body = document.createElement("p");
      body.textContent = reply.body;

      item.append(name, date, body);

      if (reply.is_mine === true) {
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "button button-secondary";
        deleteButton.textContent = "返信を削除";

        deleteButton.addEventListener("click", async () => {
          const confirmed = window.confirm(
            "この返信を削除しますか？"
          );

          if (!confirmed) return;

          deleteButton.disabled = true;

          try {
            const { data: deleted, error } =
              await communityDB.rpc(
                "delete_my_reply",
                { p_reply_id: reply.id }
              );

            if (error) throw error;

            if (deleted !== true) {
              throw new Error("返信を削除できませんでした。");
            }

            setStatus("返信を削除しました。");
            await loadReplies(postId, listElement);

          } catch (error) {
            console.error(error);
            setStatus("返信の削除に失敗しました。");
            deleteButton.disabled = false;
          }
        });

        item.appendChild(deleteButton);
      }

      listElement.appendChild(item);
    });

  } catch (error) {
    console.error(error);

    listElement.replaceChildren();

    const message = document.createElement("p");
    message.textContent = "返信を取得できませんでした。";
    listElement.appendChild(message);
  }
}

// 返信フォームの作成
function createReplyForm(postId, listElement) {
  const form = document.createElement("form");
  form.className = "community-reply-form";

  const textarea = document.createElement("textarea");
  textarea.maxLength = 500;
  textarea.rows = 2;
  textarea.placeholder = "返信を書いてみよう...";
  textarea.required = true;

  const button = document.createElement("button");
  button.type = "submit";
  button.className = "button button-primary";
  button.textContent = "返信する";

  form.append(textarea, button);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!currentUser) {
      setStatus("接続が完了していません。");
      return;
    }

    const body = textarea.value.trim();

    if (!body || body.length > 500) {
      setStatus("返信は1〜500文字で入力してください。");
      return;
    }

    button.disabled = true;

    try {
      const { error } = await communityDB.rpc(
        "create_post_reply",
        {
          p_post_id: postId,
          p_body: body
        }
      );

      if (error) throw error;

      textarea.value = "";
      setStatus("返信しました。");

      await loadReplies(postId, listElement);

    } catch (error) {
      console.error(error);
      setStatus("返信に失敗しました。");

    } finally {
      button.disabled = false;
    }
  });

  return form;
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

  const actions = document.createElement("div");
  actions.className = "community-post-actions";

  // 自分の投稿だけ削除可能
  if (post.is_mine === true) {
    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "button button-secondary";
    deleteButton.textContent = "投稿を削除";

    deleteButton.addEventListener("click", () => {
      deletePost(post.id, deleteButton);
    });

    actions.appendChild(deleteButton);
  }

  // 返信表示ボタン
  const replyButton = document.createElement("button");

  replyButton.type = "button";
  replyButton.className = "button button-secondary";
  replyButton.textContent = "返信を見る・返信する";

  actions.appendChild(replyButton);
  article.appendChild(actions);

  // 返信エリア
  const replyPanel = document.createElement("div");
  replyPanel.className = "community-reply-panel";
  replyPanel.hidden = true;

  const replyList = document.createElement("div");
  replyList.className = "community-reply-list";

  const replyForm = createReplyForm(
    post.id,
    replyList
  );

  replyPanel.append(replyForm, replyList);
  article.appendChild(replyPanel);

  // 返信エリアの開閉
  replyButton.addEventListener("click", async () => {
    replyPanel.hidden = !replyPanel.hidden;

    if (!replyPanel.hidden) {
      replyButton.textContent = "返信を閉じる";
      await loadReplies(post.id, replyList);
    } else {
      replyButton.textContent = "返信を見る・返信する";
    }
  });

  return article;
}

// START
initializeCommunity();
