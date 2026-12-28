
/* =========================================
   YAMAGATA FUTURE PROJECT
   COMMUNITY CHAT SYSTEM v1
========================================= */

// =========================================
// SETTINGS
// =========================================

const CHAT_ROOM_DESCRIPTIONS = {
  general: "日常・雑談・自己紹介",
  yamagata: "地域の魅力・情報・話題",
  hobby: "ゲーム・スポーツ・趣味",
  events: "イベント情報・参加募集",
  ideas: "企画・改善案・意見交換",
  free: "自由な話題で交流"
};

const CHAT_MAX_LENGTH = 500;
const CHAT_LOAD_LIMIT = 100;

let chatCurrentRoom = null;
let chatRealtimeChannel = null;
let chatRooms = [];
let chatSending = false;

// =========================================
// ELEMENTS
// =========================================

const chatSection = document.getElementById("chat");

// =========================================
// INITIALIZE
// =========================================

async function initializeCommunityChat() {
  if (!chatSection) return;

  try {
    // COMMUNITY本体の初期化完了を待つ
    if (window.communityReady) {
      await window.communityReady;
    }

    if (!window.communityDB) {
      throw new Error("Supabase接続を取得できません。");
    }

    if (!window.communityCurrentUser) {
      throw new Error("匿名ユーザー情報を取得できません。");
    }

    buildChatInterface();
    await loadChatRooms();

  } catch (error) {
    console.error("チャット初期化エラー:", error);

    const status = document.getElementById(
      "community-chat-status"
    );

    if (status) {
      status.textContent =
        "チャットを開始できませんでした。";
    }
  }
}
// =========================================
// BUILD INTERFACE
// =========================================

function buildChatInterface() {
  chatSection.replaceChildren();

  const container = document.createElement("div");
  container.className = "container";

  const heading = document.createElement("div");
  heading.className = "section-heading";

  const label = document.createElement("span");
  label.className = "section-label";
  label.textContent = "COMMUNITY CHAT";

  const title = document.createElement("h2");
  title.className = "section-title";
  title.textContent = "好きな部屋で話そう。";

  const description = document.createElement("p");
  description.className = "section-description";
  description.textContent =
    "テーマごとの部屋で、気軽に交流できます。";

  heading.append(label, title, description);

  const roomList = document.createElement("div");
  roomList.id = "community-chat-rooms";
  roomList.className = "community-chat-grid";

  const chatArea = document.createElement("div");
  chatArea.id = "community-chat-area";
  chatArea.hidden = true;

  const status = document.createElement("p");
  status.id = "community-chat-status";
  status.setAttribute("role", "status");

  container.append(
    heading,
    roomList,
    chatArea,
    status
  );

  chatSection.appendChild(container);
}

// =========================================
// LOAD ROOMS
// =========================================

async function loadChatRooms() {
  const roomList = document.getElementById(
    "community-chat-rooms"
  );

  if (!roomList) return;

  roomList.textContent = "部屋を読み込んでいます...";

  try {
    const { data, error } =
      await window.communityDB.rpc(
        "get_chat_rooms"
      );

    if (error) throw error;

    chatRooms = data || [];

    roomList.replaceChildren();

    if (chatRooms.length === 0) {
      roomList.textContent =
        "現在参加できる部屋はありません。";
      return;
    }

    chatRooms.forEach((room) => {
      const card = document.createElement("button");

      card.type = "button";
      card.className = "community-chat-room";

      const number = document.createElement("span");
      number.className = "community-room-number";
      number.textContent = String(room.id);

      const name = document.createElement("h3");
      name.textContent = room.name;

      const description = document.createElement("p");
      description.textContent =
        room.description || "";

      card.append(number, name, description);

      card.addEventListener("click", () => {
        enterChatRoom(room);
      });

      roomList.appendChild(card);
    });

  } catch (error) {
    console.error("チャット部屋取得エラー:", error);

    roomList.textContent =
      "部屋を読み込めませんでした。";
  }
}

// =========================================
// ENTER ROOM
// =========================================

async function enterChatRoom(room) {
  chatCurrentRoom = room;

  const roomList = document.getElementById(
    "community-chat-rooms"
  );

  const chatArea = document.getElementById(
    "community-chat-area"
  );

  if (!chatArea) return;

  roomList.hidden = true;
  chatArea.hidden = false;
  chatArea.replaceChildren();

  const header = document.createElement("div");
  header.className = "community-chat-header";

  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.className = "button button-secondary";
  backButton.textContent = "部屋一覧へ戻る";

  backButton.addEventListener("click", () => {
    leaveChatRoom();
  });

  const title = document.createElement("h3");
  title.textContent = room.name;

  const messages = document.createElement("div");
  messages.id = "community-chat-messages";
  messages.className = "community-chat-messages";
  messages.setAttribute("aria-live", "polite");

  const form = createChatForm(room.id);

  header.append(backButton, title);

  chatArea.append(header, messages, form);

  await loadChatMessages(room.id);
  subscribeChatMessages(room.id);
}

// =========================================
// LEAVE ROOM
// =========================================

