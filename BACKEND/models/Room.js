const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
    maPhong: { type: String, required: true, unique: true },
    loaiPhong: {
        tenLoai: { type: String, required: true },
        gia: { type: Number, required: true },
        sucChua: { type: Number, default: 2 }
    },
    trangThai: { type: String, enum: ['TRONG', 'DANG_THUE', 'DANG_SUA_CHUA'], default: 'TRONG' },
    tienIch: [{ type: String }],
    hinhAnh: [{ type: String }],
    
    // 📍 THÊM TRƯỜNG NÀY ĐỂ CHỨA ĐOẠN VĂN GIỚI THIỆU PHÒNG:
    moTaChiTiet: { type: String, default: 'Đang cập nhật thông tin giới thiệu cho hạng phòng này.' }
    
}, { timestamps: true });

module.exports = mongoose.model('Room', roomSchema);