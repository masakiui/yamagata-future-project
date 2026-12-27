
/* =========================================
   YAMAGATA FUTURE PROJECT
   COMMUNITY SYSTEM v6
========================================= */

// SUPABASE SETTINGS
const SUPABASE_URL =
  "https://crktpinmcizkgnitapxm.supabase.co";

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
let communityInitializing = false;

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
  if (communityInitializing) return;

  communityInitializing = true;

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
      throw new Error(
        "ユーザー情報を取得できませんでした。"
      );
    }

    await loadProfile();
    await loadPosts();

    setStatus(
      "匿名で参加しています。投稿できます。"
    );

  } catch (error) {
    console.error(
      "COMMUNITY初期化エラー:",
      error
    );

    setStatus(
      "接続できませんでした。設定や通信状態を確認してください。"
    );

  } finally {
    communityInitializing = false;
  }
}

// =========================================
// PROFILE
// =========================================

async function loadProfile() {
  const { data, error } = await communityDB.rpc(
    "get_my_display_name"
  );

  if (error) throw error;

  if (nameInput) {
    nameInput.value = data || "";
  }
}

// =========================================
// UPDATE PROFILE
// =========================================

if (profileForm) {
  profileForm.addEventListener(
    "submit",
    async (event) => {

      event.preventDefault();

      if (!currentUser) {
        if (profileStatus) {
          profileStatus.textContent =
            "接続が完了していません。";
        }

        return;
      }

      const displayName =
        nameInput.value.trim();

      if (displayName.length > 20) {
        profileStatus.textContent =
          "公開名は20文字以内にしてください。";

        return;
      }

      const button =
        profileForm.querySelector(
          "button[type='submit']"
        );

      if (button) {
        button.disabled = true;
      }

      try {
        const { error } = await communityDB.rpc(
          "set_my_display_name",
          {
            p_display_name:
              displayName || null
          }
        );

        if (error) throw error;

        profileStatus.textContent =
          displayName
            ? "公開名を保存しました。"
            : "匿名ユーザーに戻しました。";

        await loadPosts();

      } catch (error) {
        console.error(
          "公開名更新エラー:",
          error
        );

        profileStatus.textContent =
          "公開名を変更できませんでした。";

      } finally {
        if (button) {
          button.disabled = false;
        }
      }
    }
  );
}

// =========================================
// CREATE POST
// =========================================

if (postForm) {
  postForm.addEventListener(
    "submit",
    async (event) => {

      event.preventDefault();

      if (!currentUser) {
        setStatus(
          "接続が完了していません。"
        );

        return;
      }

      const body =
        postInput.value.trim();

      if (!body || body.length > 500) {
        setStatus(
          "投稿は1〜500文字で入力してください。"
        );

        return;
      }

      const button =
        postForm.querySelector(
          "button[type='submit']"
        );

      if (button) {
        button.disabled = true;
      }

      setStatus("投稿しています...");

      try {
        const { error } = await communityDB.rpc(
          "create_community_post",
          {
            p_body: body
          }
        );

        if (error) throw error;

        postInput.value = "";

        setStatus("投稿しました。");

        await loadPosts();

      } catch (error) {
        console.error(
          "投稿エラー詳細:",
          error
        );

        if (
          error.message &&
          error.message.includes("投稿制限中です")
        ) {
          setStatus(
            "投稿制限中です。10分間に投稿できるのは最大5回です。時間をおいて再度お試しください。"
          );

        } else {
          setStatus(
            "投稿に失敗しました。時間をおいて再度お試しください。"
          );
        }

      } finally {
        if (button) {
          button.disabled = false;
        }
      }
    }
  );
}

// =========================================
// LOAD POSTS
// =========================================

async function loadPosts() {
  if (!postList) return false;

  const loading =
    document.createElement("p");

  loading.textContent =
    "投稿を読み込んでいます...";

  // 初回表示時だけ読み込み表示を出す
  if (postList.children.length === 0) {
    postList.replaceChildren(loading);
  }

  try {
    const { data, error } =
      await communityDB.rpc(
        "get_community_posts"
      );

    if (error) throw error;

    const fragment =
      document.createDocumentFragment();

    if (!data || data.length === 0) {
      const emptyMessage =
        document.createElement("p");

      emptyMessage.className =
        "community-empty";

      emptyMessage.textContent =
        "まだ投稿はありません。最初の投稿をしてみよう。";

      fragment.appendChild(emptyMessage);

    } else {
      data.forEach((post) => {
        fragment.appendChild(
          createPostElement(post)
        );
      });
    }

    postList.replaceChildren(fragment);

    return true;

  } catch (error) {
    console.error(
      "投稿読み込みエラー:",
      error
    );

    // 既存の投稿表示は維持する
    if (postList.children.length === 0) {
      const errorMessage =
        document.createElement("p");

      errorMessage.textContent =
        "投稿を取得できませんでした。";

      postList.appendChild(errorMessage);
    }

    return false;
  }
}

