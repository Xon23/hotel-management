const Support = require('../models/Support');

exports.createRequest = async (req, res) => {
    try {
        const { soPhong, loaiYeuCau, noiDung, trangThai } = req.body;

        if (!soPhong || !loaiYeuCau) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập số phòng và loại yêu cầu!'
            });
        }

        const request = new Support({
            soPhong,
            loaiYeuCau,
            noiDung: noiDung || '',
            trangThai: trangThai || 'CHO_XU_LY',
            nguoiGuiId: req.user?.id
        });

        await request.save();

        if (global.io) {
            global.io.emit('admin_support_request', {
                requestId: request._id,
                soPhong: request.soPhong,
                loaiYeuCau: request.loaiYeuCau,
                createdAt: request.createdAt
            });
        }

        return res.status(201).json({
            success: true,
            message: 'Gửi yêu cầu hỗ trợ thành công!',
            data: request
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Lỗi gửi yêu cầu hỗ trợ',
            error: error.message
        });
    }
};

exports.getAllRequests = async (req, res) => {
    try {
        const requests = await Support.find()
            .populate('nguoiGuiId', 'hoTen email role')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            data: requests
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Lỗi tải danh sách yêu cầu hỗ trợ',
            error: error.message
        });
    }
};

exports.updateRequest = async (req, res) => {
    try {
        const request = await Support.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!request) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy yêu cầu hỗ trợ!'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Cập nhật yêu cầu hỗ trợ thành công!',
            data: request
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Lỗi cập nhật yêu cầu hỗ trợ',
            error: error.message
        });
    }
};
