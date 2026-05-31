const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true }, // Dùng email làm tên đăng nhập
    matKhau: { type: String, required: true }, // Mật khẩu sẽ bị băm nát ra ở Controller
    hoTen: { type: String, required: true },
    
   
    role: { 
        type: String, 
        enum: ['KHACH_HANG', 'LE_TAN', 'ADMIN'], 
        default: 'KHACH_HANG' 
    },
    
    trangThai: { 
        type: String, 
        enum: ['HOAT_DONG', 'KHOA'], 
        default: 'HOAT_DONG' 
    },
    sdt: { type: String, default: '' },
    ngaySinh: { type: String, default: '' },
    diaChi: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);