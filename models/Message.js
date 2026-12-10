import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    senderProfileId: { type: String, required: true, index: true },
    // For a party, meeting point or sticker, body is a plain-text line for
    // previews ("Shared a party: Saturday Tribe") and data holds the details.
    body: { type: String, required: true, trim: true, maxlength: 1200 },
    kind: { type: String, enum: ["text", "party", "meet", "sticker"], default: "text" },
    data: { type: mongoose.Schema.Types.Mixed, default: null },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);

messageSchema.index({ conversationId: 1, createdAt: 1 });

// A dev server that hot-reloads keeps the old model, which would silently drop
// kind and data. Rebuild it when it predates them.
if (mongoose.models.Message && !mongoose.models.Message.schema.path("kind")) mongoose.deleteModel("Message");

export default mongoose.models.Message || mongoose.model("Message", messageSchema);

