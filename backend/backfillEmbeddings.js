if (require.main === module) require('dotenv').config();
const mongoose = require('mongoose');
const Complaint = require('./models/Complaint');
const { embedText, embeddingModel } = require('./services/aiService');
const { ACTIVE } = require('./services/duplicates');

// Opt-in because this sends existing public report text to the configured provider.
async function backfillEmbeddings() {
  if (!process.env.GEMINI_API_KEY) throw new Error('Set GEMINI_API_KEY first.');
  const eligible = { isPublic: true, status: { $in: ACTIVE }, 'embedding.model': { $ne: embeddingModel } };
  const cursor = Complaint.find(eligible).select('title description').lean().cursor();
  let updated = 0;
  for await (const report of cursor) {
    const embedding = await embedText(report);
    if (!embedding) throw new Error('Embedding unavailable. Retry later to resume.');
    const result = await Complaint.updateOne(
      { _id: report._id, ...eligible, title: report.title, description: report.description },
      { $set: { embedding } },
      { timestamps: false }
    );
    updated += result.modifiedCount;
  }
  return updated;
}

if (require.main === module) {
  mongoose.connect(process.env.MONGO_URI)
    .then(backfillEmbeddings)
    .then(count => console.log('Updated complaint embeddings:', count))
    .catch(error => {
      console.error('Backfill failed:', error.name === 'Error' ? error.message : error.name);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}

module.exports = backfillEmbeddings;
