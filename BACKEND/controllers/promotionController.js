const Promotion = require('../models/Promotion');

// 1. Lấy danh sách Khuyến mãi
exports.getAllPromotions = async (req, res) => {
    try {
        const promotions = await Promotion.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: promotions });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi tải danh sách', error: error.message });
    }
};

// 2. Tạo mã Khuyến mãi mới
exports.createPromotion = async (req, res) => {
    try {
        const { maKhuyenMai, tenKhuyenMai, loaiGiamGia, giaTriGiam, soLuongBanDau, ngayBatDau, ngayKetThuc, trangThai } = req.body;
        
        // Kiểm tra xem mã đã tồn tại chưa
        const exist = await Promotion.findOne({ maKhuyenMai: maKhuyenMai.toUpperCase() });
        if (exist) return res.status(400).json({ success: false, message: 'Mã khuyến mãi này đã tồn tại!' });

        const newPromo = new Promotion({
            maKhuyenMai: maKhuyenMai.toUpperCase(),
            tenKhuyenMai, loaiGiamGia, giaTriGiam, soLuongBanDau, ngayBatDau, ngayKetThuc, trangThai
        });

        await newPromo.save();
        res.status(201).json({ success: true, message: 'Tạo mã thành công!', data: newPromo });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi tạo mã KM', error: error.message });
    }
};

// 3. Cập nhật Khuyến mãi
exports.updatePromotion = async (req, res) => {
    try {
        const updatedPromo = await Promotion.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updatedPromo) return res.status(404).json({ success: false, message: 'Không tìm thấy mã này!' });
        res.status(200).json({ success: true, message: 'Cập nhật thành công', data: updatedPromo });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi cập nhật', error: error.message });
    }
};