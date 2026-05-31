const Service = require('../models/Service');

// 1. Lấy danh sách toàn bộ dịch vụ
exports.getAllServices = async (req, res) => {
    try {
        const services = await Service.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: services });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi tải dịch vụ', error: error.message });
    }
};

// 2. Thêm dịch vụ mới
exports.createService = async (req, res) => {
    try {
        const newService = new Service(req.body);
        await newService.save();
        res.status(201).json({ success: true, message: 'Tạo dịch vụ thành công!', data: newService });
    } catch (error) {
        if (error.code === 11000) return res.status(400).json({ success: false, message: 'Mã dịch vụ này đã tồn tại!' });
        res.status(500).json({ success: false, message: 'Lỗi tạo dịch vụ', error: error.message });
    }
};

// 3. Cập nhật dịch vụ
exports.updateService = async (req, res) => {
    try {
        const updatedService = await Service.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updatedService) return res.status(404).json({ success: false, message: 'Không tìm thấy dịch vụ!' });
        res.status(200).json({ success: true, message: 'Cập nhật thành công!', data: updatedService });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi cập nhật', error: error.message });
    }
};

// 4. Xóa dịch vụ
exports.deleteService = async (req, res) => {
    try {
        const deletedService = await Service.findByIdAndDelete(req.params.id);
        if (!deletedService) return res.status(404).json({ success: false, message: 'Không tìm thấy dịch vụ!' });
        res.status(200).json({ success: true, message: 'Xóa dịch vụ thành công!' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi xóa dịch vụ', error: error.message });
    }
};