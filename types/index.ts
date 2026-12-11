export type PresenceStatus = "online" | "away" | "offline";

export type PublicUser = {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  status: PresenceStatus;
  lastSeenAt?: string | null;
};

export type AuthUser = PublicUser & {
  email: string;
  bio?: string | null;
  createdAt?: string;
};

export type ChatMessageStatus = "sent" | "delivered" | "read";

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  status: ChatMessageStatus;
  readAt?: string | null;
  createdAt: string;
  pending?: boolean;
  failed?: boolean;
};

export type ConversationMember = {
  id: string;
  user: PublicUser;
  lastReadAt?: string | null;
};

export type Conversation = {
  id: string;
  createdAt: string;
  updatedAt: string;
  members: ConversationMember[];
  messages?: Message[];
};

export type ConversationSummary = {
  id: string;
  updatedAt: string;
  peer: PublicUser;
  lastMessage: Message | null;
  unreadCount: number;
};

export type FriendEntry = {
  friendshipId: string;
  user: PublicUser;
  online: boolean;
};

export type FriendRequest = {
  id: string;
  user: PublicUser;
  createdAt: string;
};

export type FriendRelation =
  | { status: "accepted"; id: string; direction: "none" }
  | { status: "pending"; id: string; direction: "incoming" | "outgoing" };

export type SearchUser = PublicUser & {
  relation: FriendRelation | null;
};

export type CallKind = "voice" | "video";

export type CallStatus =
  | "ringing"
  | "answered"
  | "missed"
  | "declined"
  | "ended"
  | "cancelled";

export type CallRecord = {
  id: string;
  callerId: string;
  receiverId: string;
  type: CallKind;
  status: CallStatus;
  startedAt: string;
  answeredAt?: string | null;
  endedAt?: string | null;
  duration?: number | null;
  caller: PublicUser;
  receiver: PublicUser;
};

export type ApiError = {
  error: string;
};