// =========================================
// DELETE POST
// =========================================

async function deletePost(postId, button) {
  if (!currentUser) {
    setStatus(
      "接続が完了していません。"
    );

    return;
  }

  const confirmed = window.confirm(
    "この投稿を削除しますか？\n削除した投稿は元に戻せません。"
  );

  if (!confirmed) return;

  button.disabled = true;

  setStatus("投稿を削除しています...");

  try {
    const { data, error } =
      await communityDB.rpc(
        "delete_my_post",
        {
          p_post_id: postId
        }
      );

    if (error) throw error;

    if (!data) {
      setStatus(
        "投稿を削除できませんでした。"
      );

      return;
    }

    setStatus("投稿を削除しました。");

    await loadPosts();

  } catch (error) {
    console.error(
      "投稿削除エラー:",
      error
    );

    setStatus(
      "投稿の削除に失敗しました。"
    );

  } finally {
    button.disabled = false;
  }
}

// =========================================
// EDIT POST
// =========================================

async function savePostEdit(
  postId,
  textarea,
  saveButton,
  cancelButton
) {
  const body =
    textarea.value.trim();

  if (!body || body.length > 500) {
    setStatus(
      "投稿は1〜500文字で入力してください。"
    );

    return;
  }

  saveButton.disabled = true;
  cancelButton.disabled = true;

  setStatus("投稿を更新しています...");

  try {
    const { data, error } =
      await communityDB.rpc(
        "edit_my_post",
        {
          p_post_id: postId,
          p_body: body
        }
      );

    if (error) throw error;

    if (data !== true) {
      throw new Error(
        "投稿を更新できませんでした。"
      );
    }

    setStatus("投稿を編集しました。");

    await loadPosts();

  } catch (error) {
    console.error(
      "投稿編集エラー:",
      error
    );

    setStatus(
      "投稿の編集に失敗しました。"
    );

    saveButton.disabled = false;
    cancelButton.disabled = false;
  }
}

// =========================================
// REPORT CONTENT
// =========================================

async function reportContent(
  targetType,
  targetId,
  button
) {
  if (!currentUser) {
    setStatus(
      "接続が完了していません。"
    );

    return;
  }

  const reasonText = [
    "通報理由を番号で選んでください。\n",
    "1：誹謗中傷・嫌がらせ",
    "2：個人情報の公開",
    "3：スパム・迷惑行為",
    "4：なりすまし",
    "5：著作権・権利侵害",
    "6：その他"
  ].join("\n");

  const selected =
    window.prompt(reasonText);

  if (selected === null) return;

  const reasons = {
    "1": "harassment",
    "2": "personal_info",
    "3": "spam",
    "4": "impersonation",
    "5": "copyright",
    "6": "other"
  };

  const reason =
    reasons[selected.trim()];

  if (!reason) {
    window.alert(
      "1〜6の番号を入力してください。"
    );

    return;
  }

  const details =
    window.prompt(
      "通報内容の詳細があれば入力してください（500文字以内）。\n不要なら空欄のままで構いません。"
    );

  if (details === null) return;

  if (details.length > 500) {
    window.alert(
      "詳細は500文字以内にしてください。"
    );

    return;
  }

  button.disabled = true;

  try {
    const { error } =
      await communityDB.rpc(
        "submit_content_report",
        {
          p_target_type: targetType,
          p_target_id: targetId,
          p_reason: reason,
          p_details: details.trim() || null
        }
      );

    if (error) throw error;

    window.alert(
      "通報を受け付けました。ご協力ありがとうございます。"
    );

  } catch (error) {
    console.error(
      "通報エラー:",
      error
    );

    if (
      error.message &&
      error.message.includes("すでに通報")
    ) {
      window.alert(
        "この内容はすでに通報しています。"
      );

    } else {
      window.alert(
        "通報に失敗しました。時間をおいて再度お試しください。"
      );
    }

  } finally {
    button.disabled = false;
  }
}

// =========================================
// CREATE REPORT BUTTON
// =========================================

