const express = require('express');
const router = express.Router();
const upload = require('../config/cloudinary');

// API upload 1 ảnh: POST http://localhost:8000/api/upload
// 'image' là tên của field chứa file khi gửi từ Apidog/React lên
router.post('/', upload.single('image'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Chưa có file ảnh nào được tải lên!' });
        }
        
        // Trả về đường link ảnh trực tuyến từ Cloudinary
        res.status(200).json({ 
            success: true, 
            message: 'Upload ảnh thành công!', 
            imageUrl: req.file.path 
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi upload ảnh', error: error.message });
    }
});

module.exports = router;