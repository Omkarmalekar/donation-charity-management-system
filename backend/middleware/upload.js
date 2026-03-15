const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Ensure subdirectories exist
const subdirs = ['logos', 'covers', 'gallery', 'documents', 'ngo-documents'];
subdirs.forEach(dir => {
  const dirPath = path.join(uploadDir, dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
});

// Configure multer for disk storage (LOCAL file system)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    let folder = 'gallery';
    
    if (file.fieldname === 'logo') {
      folder = 'logos';
    } else if (file.fieldname === 'coverImage') {
      folder = 'covers';
    } else if (file.fieldname === 'galleryImages') {
      folder = 'gallery';
    } else if (file.fieldname === 'aadhaarCard') {
      folder = 'documents';
    } else if (file.fieldname === 'ngoLicense' || file.fieldname === 'ngoAadhaar') {
      folder = 'ngo-documents';
    }
    
    cb(null, path.join(uploadDir, folder));
  },
  filename: function (req, file, cb) {
    // Generate unique filename: timestamp-randomstring-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const nameWithoutExt = path.basename(file.originalname, ext);
    cb(null, nameWithoutExt + '-' + uniqueSuffix + ext);
  }
});

// File filter to accept only images and PDFs for documents
const fileFilter = (req, file, cb) => {
  let allowedTypes;
  
  // Allow PDFs for Aadhaar cards and NGO documents
  if (file.fieldname === 'aadhaarCard' || file.fieldname === 'ngoLicense' || file.fieldname === 'ngoAadhaar') {
    allowedTypes = /jpeg|jpg|png|pdf/;
  } else {
    allowedTypes = /jpeg|jpg|png|gif|webp/;
  }
  
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error((file.fieldname === 'aadhaarCard' || file.fieldname === 'ngoLicense' || file.fieldname === 'ngoAadhaar') ? 
      'Only .png, .jpg, .jpeg and .pdf allowed for documents!' : 
      'Only image files are allowed!'));
  }
};

// Multer upload configuration
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB file size limit
  },
  fileFilter: fileFilter,
});

module.exports = upload;