function createReportButton(
  targetType,
  targetId
) {
  const button =
    document.createElement("button");

  button.type = "button";
  button.className =
    "button button-secondary";

  button.textContent = "通報";

  button.addEventListener(
    "click",
    () => {
      reportContent(
        targetType,
        targetId,
        button
      );
    }
  );

  return button;
}

// =========================================
// LOAD REPLIES
// =========================================

async function loadReplies(
  postId,
  listElement
) {
  listElement.replaceChildren();

  const loading =
    document.createElement("p");

  loading.textContent =
    "返信を読み込んでいます...";

  listElement.appendChild(loading);

  try {
    const { data, error } =
      await communityDB.rpc(
        "get_post_replies",
        {
          p_post_id: postId
        }
      );

    if (error) throw error;

    listElement.replaceChildren();

    if (!data || data.length === 0) {
      const empty =
        document.createElement("p");

      empty.textContent =
        "まだ返信はありません。";

      listElement.appendChild(empty);

      return;
    }

    data.forEach((reply) => {
      const item =
        document.createElement("article");

      item.className =
        "community-reply";

      const name =
        document.createElement("strong");

      name.textContent =
        reply.display_name || "匿名ユーザー";

      const date =
        document.createElement("small");

      date.textContent =
        new Date(
          reply.created_at
        ).toLocaleString("ja-JP");

      const body =
        document.createElement("p");

      body.textContent = reply.body;

      item.append(name, date, body);

      // 自分以外の返信を通報
      if (reply.is_mine !== true) {
        item.appendChild(
          createReportButton(
            "reply",
            reply.id
          )
        );
      }

      // 自分の返信だけ削除可能
      if (reply.is_mine === true) {
        const deleteButton =
          document.createElement("button");

        deleteButton.type = "button";
        deleteButton.className =
          "button button-secondary";

        deleteButton.textContent =
          "返信を削除";

        deleteButton.addEventListener(
          "click",
          async () => {
            const confirmed =
              window.confirm(
                "この返信を削除しますか？"
              );

            if (!confirmed) return;

            deleteButton.disabled = true;

            try {
              const {
                data: deleted,
                error
              } = await communityDB.rpc(
                "delete_my_reply",
                {
                  p_reply_id: reply.id
                }
              );

              if (error) throw error;

              if (deleted !== true) {
                throw new Error(
                  "返信を削除できませんでした。"
                );
              }

              setStatus(
                "返信を削除しました。"
              );

              await loadReplies(
                postId,
                listElement
              );

            } catch (error) {
              console.error(
                "返信削除エラー:",
                error
              );

              setStatus(
                "返信の削除に失敗しました。"
              );

              deleteButton.disabled = false;
            }
          }
        );

        item.appendChild(deleteButton);
      }

      listElement.appendChild(item);
    });

  } catch (error) {
    console.error(
      "返信読み込みエラー:",
      error
    );

    listElement.replaceChildren();

    const message =
      document.createElement("p");

    message.textContent =
      "返信を取得できませんでした。";

    listElement.appendChild(message);
  }
}

// =========================================
// CREATE REPLY FORM
// =========================================

function createReplyForm(
  postId,
  listElement
) {
  const form =
    document.createElement("form");

  form.className =
    "community-reply-form";

  const textarea =
    document.createElement("textarea");

  textarea.maxLength = 500;
  textarea.rows = 2;

  textarea.placeholder =
    "返信を書いてみよう...";

  textarea.required = true;

  const button =
    document.createElement("button");

  button.type = "submit";
  button.className =
    "button button-primary";

  button.textContent =
    "返信する";

  form.append(textarea, button);

  form.addEventListener(
    "submit",
    async (event) => {

      event.preventDefault();

      if (!currentUser) {
        setStatus(
          "接続が完了していません。"
        );

        return;
      }

      const body =
        textarea.value.trim();

      if (!body || body.length > 500) {
        setStatus(
          "返信は1〜500文字で入力してください。"
        );

        return;
      }

      button.disabled = true;

      try {
        const { error } =
          await communityDB.rpc(
            "create_post_reply",
            {
              p_post_id: postId,
              p_body: body
            }
          );

        if (error) throw error;

        textarea.value = "";

        setStatus("返信しました。");

        await loadReplies(
          postId,
          listElement
        );

      } catch (error) {
        console.error(
          "返信投稿エラー:",
          error
        );

        if (
          error.message &&
          error.message.includes("返信制限中です")
        ) {
          setStatus(
            "返信制限中です。10分間に返信できるのは最大5回です。時間をおいて再度お試しください。"
          );

        } else {
          setStatus(
            "返信に失敗しました。時間をおいて再度お試しください。"
          );
        }

      } finally {
        button.disabled = false;
      }
    }
  );

  return form;
}

