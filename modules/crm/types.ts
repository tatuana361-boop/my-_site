export type ThreadStatus = "new" | "in_progress" | "done";
export type ThreadSource = "chat" | "lead";
export type MessageRole = "user" | "assistant";

export type ThreadSummary = {
  id: string;
  source: ThreadSource;
  status: ThreadStatus;
  note: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  phone: string;
  email: string;
  lastMessage: string;
};

export type ThreadMessage = {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
};

export type ThreadDetail = ThreadSummary & {
  messages: ThreadMessage[];
};
