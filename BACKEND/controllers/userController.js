const User = require('../models/User');
const bcrypt = require('bcrypt');

// 1. LẤY DANH SÁCH TÀI KHOẢN (Cho bảng quản trị)
exports.getAllUsers = async (req, res) => {
    try {
        // Lấy toàn bộ user, nhưng loại bỏ trường mật khẩu (-matKhau) để bảo mật
        const users = await User.find().select('-matKhau').sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: users });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi lấy danh sách tài khoản', error: error.message });
    }
};

// 2. CẬP NHẬT TÀI KHOẢN (Phân quyền, Trạng thái, Reset Pass)
exports.updateUser = async (req, res) => {
    try {
        const { role, trangThai, matKhauMoi } = req.body;
        const userId = req.params.id;

        let updateData = { role, trangThai };

        // Nếu Admin gõ mật khẩu mới vào ô "Đổi mật khẩu", ta sẽ băm nó ra và lưu
        if (matKhauMoi && matKhauMoi.trim() !== '') {
            const salt = await bcrypt.genSalt(10);
            updateData.matKhau = await bcrypt.hash(matKhauMoi, salt);
        }

        // Tìm và cập nhật vào MongoDB
        const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true }).select('-matKhau');
        
        if (!updatedUser) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản này!' });
        }

        res.status(200).json({ success: true, message: 'Cập nhật tài khoản thành công!', data: updatedUser });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi cập nhật tài khoản', error: error.message });
    }
};

// LẤY THÔNG TIN CÁ NHÂN CỦA NGƯỜI ĐANG ĐĂNG NHẬP
exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-matKhau');
        if (!user) return res.status(404).json({ success: false, message: 'Không tìm thấy user!' });
        res.status(200).json({ success: true, data: user });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi lấy thông tin cá nhân' });
    }
};

// CẬP NHẬT HỒ SƠ & MẬT KHẨU CÁ NHÂN
exports.updateProfile = async (req, res) => {
    try {
        const { hoTen, ngaySinh, sdt, diaChi, matKhauHienTai, matKhauMoi } = req.body;
        const user = await User.findById(req.user.id);

        if (!user) return res.status(404).json({ success: false, message: 'Không tìm thấy user!' });

        // NẾU CÓ NHẬP ĐỔI MẬT KHẨU -> KIỂM TRA BẢO MẬT
        if (matKhauMoi) {
            if (!matKhauHienTai) return res.status(400).json({ success: false, message: 'Vui lòng nhập mật khẩu hiện tại!' });
            
            // So sánh pass cũ có khớp DB không
            const isMatch = await bcrypt.compare(matKhauHienTai, user.matKhau);
            if (!isMatch) return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không đúng!' });

            // Mã hóa pass mới
            const salt = await bcrypt.genSalt(10);
            user.matKhau = await bcrypt.hash(matKhauMoi, salt);
        }

        // CẬP NHẬT CÁC THÔNG TIN KHÁC
        if (hoTen) user.hoTen = hoTen;
        if (ngaySinh !== undefined) user.ngaySinh = ngaySinh;
        if (sdt !== undefined) user.sdt = sdt;
        if (diaChi !== undefined) user.diaChi = diaChi;

        await user.save();

        // Trả về data mới để Frontend cập nhật localStorage
        const updatedUser = await User.findById(req.user.id).select('-matKhau');
        res.status(200).json({ success: true, message: 'Cập nhật thành công!', data: updatedUser });

    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi cập nhật hồ sơ' });
    }
};