import mongoose from "mongoose";

const swipeSchema = new mongoose.Schema(
  {
    fromProfileId: { type: String, required: true, index: true },
    toProfileId: { type: String, required: true, index: true },
    decision: { type: String, enum: ["like", "pass"], required: true },
    eventName: { type: String, trim: true, maxlength: 140, default: "" },
    // Each pass, newest last. A pass counts for its party (eventId) and, when
    // made on the City tab, for that city. See lib/passes.mjs.
    passes: [
      {
        _id: false,
        eventId: { type: Number, default: null },
        eventName: { type: String, trim: true, maxlength: 140, default: "" },
        city: { type: String, trim: true, lowercase: true, maxlength: 80, default: "" },
        at: { type: Date, required: true },
      },
    ],
  },
  { timestamps: true },
);

swipeSchema.index({ fromProfileId: 1, toProfileId: 1 }, { unique: true });
swipeSchema.index({ fromProfileId: 1, updatedAt: -1 });
swipeSchema.index({ fromProfileId: 1, createdAt: -1 });

export default mongoose.models.Swipe || mongoose.model("Swipe", swipeSchema);
