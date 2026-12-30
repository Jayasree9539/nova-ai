
import mongoose, { Schema, type Model } from "mongoose";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface IChat {
  userId: mongoose.Types.ObjectId;
  title: string;
  messages: ChatMessage[];
  createdAt?: Date;
  updatedAt?: Date;
}

const MessageSchema = new Schema<ChatMessage>(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },

    content: {
      type: String,
      required: true,
    },
  },
  {
    _id: false,
  }
);

const ChatSchema = new Schema<IChat>(
  {
    // Every conversation must belong to a registered user.
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    messages: {
      type: [MessageSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Chat: Model<IChat> =
  (mongoose.models.Chat as Model<IChat>) ||
  mongoose.model<IChat>("Chat", ChatSchema);

export default Chat;