// =========================================
// CREATE POST ELEMENT
// =========================================

function createPostElement(post) {
  const article =
    document.createElement("article");

  article.className =
    "community-post";

  const header =
    document.createElement("div");

  header.className =
    "community-post-user";

  const avatar =
    document.createElement("div");

  avatar.className =
    "community-avatar";

  avatar.textContent = "匿";

  const userInfo =
    document.createElement("div");

  const name =
    document.createElement("strong");

  name.textContent =
    post.display_name || "匿名ユーザー";

  const date =
    document.createElement("span");

  date.textContent =
    new Date(
      post.created_at
    ).toLocaleString("ja-JP");

  userInfo.append(name, date);

  // 編集済み表示
  if (post.updated_at) {
    const edited =
      document.createElement("small");

    edited.textContent =
      "編集済み：" +
      new Date(
        post.updated_at
      ).toLocaleString("ja-JP");

    userInfo.appendChild(edited);
  }

  header.append(avatar, userInfo);

  const body =
    document.createElement("p");

  body.className =
    "community-post-text";

  body.textContent = post.body;

  article.append(header, body);

  const actions =
    document.createElement("div");

  actions.className =
    "community-post-actions";

  // 自分の投稿だけ編集・削除可能
  if (post.is_mine === true) {

    // EDIT BUTTON
    const editButton =
      document.createElement("button");

    editButton.type = "button";
    editButton.className =
      "button button-secondary";

    editButton.textContent =
      "投稿を編集";

    editButton.addEventListener(
      "click",
      () => {
        const textarea =
          document.createElement("textarea");

        textarea.value = post.body;
        textarea.maxLength = 500;
        textarea.rows = 4;

        textarea.className =
          "community-edit-textarea";

        const editArea =
          document.createElement("div");

        editArea.className =
          "community-edit-area";

        const saveButton =
          document.createElement("button");

        saveButton.type = "button";
        saveButton.className =
          "button button-primary";

        saveButton.textContent =
          "保存する";

        const cancelButton =
          document.createElement("button");

        cancelButton.type = "button";
        cancelButton.className =
          "button button-secondary";

        cancelButton.textContent =
          "キャンセル";

        editArea.append(
          textarea,
          saveButton,
          cancelButton
        );

        body.replaceWith(editArea);

        editButton.hidden = true;

        saveButton.addEventListener(
          "click",
          () => {
            savePostEdit(
              post.id,
              textarea,
              saveButton,
              cancelButton
            );
          }
        );

        cancelButton.addEventListener(
          "click",
          () => {
            editArea.replaceWith(body);
            editButton.hidden = false;
          }
        );

        textarea.focus();
      }
    );

    actions.appendChild(editButton);

    // DELETE BUTTON
    const deleteButton =
      document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className =
      "button button-secondary";

    deleteButton.textContent =
      "投稿を削除";

    deleteButton.addEventListener(
      "click",
      () => {
        deletePost(
          post.id,
          deleteButton
        );
      }
    );

    actions.appendChild(deleteButton);
  }

  // 自分以外の投稿を通報
  if (post.is_mine !== true) {
    actions.appendChild(
      createReportButton(
        "post",
        post.id
      )
    );
  }

  // REPLY BUTTON
  const replyButton =
    document.createElement("button");

  replyButton.type = "button";
  replyButton.className =
    "button button-secondary";

  replyButton.textContent =
    "返信を見る・返信する";

  actions.appendChild(replyButton);

  article.appendChild(actions);

  // REPLY AREA
  const replyPanel =
    document.createElement("div");

  replyPanel.className =
    "community-reply-panel";

  replyPanel.hidden = true;

  const replyList =
    document.createElement("div");

  replyList.className =
    "community-reply-list";

  const replyForm =
    createReplyForm(
      post.id,
      replyList
    );

  replyPanel.append(
    replyForm,
    replyList
  );

  article.appendChild(replyPanel);

  // REPLY PANEL TOGGLE
  replyButton.addEventListener(
    "click",
    async () => {

      replyPanel.hidden =
        !replyPanel.hidden;

      if (!replyPanel.hidden) {
        replyButton.textContent =
          "返信を閉じる";

        await loadReplies(
          post.id,
          replyList
        );

      } else {
        replyButton.textContent =
          "返信を見る・返信する";
      }
    }
  );

  return article;
}

// =========================================
// START
// =========================================

initializeCommunity();
