const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');
require('dotenv').config();

// 1. Cấu hình đăng nhập bằng key trong file .env
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// 2. Cấu hình kho lưu trữ
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'BookingHotel', // Tên thư mục nó sẽ tự tạo trên Cloudinary
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'] // Các đuôi ảnh cho phép
  }
});

// 3. Khởi tạo Multer
const upload = multer({ storage: storage });

module.exports = upload;