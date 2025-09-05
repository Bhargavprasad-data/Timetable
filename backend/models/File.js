const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  name: { type: String, required: true },
  url: { type: String, required: true }, // Local or remote URL
  department: { type: String, required: true },
  year: { type: Number, required: true },
  semester: { type: Number, required: true },
  section: { type: String, required: true },
  uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  uploaderName: { type: String }, // Faculty name
  uploaderTitle: { type: String }, // Faculty title
  uploadedAt: { type: Date, default: Date.now },
  mimetype: { type: String },
  size: { type: Number },
});

module.exports = mongoose.model('File', fileSchema);