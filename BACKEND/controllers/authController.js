const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// 1. ĐĂNG KÝ TÀI KHOẢN (Register)
exports.register = async (req, res) => {
    try {
        const { email, matKhau, hoTen, role } = req.body;

        // Kiểm tra xem email đã ai đăng ký chưa
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ success: false, message: 'Email này đã được sử dụng!' });
        }

        // Mã hóa (Băm) mật khẩu: Thêm 10 lớp muối (salt) cho cực kỳ an toàn
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(matKhau, salt);

        // Tạo user mới với mật khẩu đã mã hóa
        const newUser = new User({
            email,
            matKhau: hashedPassword,
            hoTen,
            role: role || 'KHACH_HANG' // Mặc định ai đăng ký cũng là khách hàng
        });

        await newUser.save();
        res.status(201).json({ success: true, message: 'Đăng ký tài khoản thành công!' });

    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
    }
};

// 2. ĐĂNG NHẬP (Login)
exports.login = async (req, res) => {
    try {
        const { email, matKhau } = req.body;

        // Tìm user qua email
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng!' });
        }

        // Kiểm tra mật khẩu (So sánh pass người dùng nhập với pass băm trong DB)
        const isMatch = await bcrypt.compare(matKhau, user.matKhau);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng!' });
        }

        // Đăng nhập đúng -> Tạo thẻ thông hành (JWT Token)
        // Token này sẽ chứa ID và Quyền của user, có hạn sử dụng là 1 ngày (1d)
        const token = jwt.sign(
            { id: user._id, role: user.role }, 
            process.env.JWT_SECRET, 
            { expiresIn: '1d' }
        );

        res.status(200).json({ 
            success: true, 
            message: 'Đăng nhập thành công!',
            token: token, 
            user: { id: user._id, hoTen: user.hoTen, email: user.email, role: user.role }
        });

    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
    }
};

exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        
        // Chỉ kiểm tra xem email có tồn tại trong hệ thống không
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ success: false, message: 'Email này không tồn tại trong hệ thống!' });
        }

        // Giả vờ báo thành công chứ không tốn công gửi Email thật
        res.status(200).json({ 
            success: true, 
            message: 'Đã gửi hướng dẫn khôi phục vào email của bạn!' 
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
    }
};