function leaveChatRoom() {
  if (chatRealtimeChannel) {
    window.communityDB.removeChannel(
      chatRealtimeChannel
    );

    chatRealtimeChannel = null;
  }

  chatCurrentRoom = null;

  const roomList = document.getElementById(
    "community-chat-rooms"
  );

  const chatArea = document.getElementById(
    "community-chat-area"
  );

  if (roomList) roomList.hidden = false;
  if (chatArea) {
    chatArea.hidden = true;
    chatArea.replaceChildren();
  }
}

// =========================================
// LOAD MESSAGES
// =========================================

async function loadChatMessages(roomId) {
  const messageList = document.getElementById(
    "community-chat-messages"
  );

  if (!messageList) return;

  messageList.textContent =
    "メッセージを読み込んでいます...";

  try {
    const { data, error } =
      await window.communityDB.rpc(
        "get_chat_messages",
        {
          p_room_id: roomId,
          p_limit: CHAT_LOAD_LIMIT
        }
      );

    if (error) throw error;

    messageList.replaceChildren();

    if (!data || data.length === 0) {
      messageList.textContent =
        "まだメッセージはありません。最初の会話を始めよう！";
      return;
    }

    data.forEach((message) => {
      messageList.appendChild(
        createChatMessageElement(message)
      );
    });

    messageList.scrollTop =
      messageList.scrollHeight;

  } catch (error) {
    console.error("メッセージ取得エラー:", error);

    messageList.textContent =
      "メッセージを取得できませんでした。";
  }
}

// =========================================
// CREATE MESSAGE ELEMENT
// =========================================

function createChatMessageElement(message) {
  const article = document.createElement("article");

  article.className = "community-chat-message";

  const header = document.createElement("div");
  header.className = "community-chat-message-header";

  const name = document.createElement("strong");
  name.textContent =
    message.display_name || "匿名ユーザー";

  const date = document.createElement("small");
  date.textContent = new Date(
    message.created_at
  ).toLocaleString("ja-JP");

  header.append(name, date);

  const body = document.createElement("p");
  body.textContent = message.body;

  article.append(header, body);

  if (message.is_mine === true) {
    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "button button-secondary";
    deleteButton.textContent = "削除";

    deleteButton.addEventListener("click", async () => {
      await deleteChatMessage(
        message.id,
        deleteButton
      );
    });

    article.appendChild(deleteButton);
  }

  return article;
}

// =========================================
// CREATE MESSAGE FORM
// =========================================

function createChatForm(roomId) {
  const form = document.createElement("form");

  form.className = "community-chat-form";

  const textarea = document.createElement("textarea");

  textarea.maxLength = CHAT_MAX_LENGTH;
  textarea.rows = 3;
  textarea.required = true;
  textarea.placeholder =
    "メッセージを書いてみよう...";

  const button = document.createElement("button");

  button.type = "submit";
  button.className = "button button-primary";
  button.textContent = "送信する";

  form.append(textarea, button);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (chatSending) return;

    const body = textarea.value.trim();

    if (!body || body.length > CHAT_MAX_LENGTH) {
      setChatStatus(
        "メッセージは1〜500文字で入力してください。"
      );
      return;
    }

    chatSending = true;
    button.disabled = true;

    try {
      const { error } =
        await window.communityDB.rpc(
          "send_chat_message",
          {
            p_room_id: roomId,
            p_body: body
          }
        );

      if (error) throw error;

      textarea.value = "";

      setChatStatus("メッセージを送信しました。");

    } catch (error) {
      console.error("メッセージ送信エラー:", error);

      setChatStatus(
        "送信できませんでした。時間をおいてお試しください。"
      );

    } finally {
      chatSending = false;
      button.disabled = false;
    }
  });

  return form;
}

// =========================================
// DELETE MESSAGE
// =========================================

async function deleteChatMessage(messageId, button) {
  if (!window.confirm(
    "このメッセージを削除しますか？"
  )) return;

  button.disabled = true;

  try {
    const { data, error } =
      await window.communityDB.rpc(
        "delete_my_chat_message",
        {
          p_message_id: messageId
        }
      );

    if (error) throw error;

    if (data !== true) {
      throw new Error("削除できませんでした。");
    }

    setChatStatus("メッセージを削除しました。");

    await loadChatMessages(chatCurrentRoom.id);

  } catch (error) {
    console.error("メッセージ削除エラー:", error);

    setChatStatus(
      "削除できませんでした。"
    );

    button.disabled = false;
  }
}

// =========================================
// REALTIME
// =========================================

function subscribeChatMessages(roomId) {
  if (chatRealtimeChannel) {
    window.communityDB.removeChannel(
      chatRealtimeChannel
    );
  }

  chatRealtimeChannel =
    window.communityDB
      .channel("chat-room-" + roomId)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "chat_messages",
          filter: "room_id=eq." + roomId
        },
        async () => {
          if (
            chatCurrentRoom &&
            chatCurrentRoom.id === roomId
          ) {
            await loadChatMessages(roomId);
          }
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setChatStatus(
            "リアルタイム接続中です。"
          );
        }
      });
}

// =========================================
// STATUS
// =========================================

function setChatStatus(message) {
  const status = document.getElementById(
    "community-chat-status"
  );

  if (status) {
    status.textContent = message;
  }
}

// =========================================
// START
// =========================================

document.addEventListener(
  "DOMContentLoaded",
  initializeCommunityChat
);
