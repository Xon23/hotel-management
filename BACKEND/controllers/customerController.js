const Customer = require('../models/Customer');
const { hashValue } = require('../utils/crypto');

exports.getAllCustomers = async (req, res) => {
    try {
        const customers = await Customer.find().sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            data: customers
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Lỗi lấy danh sách khách hàng',
            error: error.message
        });
    }
};

exports.getMyCustomer = async (req, res) => {
    try {
        const taiKhoanId = req.user.id;

        const customer = await Customer.findOne({ taiKhoanId });

        if (!customer) {
            return res.status(200).json({
                success: true,
                data: null,
                message: 'Tài khoản này chưa có hồ sơ khách hàng'
            });
        }

        return res.status(200).json({
            success: true,
            data: customer
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Lỗi lấy hồ sơ khách hàng hiện tại',
            error: error.message
        });
    }
};

exports.createCustomer = async (req, res) => {
    try {
        const { hoTen, sdt, cccd, email, diaChi } = req.body;

        if (!hoTen || !sdt || !cccd) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập họ tên, số điện thoại và CCCD!'
            });
        }

        const existingCust = await Customer.findOne({
            cccdHash: hashValue(cccd)
        });

        if (existingCust) {
            return res.status(400).json({
                success: false,
                message: 'Khách hàng với số CCCD này đã tồn tại!'
            });
        }

        const newCustomer = new Customer({
            taiKhoanId: req.user?.id,
            hoTen,
            sdt,
            cccd,
            email,
            diaChi,
            cccdHash: hashValue(cccd),
            sdtHash: hashValue(sdt)
        });

        await newCustomer.save();

        res.status(201).json({
            success: true,
            message: 'Tạo hồ sơ khách hàng thành công!',
            data: newCustomer
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Lỗi tạo khách hàng',
            error: error.message
        });
    }
};

exports.updateCustomer = async (req, res) => {
    try {
        const updateData = { ...req.body };

        if (updateData.cccd) {
            const duplicate = await Customer.findOne({
                _id: { $ne: req.params.id },
                cccdHash: hashValue(updateData.cccd)
            });

            if (duplicate) {
                return res.status(400).json({
                    success: false,
                    message: 'Khách hàng với số CCCD này đã tồn tại!'
                });
            }

            updateData.cccdHash = hashValue(updateData.cccd);
        }

        if (updateData.sdt) {
            updateData.sdtHash = hashValue(updateData.sdt);
        }

        const updatedCustomer = await Customer.findByIdAndUpdate(
            req.params.id,
            updateData,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedCustomer) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy hồ sơ!'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Cập nhật thành công!',
            data: updatedCustomer
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Lỗi cập nhật hồ sơ',
            error: error.message
        });
    }
};