const mongoose = require('mongoose');

// spec.md 7.1 notices
const noticeSchema = new mongoose.Schema(
  {
    source: { type: String, required: true },
    originId: { type: String, required: true },
    title: { type: String, required: true },
    excerpt: { type: String, default: '', maxlength: 500 },
    searchableText: { type: String, default: null },
    url: { type: String, required: true },
    date: { type: Date, required: true },
    category: { type: String, default: null },
    tags: { type: [String], default: [] },
    views: { type: Number, default: null },
    deadlineRaw: { type: String, default: null },
    deadline: { type: Date, default: null }, // deadlineRaw에서 계산한 마감 시각(spec F-08)
    crawledAt: { type: Date, required: true },
  },
  { versionKey: false }
);

noticeSchema.index({ source: 1, originId: 1 }, { unique: true });
noticeSchema.index({ date: -1, _id: -1 });
noticeSchema.index({ source: 1, date: -1, _id: -1 });

module.exports = mongoose.model('Notice', noticeSchema);
