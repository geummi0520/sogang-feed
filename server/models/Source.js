const mongoose = require('mongoose');

// spec.md 7.3 sources (_id = 출처 ID 문자열)
const sourceSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    type: { type: String, enum: ['sogangJson', 'computingHtml'], required: true },
    config: { type: Object, default: {} },
    enabled: { type: Boolean, default: false },
    lastAttemptAt: { type: Date, default: null },
    lastSuccessAt: { type: Date, default: null },
    lastStatus: { type: String, enum: ['ok', 'error', 'never'], default: 'never' },
    lastError: { type: String, default: null },
    noticeCount: { type: Number, default: 0 },
  },
  { versionKey: false }
);

module.exports = mongoose.model('Source', sourceSchema);
