// spec 7.2 users
const mongoose = require('mongoose');

const bookmarkSchema = new mongoose.Schema(
  {
    noticeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Notice', required: true },
    savedAt: { type: Date, default: Date.now },
    lastViewedAt: { type: Date, default: null },
    dismissedAt: { type: Date, default: null },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true, lowercase: true },
  passwordHash: { type: String, required: true },
  subscriptions: { type: [String], default: [] },
  keywords: { type: [String], default: [] },
  bookmarks: { type: [bookmarkSchema], default: [] },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('User', userSchema);
