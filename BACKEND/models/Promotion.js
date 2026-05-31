const mongoose = require('mongoose');

const promotionSchema = new mongoose.Schema({
    maKhuyenMai: { type: String, required: true, unique: true }, // VD: SUMMER2026, VIP10
    tenKhuyenMai: { type: String, required: true },
    
    // Giảm theo % (VD: 10 là giảm 10%) hoặc trừ thẳng tiền mặt (VD: 200000)
    loaiGiamGia: { type: String, enum: ['PHAN_TRAM', 'TIEN_MAT'], default: 'PHAN_TRAM' },
    giaTriGiam: { type: Number, required: true },
    
    soLuongBanDau: { type: Number, required: true },
    soLuongDaDung: { type: Number, default: 0 },
    
    ngayBatDau: { type: Date, required: true },
    ngayKetThuc: { type: Date, required: true },
    trangThai: { type: String, enum: ['DANG_CHAY', 'DUNG'], default: 'DANG_CHAY' }
}, { timestamps: true });

module.exports = mongoose.model('Promotion', promotionSchema);