const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 16, fieldSize: 32000 }
}).single('image');

function imageExtension(buffer) {
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

module.exports = function photo(req, res, next) {
  upload(req, res, error => {
    if (error) return res.status(400).json({ message: 'Invalid upload. Maximum photo size is 5 MB.' });
    if (req.file) {
      const extension = imageExtension(req.file.buffer);
      if (!extension || req.file.mimetype !== 'image/' + extension) {
        return res.status(400).json({ message: 'Upload a JPEG, PNG or WebP image.' });
      }
      req.file.extension = extension;
    }
    next();
  });
};
