const Room = require('../models/Room');
const Booking = require('../models/Booking');

const OCCUPIED_BOOKING_STATUSES = [
    'DA_XAC_NHAN',
    'DANG_LUU_TRU',
    'CHO_XAC_NHAN_HUY',
    'DANG_XU_LY_HOAN_TIEN'
];

function isValidDateRange(checkIn, checkOut) {
    const userIn = new Date(checkIn);
    const userOut = new Date(checkOut);

    return !Number.isNaN(userIn.getTime())
        && !Number.isNaN(userOut.getTime())
        && userIn < userOut;
}

function buildRoomFilter(query) {
    const filter = {
        trangThai: { $ne: 'DANG_SUA_CHUA' }
    };

    if (query.loaiPhong) {
        filter['loaiPhong.tenLoai'] = {
            $regex: query.loaiPhong,
            $options: 'i'
        };
    }

    const minPrice = Number(query.minPrice);
    const maxPrice = Number(query.maxPrice);

    if (!Number.isNaN(minPrice) || !Number.isNaN(maxPrice)) {
        filter['loaiPhong.gia'] = {};

        if (!Number.isNaN(minPrice)) {
            filter['loaiPhong.gia'].$gte = minPrice;
        }

        if (!Number.isNaN(maxPrice)) {
            filter['loaiPhong.gia'].$lte = maxPrice;
        }
    }

    const soKhach = Number(query.soKhach);

    if (!Number.isNaN(soKhach) && soKhach > 0) {
        filter['loaiPhong.sucChua'] = {
            $gte: soKhach
        };
    }

    if (query.tienIch) {
        const amenities = String(query.tienIch)
            .split(',')
            .map(item => item.trim())
            .filter(Boolean);

        if (amenities.length > 0) {
            filter.tienIch = {
                $all: amenities
            };
        }
    }

    return filter;
}

exports.createRoom = async (req, res) => {
    try {
        if (Array.isArray(req.body)) {
            const rooms = await Room.insertMany(req.body);

            return res.status(201).json({
                success: true,
                message: 'Thêm danh sách phòng thành công!',
                count: rooms.length,
                data: rooms
            });
        }

        const newRoom = new Room(req.body);
        await newRoom.save();

        return res.status(201).json({
            success: true,
            message: 'Thêm phòng thành công!',
            data: newRoom
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'Có mã phòng đã tồn tại trong hệ thống, vui lòng kiểm tra lại!'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.getAllRooms = async (req, res) => {
    try {
        const rooms = await Room.find().sort({ maPhong: 1 });

        res.status(200).json({
            success: true,
            count: rooms.length,
            data: rooms
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.getAvailableRooms = async (req, res) => {
    try {
        const { checkIn, checkOut, sortBy } = req.query;
        const roomFilter = buildRoomFilter(req.query);

        if (!checkIn && !checkOut) {
            const rooms = await Room.find(roomFilter).sort({ maPhong: 1 });

            return res.status(200).json({
                success: true,
                count: rooms.length,
                data: rooms
            });
        }

        if (!isValidDateRange(checkIn, checkOut)) {
            return res.status(400).json({
                success: false,
                message: 'Ngày nhận phòng và ngày trả phòng không hợp lệ!'
            });
        }

        const userIn = new Date(checkIn);
        const userOut = new Date(checkOut);

        const conflictedBookings = await Booking.find({
            trangThaiBooking: {
                $in: OCCUPIED_BOOKING_STATUSES
            },
            $and: [
                { ngayNhanPhong: { $lt: userOut } },
                { ngayTraPhong: { $gt: userIn } }
            ]
        }).select('phongId');

        const occupiedRoomIds = conflictedBookings.map(booking => booking.phongId);

        let sortOption = {
            maPhong: 1
        };

        if (sortBy === 'price_asc') {
            sortOption = {
                'loaiPhong.gia': 1,
                maPhong: 1
            };
        }

        if (sortBy === 'price_desc') {
            sortOption = {
                'loaiPhong.gia': -1,
                maPhong: 1
            };
        }

        const availableRooms = await Room.find({
            ...roomFilter,
            _id: {
                $nin: occupiedRoomIds
            }
        }).sort(sortOption);

        return res.status(200).json({
            success: true,
            count: availableRooms.length,
            data: availableRooms
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Lỗi thuật toán quét phòng!',
            error: error.message
        });
    }
};

exports.getRoomByMaPhong = async (req, res) => {
    try {
        const room = await Room.findOne({
            maPhong: req.params.maPhong
        });

        if (!room) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy mã phòng này!'
            });
        }

        res.status(200).json({
            success: true,
            data: room
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.updateRoomByMaPhong = async (req, res) => {
    try {
        const room = await Room.findOneAndUpdate(
            { maPhong: req.params.maPhong },
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!room) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy mã phòng để cập nhật!'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Cập nhật phòng thành công!',
            data: room
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};