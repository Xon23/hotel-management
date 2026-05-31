const mongoose = require('mongoose');

const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Customer = require('../models/Customer');
const Promotion = require('../models/Promotion');
const Service = require('../models/Service');
const sendMail = require('../utils/sendMail');

const ACTIVE_BOOKING_STATUSES = [
    'CHO_XAC_NHAN',
    'DA_XAC_NHAN',
    'DANG_LUU_TRU',
    'CHO_XAC_NHAN_HUY',
    'DANG_XU_LY_HOAN_TIEN'
];

const CANNOT_CANCEL_STATUSES = [
    'DA_HUY',
    'DA_TRA_PHONG',
    'DANG_LUU_TRU',
    'DANG_XU_LY_HOAN_TIEN',
    'CHO_XAC_NHAN_HUY'
];

function parseDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function calculateNights(checkInDate, checkOutDate) {
    const diffMs = checkOutDate.getTime() - checkInDate.getTime();

    if (diffMs <= 0) {
        return 0;
    }

    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function getRoomPrice(room) {
    return Number(
        room?.loaiPhong?.gia ||
        room?.loaiPhong?.giaPhong ||
        room?.giaPhong ||
        room?.gia ||
        0
    );
}

async function generateUniqueBookingCode() {
    let code = '';
    let isExisting = true;

    while (isExisting) {
        code = 'BK-' + Math.floor(100000 + Math.random() * 900000);
        isExisting = await Booking.exists({ maBooking: code });
    }

    return code;
}

async function findBookingByParam(maBooking) {
    let booking = await Booking.findOne({ maBooking });

    if (!booking && mongoose.Types.ObjectId.isValid(maBooking)) {
        booking = await Booking.findById(maBooking);
    }

    return booking;
}

function buildCancelInfo(oldInfo, body, extra = {}) {
    const currentInfo = oldInfo && typeof oldInfo.toObject === 'function'
        ? oldInfo.toObject()
        : oldInfo || {};

    return {
        ...currentInfo,

        lyDo:
            body.lyDo ||
            body.lyDoHuy ||
            body.reason ||
            currentInfo.lyDo ||
            '',

        nganHangHoanTien:
            body.nganHangHoanTien ||
            body.nganHang ||
            body.bankName ||
            currentInfo.nganHangHoanTien ||
            '',

        stkHoanTien:
            body.stkHoanTien ||
            body.soTaiKhoan ||
            body.bankAccount ||
            currentInfo.stkHoanTien ||
            '',

        chuTaiKhoan:
            body.chuTaiKhoan ||
            body.tenChuTaiKhoan ||
            body.accountName ||
            currentInfo.chuTaiKhoan ||
            '',

        emailXacNhan:
            body.emailXacNhan ||
            body.email ||
            currentInfo.emailXacNhan ||
            '',
        
        maGiaoDichHoanTien:
            body.maGiaoDichHoanTien ||
            body.transactionCode ||
            currentInfo.maGiaoDichHoanTien ||
            '',


        ghiChuKeToan:
            body.ghiChuKeToan ||
            body.ghiChu ||
            body.note ||
            currentInfo.ghiChuKeToan ||
            '',

        ...extra
    };
}

function calculateRefundInfo(booking) {
    const now = new Date();
    const checkInDate = new Date(booking.ngayNhanPhong);

    const soGioTruocCheckIn = Math.floor(
        (checkInDate.getTime() - now.getTime()) / (1000 * 60 * 60)
    );

    const mocHoanTienTheoGio = Number(process.env.REFUND_FREE_BEFORE_HOURS || 24);
    const tyLeHoanSauMoc = Number(process.env.REFUND_RATE_AFTER_24H || 50);

    const tongTienGocSauGiam = Number(booking.thanhToan?.tongTienPhaiTra || 0);

    let soTienDaThanhToan = Number(booking.thanhToan?.soTienDaThanhToan || 0);

    if (!soTienDaThanhToan) {
        if (booking.thanhToan?.trangThaiThanhToan === 'DA_THANH_TOAN') {
            soTienDaThanhToan = tongTienGocSauGiam;
        }
    }

    let tyLeHoan = 0;
    let soTienHoan = 0;

    if (soGioTruocCheckIn >= mocHoanTienTheoGio) {
        tyLeHoan = 100;
        soTienHoan = soTienDaThanhToan;
    } else if (soGioTruocCheckIn > 0) {
        tyLeHoan = tyLeHoanSauMoc;

        const soTienDuocHoanTheoDonGoc = Math.round(
            (tongTienGocSauGiam * tyLeHoan) / 100
        );

        soTienHoan = Math.min(
            soTienDaThanhToan,
            soTienDuocHoanTheoDonGoc
        );
    } else {
        tyLeHoan = 0;
        soTienHoan = 0;
    }

    const phiHuy = Math.max(soTienDaThanhToan - soTienHoan, 0);

    return {
        soGioTruocCheckIn,
        mocHoanTienTheoGio,
        tyLeHoan,
        tongTienGocSauGiam,
        soTienDaThanhToan,
        soTienHoan,
        phiHuy
    };
}
async function buildServiceLines(rawServices = []) {
    if (!Array.isArray(rawServices) || rawServices.length === 0) {
        return {
            serviceLines: [],
            totalServiceAmount: 0
        };
    }

    const serviceLines = [];
    let totalServiceAmount = 0;

    for (const item of rawServices) {
        const rawServiceId = item.dichVuId || item.maDichVu || item.serviceId;
        const soLuong = Number(item.soLuong || item.quantity || 1);

        if (!rawServiceId || Number.isNaN(soLuong) || soLuong <= 0) {
            continue;
        }

        let service = null;

        if (mongoose.Types.ObjectId.isValid(rawServiceId)) {
            service = await Service.findById(rawServiceId);
        }

        if (!service) {
            service = await Service.findOne({ maDichVu: rawServiceId });
        }

        if (!service) {
            continue;
        }

        const donGia = Number(service.giaDichVu || service.gia || 0);
        const thanhTien = donGia * soLuong;

        serviceLines.push({
            dichVuId: service._id,
            tenDichVuSnapshot: service.tenDichVu || '',
            donGia,
            soLuong,
            thanhTien,
            ngayGoi: new Date()
        });

        totalServiceAmount += thanhTien;
    }

    return {
        serviceLines,
        totalServiceAmount
    };
}

async function findRoomByCode(maPhong) {
    return Room.findOne({ maPhong });
}

async function hasBookingOverlap({ phongId, checkInDate, checkOutDate, excludeBookingId = null }) {
    const query = {
        phongId,
        trangThaiBooking: { $in: ACTIVE_BOOKING_STATUSES },
        ngayNhanPhong: { $lt: checkOutDate },
        ngayTraPhong: { $gt: checkInDate }
    };

    if (excludeBookingId) {
        query._id = { $ne: excludeBookingId };
    }

    return Booking.findOne(query);
}

// =======================
// CREATE BOOKING
// =======================

exports.createBooking = async (req, res) => {
    try {
        const {
            maPhong,
            ngayNhanPhong,
            ngayTraPhong,
            soKhach,
            phuongThucThanhToan,
            phuongThuc,
            hinhThucThanhToan,
            tyLeThanhToanTruoc,
            hoTen,
            email,
            diaChi,
            cccd,
            sdt,
            maGiamGiaDaDung,
            maKhuyenMaiApDung,
            dichVuSuDung,
            dichVuDaChon,
            services
        } = req.body;

        const taiKhoanId = req.user?.id || req.body.taiKhoanId;

        if (!taiKhoanId) {
            return res.status(401).json({
                success: false,
                message: 'Vui lòng đăng nhập trước khi đặt phòng!'
            });
        }

        if (!maPhong || !ngayNhanPhong || !ngayTraPhong || !soKhach) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đủ mã phòng, ngày nhận phòng, ngày trả phòng và số khách!'
            });
        }

        const checkInDate = parseDate(ngayNhanPhong);
        const checkOutDate = parseDate(ngayTraPhong);

        if (!checkInDate || !checkOutDate) {
            return res.status(400).json({
                success: false,
                message: 'Ngày nhận phòng hoặc ngày trả phòng không hợp lệ!'
            });
        }

        const soDem = calculateNights(checkInDate, checkOutDate);

        if (soDem <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Ngày trả phòng phải sau ngày nhận phòng!'
            });
        }

        let customer = await Customer.findOne({ taiKhoanId });

        if (!customer) {
            if (!hoTen || !cccd || !sdt) {
                return res.status(400).json({
                    success: false,
                    message: 'Vui lòng cung cấp đủ họ tên, CCCD và số điện thoại!'
                });
            }

            customer = new Customer({
                taiKhoanId,
                hoTen,
                email,
                diaChi,
                cccd,
                sdt
            });

            await customer.save();
        } else {
            let isUpdated = false;

            if (hoTen && customer.hoTen !== hoTen) {
                customer.hoTen = hoTen;
                isUpdated = true;
            }

            if (email && customer.email !== email) {
                customer.email = email;
                isUpdated = true;
            }

            if (cccd && customer.cccd !== cccd) {
                customer.cccd = cccd;
                isUpdated = true;
            }

            if (sdt && customer.sdt !== sdt) {
                customer.sdt = sdt;
                isUpdated = true;
            }

            if (diaChi && customer.diaChi !== diaChi) {
                customer.diaChi = diaChi;
                isUpdated = true;
            }

            if (isUpdated) {
                await customer.save();
            }
        }

        const room = await findRoomByCode(maPhong);

        if (!room) {
            return res.status(404).json({
                success: false,
                message: 'Phòng không tồn tại!'
            });
        }

        if (room.trangThai === 'DANG_SUA_CHUA') {
            return res.status(409).json({
                success: false,
                message: 'Phòng này đang bảo trì!'
            });
        }

        const overlapBooking = await hasBookingOverlap({
            phongId: room._id,
            checkInDate,
            checkOutDate
        });

        if (overlapBooking) {
            return res.status(409).json({
                success: false,
                message: 'Rất tiếc! Phòng này đã có khách khác đặt trong khoảng thời gian bạn chọn. Vui lòng chọn ngày khác.',
                conflictBooking: {
                    maBooking: overlapBooking.maBooking,
                    ngayNhanPhong: overlapBooking.ngayNhanPhong,
                    ngayTraPhong: overlapBooking.ngayTraPhong
                }
            });
        }

        const giaPhong = getRoomPrice(room);

        if (!giaPhong || giaPhong <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Phòng này chưa có giá hợp lệ, vui lòng kiểm tra loại phòng!'
            });
        }

        const tongTienPhong = soDem * giaPhong;

        const rawServices = dichVuSuDung || dichVuDaChon || services || [];
        const { serviceLines, totalServiceAmount } = await buildServiceLines(rawServices);

        let tienGiamGia = 0;
        let promoCodeApplied = null;

        const promoCode = maGiamGiaDaDung || maKhuyenMaiApDung;

        if (promoCode) {
            const promo = await Promotion.findOne({
                maKhuyenMai: promoCode,
                trangThai: 'DANG_CHAY'
            });

            const now = new Date();

            if (
                promo &&
                now >= new Date(promo.ngayBatDau) &&
                now <= new Date(promo.ngayKetThuc) &&
                Number(promo.soLuongDaDung || 0) < Number(promo.soLuongBanDau || 0)
            ) {
                promoCodeApplied = promo.maKhuyenMai;

                const tongTienTruocGiam = tongTienPhong + totalServiceAmount;

            if (promo.loaiGiamGia === 'PHAN_TRAM') {
                tienGiamGia = Math.round(
                    (tongTienTruocGiam * Number(promo.giaTriGiam || 0)) / 100
                );
            } else {
                tienGiamGia = Number(promo.giaTriGiam || 0);
            }

            if (tienGiamGia > tongTienTruocGiam) {
                tienGiamGia = tongTienTruocGiam;
            }

            const tongTienPhaiTra = Math.max(
                tongTienTruocGiam - tienGiamGia,
                0
            );

                if (tienGiamGia > tongTienPhong + totalServiceAmount) {
                    tienGiamGia = tongTienPhong + totalServiceAmount;
                }

                promo.soLuongDaDung = Number(promo.soLuongDaDung || 0) + 1;
                await promo.save();
            }
        }

        const tongTienTruocGiam = tongTienPhong + totalServiceAmount;

        const tongTienPhaiTra = Math.max(
            tongTienTruocGiam - tienGiamGia,
            0
        );

        const normalizedPaymentPlan =
            hinhThucThanhToan === 'DAT_COC_60'
                ? 'DAT_COC_60'
                : 'THANH_TOAN_TOAN_BO';

        const normalizedPaymentRate =
            normalizedPaymentPlan === 'DAT_COC_60'
                ? 60
                : 100;

        const soTienDaThanhToan = Math.round(
            (tongTienPhaiTra * normalizedPaymentRate) / 100
        );

        const soTienConLai = Math.max(
            tongTienPhaiTra - soTienDaThanhToan,
            0
        );

        const trangThaiThanhToan =
            normalizedPaymentPlan === 'DAT_COC_60'
                ? 'THANH_TOAN_MOT_PHAN'
                : 'DA_THANH_TOAN';

        const maBookingMoi = await generateUniqueBookingCode();
        const newBooking = new Booking({
            maBooking: maBookingMoi,
            khachHangId: customer._id,
            phongId: room._id,
            ngayNhanPhong: checkInDate,
            ngayTraPhong: checkOutDate,
            soKhach: Number(soKhach),
            maKhuyenMaiApDung: promoCodeApplied,
            tienGiamGia,
            dichVuSuDung: serviceLines,
           thanhToan: {
                tongTienPhong,
                tongTienDichVu: totalServiceAmount,
                tongTienTruocGiam,
                tongTienPhaiTra,

                hinhThucThanhToan: normalizedPaymentPlan,
                tyLeThanhToanTruoc: normalizedPaymentRate,
                soTienDaThanhToan,
                soTienConLai,

                phuongThuc: phuongThucThanhToan || phuongThuc || 'TIEN_MAT',
                trangThaiThanhToan,
                ngayThanhToan: new Date()
            },
            trangThaiBooking: 'DA_XAC_NHAN'
        });

        await newBooking.save();

        if (global.io) {
            global.io.emit('admin_new_booking', {
                maBooking: newBooking.maBooking,
                khachHang: customer.hoTen
            });
        }

        await sendMail(
            customer.email,
            'Đặt phòng thành công - The Imperial Hanoi Hotel',
            `
            <div style="
                background:#f4f4f4;
                padding:40px 20px;
                font-family:Arial,sans-serif;
            ">

                <div style="
                    max-width:700px;
                    margin:auto;
                    background:white;
                    border-radius:16px;
                    overflow:hidden;
                    box-shadow:0 5px 20px rgba(0,0,0,0.1);
                ">

                    <div style="
                        background:#111827;
                        color:white;
                        padding:30px;
                        text-align:center;
                    ">
                        <h1 style="margin:0;">
                            The Imperial Hanoi Hotel
                        </h1>

                        <p style="
                            margin-top:10px;
                            color:#d1d5db;
                        ">
                            Xác nhận đặt phòng thành công
                        </p>
                    </div>

                    <div style="padding:35px;">

                        <div style="
                            background:#ecfdf5;
                            color:#065f46;
                            padding:16px;
                            border-radius:10px;
                            font-size:18px;
                            font-weight:bold;
                            margin-bottom:25px;
                        ">
                            ✔ Đặt phòng thành công
                        </div>

                        <h2 style="
                            margin-top:0;
                            color:#111827;
                        ">
                            Xin chào ${customer.hoTen},
                        </h2>

                        <p style="
                            color:#4b5563;
                            line-height:1.7;
                        ">
                            Cảm ơn bạn đã lựa chọn 
                            <b>The Imperial Hanoi Hotel</b>.
                            Dưới đây là thông tin đặt phòng của bạn.
                        </p>

                        <div style="
                            margin-top:30px;
                            border:1px solid #e5e7eb;
                            border-radius:12px;
                            overflow:hidden;
                        ">

                            <div style="
                                background:#f9fafb;
                                padding:15px 20px;
                                font-weight:bold;
                                font-size:18px;
                            ">
                                Thông tin booking
                            </div>

                            <div style="padding:20px;">

                                <table style="
                                    width:100%;
                                    border-collapse:collapse;
                                ">

                                    <tr>
                                        <td style="padding:10px 0;">
                                            Mã booking
                                        </td>

                                        <td style="
                                            text-align:right;
                                            font-weight:bold;
                                        ">
                                            ${newBooking.maBooking}
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style="padding:10px 0;">
                                            Phòng
                                        </td>

                                        <td style="text-align:right;">
                                            ${room.maPhong}
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style="padding:10px 0;">
                                            Ngày nhận phòng
                                        </td>

                                        <td style="text-align:right;">
                                            ${checkInDate.toLocaleDateString('vi-VN')}
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style="padding:10px 0;">
                                            Ngày trả phòng
                                        </td>

                                        <td style="text-align:right;">
                                            ${checkOutDate.toLocaleDateString('vi-VN')}
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style="padding:10px 0;">
                                            Số đêm
                                        </td>

                                        <td style="text-align:right;">
                                            ${soDem}
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style="padding:10px 0;">
                                            Số khách
                                        </td>

                                        <td style="text-align:right;">
                                            ${soKhach}
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style="padding:10px 0;">
                                            Thanh toán
                                        </td>

                                        <td style="
                                            text-align:right;
                                            color:green;
                                            font-weight:bold;
                                        ">
                                            Đã thanh toán
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style="
                                            padding-top:20px;
                                            font-size:20px;
                                            font-weight:bold;
                                        ">
                                            Tổng tiền
                                        </td>

                                        <td style="
                                            text-align:right;
                                            padding-top:20px;
                                            color:#dc2626;
                                            font-size:22px;
                                            font-weight:bold;
                                        ">
                                            ${tongTienPhaiTra.toLocaleString('vi-VN')} VNĐ
                                        </td>
                                    </tr>

                                </table>

                            </div>

                        </div>

                        <div style="
                            margin-top:30px;
                            background:#f9fafb;
                            padding:20px;
                            border-radius:12px;
                            color:#374151;
                            line-height:1.7;
                        ">
                            <b>Lưu ý:</b><br>

                            • Check-in sau 14:00<br>
                            • Check-out trước 12:00<br>
                            • Vui lòng mang CCCD/Passport khi nhận phòng
                        </div>

                        <div style="
                            margin-top:35px;
                            text-align:center;
                        ">
                            <a 
                                href="http://localhost:5173"
                                style="
                                    background:#111827;
                                    color:white;
                                    padding:14px 28px;
                                    text-decoration:none;
                                    border-radius:10px;
                                    display:inline-block;
                                    font-weight:bold;
                                "
                            >
                                Truy cập website
                            </a>
                        </div>

                    </div>

                    <div style="
                        background:#111827;
                        color:#d1d5db;
                        text-align:center;
                        padding:20px;
                        font-size:14px;
                    ">
                        © 2026 The Imperial Hanoi Hotel
                    </div>

                </div>

            </div>
            `
        );

        return res.status(201).json({
            success: true,
            message: 'Đặt phòng thành công!',
            maBooking: newBooking.maBooking,
            data: newBooking
        });

    } catch (error) {
        console.error('LỖI ĐẶT PHÒNG:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi hệ thống đặt phòng',
            error: error.message
        });
    }
};

// =======================
// BOOKED RANGES FOR CALENDAR
// =======================

exports.getBookedRangesByRoom = async (req, res) => {
    try {
        const { maPhong } = req.params;
        const { from, to } = req.query;

        const room = await Room.findOne({ maPhong });

        if (!room) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy phòng!'
            });
        }

        const startDate = from ? parseDate(from) : new Date();
        const endDate = to
            ? parseDate(to)
            : new Date(new Date().setMonth(new Date().getMonth() + 6));

        if (!startDate || !endDate) {
            return res.status(400).json({
                success: false,
                message: 'Khoảng ngày truy vấn không hợp lệ!'
            });
        }

        const bookings = await Booking.find({
            phongId: room._id,
            trangThaiBooking: { $in: ACTIVE_BOOKING_STATUSES },
            ngayNhanPhong: { $lt: endDate },
            ngayTraPhong: { $gt: startDate }
        })
            .select('maBooking ngayNhanPhong ngayTraPhong trangThaiBooking')
            .sort({ ngayNhanPhong: 1 })
            .lean();

        return res.status(200).json({
            success: true,
            data: bookings.map((booking) => ({
                maBooking: booking.maBooking,
                start: booking.ngayNhanPhong,
                end: booking.ngayTraPhong,
                status: booking.trangThaiBooking
            }))
        });

    } catch (error) {
        console.error('getBookedRangesByRoom error:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi lấy lịch đã đặt của phòng',
            error: error.message
        });
    }
};

// =======================
// ADD SERVICE
// =======================

exports.addServiceToBooking = async (req, res) => {
    try {
        const { maDichVu, dichVuId, soLuong } = req.body;
        const { maBooking } = req.params;

        const booking = await findBookingByParam(maBooking);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy mã booking này!'
            });
        }

        if (['DA_TRA_PHONG', 'DA_HUY'].includes(booking.trangThaiBooking)) {
            return res.status(400).json({
                success: false,
                message: 'Booking đã trả phòng hoặc đã hủy, không thể thêm dịch vụ!'
            });
        }

        const rawServiceId = maDichVu || dichVuId;
        const quantity = Number(soLuong || 1);

        if (!rawServiceId || Number.isNaN(quantity) || quantity <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng chọn dịch vụ và số lượng hợp lệ!'
            });
        }

        let service = null;

        if (mongoose.Types.ObjectId.isValid(rawServiceId)) {
            service = await Service.findById(rawServiceId);
        }

        if (!service) {
            service = await Service.findOne({ maDichVu: rawServiceId });
        }

        if (!service) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy mã dịch vụ này!'
            });
        }

        const donGia = Number(service.giaDichVu || service.gia || 0);
        const thanhTien = donGia * quantity;

        booking.dichVuSuDung.push({
            dichVuId: service._id,
            tenDichVuSnapshot: service.tenDichVu || '',
            donGia,
            soLuong: quantity,
            thanhTien,
            ngayGoi: new Date()
        });

        booking.thanhToan.tongTienDichVu = Number(booking.thanhToan.tongTienDichVu || 0) + thanhTien;
        booking.thanhToan.tongTienPhaiTra = Number(booking.thanhToan.tongTienPhaiTra || 0) + thanhTien;

        await booking.save();

        return res.status(200).json({
            success: true,
            message: `Đã thêm ${quantity} ${service.tenDichVu || 'dịch vụ'} vào booking thành công!`,
            data: booking,
            tongTienHienTai: booking.thanhToan.tongTienPhaiTra
        });

    } catch (error) {
        console.error('addServiceToBooking error:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi thêm dịch vụ',
            error: error.message
        });
    }
};

// =======================
// INVOICE
// =======================

exports.getInvoiceDetails = async (req, res) => {
    try {
        const booking = await Booking.findOne({ maBooking: req.params.maBooking })
            .populate('khachHangId', 'hoTen email sdt cccd diaChi')
            .populate({
                path: 'phongId',
                select: 'maPhong loaiPhong hinhAnh'
            })
            .populate('dichVuSuDung.dichVuId', 'maDichVu tenDichVu giaDichVu donViTinh');

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy hóa đơn này!'
            });
        }

        return res.status(200).json({
            success: true,
            data: booking
        });

    } catch (error) {
        console.error('getInvoiceDetails error:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi truy xuất hóa đơn',
            error: error.message
        });
    }
};

// =======================
// ADMIN GET ALL
// =======================

exports.getAllBookings = async (req, res) => {
    try {
        const bookings = await Booking.find()
            .populate('khachHangId', 'hoTen email sdt cccd diaChi')
            .populate({
                path: 'phongId',
                select: 'maPhong loaiPhong hinhAnh'
            })
            .populate('dichVuSuDung.dichVuId', 'tenDichVu maDichVu giaDichVu')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            data: bookings
        });

    } catch (error) {
        console.error('getAllBookings error:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi lấy danh sách booking',
            error: error.message
        });
    }
};

// =======================
// UPDATE BOOKING
// =======================

exports.updateBooking = async (req, res) => {
    try {
        const {
            trangThaiBooking,
            thuTaiQuay,
            phuThuCheckoutMuon,
            ghiChuLeTan
        } = req.body;

        const { maBooking } = req.params;

        if (!trangThaiBooking) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp trạng thái booking cần cập nhật!'
            });
        }

        if (['CHO_XAC_NHAN_HUY', 'DANG_XU_LY_HOAN_TIEN', 'DA_HUY'].includes(trangThaiBooking)) {
            return res.status(400).json({
                success: false,
                message: 'Không cập nhật trạng thái hủy bằng API này. Vui lòng dùng workflow hủy và hoàn tiền.'
            });
        }

        const booking = await findBookingByParam(maBooking);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy đơn!'
            });
        }

        if (!booking.thanhToan) {
            booking.thanhToan = {};
        }

        if (!Array.isArray(booking.thanhToan.lichSuThuTaiQuay)) {
            booking.thanhToan.lichSuThuTaiQuay = [];
        }

        const applyDeskPayment = (loaiThuMacDinh) => {
            const soTienThu = Number(thuTaiQuay?.soTien || 0);

            if (Number.isNaN(soTienThu) || soTienThu < 0) {
                throw new Error('Số tiền thu tại quầy không hợp lệ');
            }

            if (soTienThu <= 0) {
                return;
            }

            const phuongThucThu =
                thuTaiQuay?.phuongThuc &&
                ['TIEN_MAT', 'CHUYEN_KHOAN', 'THE'].includes(thuTaiQuay.phuongThuc)
                    ? thuTaiQuay.phuongThuc
                    : 'TIEN_MAT';

            booking.thanhToan.lichSuThuTaiQuay.push({
                soTien: soTienThu,
                phuongThuc: phuongThucThu,
                loaiThu: thuTaiQuay?.loaiThu || loaiThuMacDinh,
                ghiChu: thuTaiQuay?.ghiChu || ghiChuLeTan || '',
                thoiGian: new Date(),
                nhanVienId: req.user?.id
            });

            booking.thanhToan.soTienDaThanhToan =
                Number(booking.thanhToan.soTienDaThanhToan || 0) + soTienThu;

            const tongPhaiTra = Number(booking.thanhToan.tongTienPhaiTra || 0);

            booking.thanhToan.soTienConLai = Math.max(
                tongPhaiTra - Number(booking.thanhToan.soTienDaThanhToan || 0),
                0
            );

            booking.thanhToan.phuongThuc = phuongThucThu;
            booking.thanhToan.ngayThanhToan = new Date();

            if (booking.thanhToan.soTienConLai <= 0) {
                booking.thanhToan.trangThaiThanhToan = 'DA_THANH_TOAN';
            } else if (booking.thanhToan.soTienDaThanhToan > 0) {
                booking.thanhToan.trangThaiThanhToan = 'THANH_TOAN_MOT_PHAN';
            } else {
                booking.thanhToan.trangThaiThanhToan = 'CHUA_THANH_TOAN';
            }
        };

        if (trangThaiBooking === 'DANG_LUU_TRU') {
            const tongPhaiTra = Number(booking.thanhToan.tongTienPhaiTra || 0);
            const daThanhToan = Number(booking.thanhToan.soTienDaThanhToan || 0);
            const conLaiTruocThu =
                booking.thanhToan.soTienConLai !== undefined
                    ? Number(booking.thanhToan.soTienConLai || 0)
                    : Math.max(tongPhaiTra - daThanhToan, 0);

            applyDeskPayment('THU_CON_LAI_CHECK_IN');

            const conLaiSauThu = Number(booking.thanhToan.soTienConLai || 0);

            if (conLaiTruocThu > 0 && conLaiSauThu > 0) {
                return res.status(400).json({
                    success: false,
                    message: `Khách còn thiếu ${conLaiSauThu.toLocaleString('vi-VN')}đ. Vui lòng thu đủ trước khi check-in.`
                });
            }

            await Room.findByIdAndUpdate(booking.phongId, {
                trangThai: 'DANG_THUE'
            });
        }

        if (trangThaiBooking === 'DA_TRA_PHONG') {
            const lateFee = Number(phuThuCheckoutMuon || 0);

            if (Number.isNaN(lateFee) || lateFee < 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Phụ thu checkout muộn không hợp lệ'
                });
            }

            if (lateFee > 0) {
                booking.thanhToan.tongPhuThu =
                    Number(booking.thanhToan.tongPhuThu || 0) + lateFee;

                booking.thanhToan.tongTienPhaiTra =
                    Number(booking.thanhToan.tongTienPhaiTra || 0) + lateFee;

                booking.thanhToan.soTienConLai =
                    Number(booking.thanhToan.soTienConLai || 0) + lateFee;
            }

            applyDeskPayment('THU_CHECK_OUT');

            const conLaiSauThu = Number(booking.thanhToan.soTienConLai || 0);

            if (conLaiSauThu > 0) {
                return res.status(400).json({
                    success: false,
                    message: `Khách còn thiếu ${conLaiSauThu.toLocaleString('vi-VN')}đ. Vui lòng thu đủ trước khi check-out.`
                });
            }

            await Room.findByIdAndUpdate(booking.phongId, {
                trangThai: 'TRONG'
            });

            booking.thanhToan.trangThaiThanhToan = 'DA_THANH_TOAN';

            if (!booking.thanhToan.ngayThanhToan) {
                booking.thanhToan.ngayThanhToan = new Date();
            }
        }

        booking.trangThaiBooking = trangThaiBooking;

        await booking.save();

        return res.status(200).json({
            success: true,
            message: 'Cập nhật trạng thái booking thành công',
            data: booking
        });

    } catch (error) {
        console.error('updateBooking error:', error);

        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi cập nhật server',
            error: error.message
        });
    }
};

// =======================
// MY BOOKINGS
// =======================

exports.getMyBookings = async (req, res) => {
    try {
        const taiKhoanId = req.user.id;

        const customer = await Customer.findOne({ taiKhoanId });

        if (!customer) {
            return res.status(200).json({
                success: true,
                data: []
            });
        }

        const bookings = await Booking.find({ khachHangId: customer._id })
            .populate({
                path: 'phongId',
                select: 'maPhong loaiPhong hinhAnh'
            })
            .populate('dichVuSuDung.dichVuId', 'tenDichVu maDichVu giaDichVu')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            data: bookings
        });

    } catch (error) {
        console.error('getMyBookings error:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi lấy lịch sử đặt phòng',
            error: error.message
        });
    }
};

// =======================
// CANCEL / REFUND WORKFLOW
// =======================

exports.getCancelRequests = async (req, res) => {
    try {
        const bookings = await Booking.find({
            trangThaiBooking: {
                $in: [
                    'CHO_XAC_NHAN_HUY',
                    'DANG_XU_LY_HOAN_TIEN',
                    'DA_HUY'
                ]
            },
            'thongTinHuy.trangThaiYeuCau': {
                $in: [
                    'CHO_XAC_NHAN',
                    'DANG_XU_LY',
                    'DA_HOAN_TAT',
                    'TU_CHOI'
                ]
            }
        })
            .populate('khachHangId', 'hoTen email sdt')
            .populate({
                path: 'phongId',
                select: 'maPhong loaiPhong hinhAnh'
            })
            .sort({
                updatedAt: -1,
                createdAt: -1
            });

        return res.status(200).json({
            success: true,
            message: 'Lấy danh sách yêu cầu hủy thành công',
            data: bookings
        });

    } catch (error) {
        console.error('getCancelRequests error:', error);

        return res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy danh sách yêu cầu hủy',
            error: error.message
        });
    }
};

exports.requestCancelBooking = async (req, res) => {
    try {
        const { maBooking } = req.params;

        const booking = await findBookingByParam(maBooking);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy đơn đặt phòng'
            });
        }

        if (CANNOT_CANCEL_STATUSES.includes(booking.trangThaiBooking)) {
            return res.status(400).json({
                success: false,
                message: 'Đơn này không thể gửi yêu cầu hủy ở trạng thái hiện tại'
            });
        }

        const refundInfo = calculateRefundInfo(booking);

        booking.trangThaiBooking = 'CHO_XAC_NHAN_HUY';

        booking.thongTinHuy = buildCancelInfo(booking.thongTinHuy, req.body, {
            ngayYeuCauHuy: new Date(),
            nguoiYeuCauHuy: req.user?.id,
            emailXacNhan: req.body.emailXacNhan || req.body.email || '',
            soGioTruocCheckIn: refundInfo.soGioTruocCheckIn,
            mocHoanTienTheoGio: refundInfo.mocHoanTienTheoGio,
            tyLeHoan: refundInfo.tyLeHoan,
            tongTienGocSauGiam: refundInfo.tongTienGocSauGiam,
            soTienDaThanhToan: refundInfo.soTienDaThanhToan,
            soTienHoan: refundInfo.soTienHoan,
            phiHuy: refundInfo.phiHuy,
            trangThaiYeuCau: 'CHO_XAC_NHAN',
            trangThaiHoanTien: refundInfo.soTienHoan > 0 ? 'CHUA_HOAN' : 'KHONG_HOAN'
        });

        await booking.save();

        if (global.io) {
            global.io.emit('admin_cancel_request', {
                maBooking: booking.maBooking,
                lyDo: booking.thongTinHuy?.lyDo || ''
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Gửi yêu cầu hủy phòng thành công',
            data: booking,
            refundInfo
        });

    } catch (error) {
        console.error('requestCancelBooking error:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi khi gửi yêu cầu hủy phòng',
            error: error.message
        });
    }
};

exports.markRefundProcessing = async (req, res) => {
    try {
        const { maBooking } = req.params;

        const booking = await findBookingByParam(maBooking);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy đơn đặt phòng'
            });
        }

        if (booking.trangThaiBooking !== 'CHO_XAC_NHAN_HUY') {
            return res.status(400).json({
                success: false,
                message: 'Chỉ có thể xử lý hoàn tiền với đơn đang chờ xác nhận hủy'
            });
        }

        booking.trangThaiBooking = 'DANG_XU_LY_HOAN_TIEN';

        booking.thongTinHuy = buildCancelInfo(booking.thongTinHuy, req.body, {
            ngayBatDauXuLy: new Date(),
            trangThaiYeuCau: 'DANG_XU_LY',
            trangThaiHoanTien: booking.thongTinHuy?.soTienHoan > 0 ? 'DANG_HOAN' : 'KHONG_HOAN'
        });

        await booking.save();

        return res.status(200).json({
            success: true,
            message: 'Đã chuyển sang trạng thái đang xử lý hoàn tiền',
            data: booking
        });

    } catch (error) {
        console.error('markRefundProcessing error:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi khi chuyển trạng thái xử lý hoàn tiền',
            error: error.message
        });
    }
};

exports.confirmRefund = async (req, res) => {
    try {
        const { maBooking } = req.params;

        const booking = await findBookingByParam(maBooking);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy đơn đặt phòng'
            });
        }

        if (!['CHO_XAC_NHAN_HUY', 'DANG_XU_LY_HOAN_TIEN'].includes(booking.trangThaiBooking)) {
        return res.status(400).json({
            success: false,
            message: 'Chỉ có thể xác nhận hoàn tiền với đơn đang chờ hủy hoặc đang xử lý hoàn tiền'
        });
}
        const soTienHoan = Number(
            req.body.soTienHoan ??
            booking.thongTinHuy?.soTienHoan ??
            0
        );

        booking.trangThaiBooking = 'DA_HUY';

        booking.thongTinHuy = buildCancelInfo(booking.thongTinHuy, req.body, {
            soTienHoan,
            ngayBatDauXuLy: booking.thongTinHuy?.ngayBatDauXuLy || new Date(),
            ngayHoanTien: new Date(),
            nguoiXacNhanHoanTien: req.user?.id,
            maGiaoDichHoanTien: req.body.maGiaoDichHoanTien || '',
            trangThaiYeuCau: 'DA_HOAN_TAT',
            trangThaiHoanTien: soTienHoan > 0 ? 'DA_HOAN' : 'KHONG_HOAN',
            ghiChuKeToan: req.body.ghiChuKeToan || req.body.note || ''
        });

        await booking.save();

        if (global.io) {
            global.io.emit('admin_notification', {
                type: 'BOOKING_CANCELLED',
                title: 'Đơn đã bị hủy',
                message: `Booking ${booking.maBooking} đã được hủy`,
                bookingCode: booking.maBooking,
                createdAt: new Date()
            });
        }

        const customer = await Customer.findById(booking.khachHangId);
        const room = await Room.findById(booking.phongId);
        const emailNhanThongBao =
            booking.thongTinHuy?.emailXacNhan ||
            customer?.email;

        if (customer?.email) {
            await sendMail(
                customer.email,
                'Xác nhận hủy phòng - The Imperial Hanoi Hotel',
                `
                <div style="
                    background:#f4f4f4;
                    padding:40px 20px;
                    font-family:Arial,sans-serif;
                ">

                    <div style="
                        max-width:700px;
                        margin:auto;
                        background:white;
                        border-radius:16px;
                        overflow:hidden;
                        box-shadow:0 5px 20px rgba(0,0,0,0.1);
                    ">

                        <div style="
                            background:#991b1b;
                            color:white;
                            padding:30px;
                            text-align:center;
                        ">
                            <h1 style="margin:0;">
                                The Imperial Hanoi Hotel
                            </h1>

                            <p style="
                                margin-top:10px;
                                color:#fecaca;
                            ">
                                Xác nhận hủy đặt phòng
                            </p>
                        </div>

                        <div style="padding:35px;">

                            <div style="
                                background:#fef2f2;
                                color:#991b1b;
                                padding:16px;
                                border-radius:10px;
                                font-size:18px;
                                font-weight:bold;
                                margin-bottom:25px;
                            ">
                                ✖ Đơn đặt phòng đã được hủy
                            </div>

                            <h2 style="
                                margin-top:0;
                                color:#111827;
                            ">
                                Xin chào ${customer.hoTen},
                            </h2>

                            <p style="
                                color:#4b5563;
                                line-height:1.7;
                            ">
                                Yêu cầu hủy phòng của bạn đã được xác nhận thành công.
                            </p>

                            <div style="
                                margin-top:30px;
                                border:1px solid #e5e7eb;
                                border-radius:12px;
                                overflow:hidden;
                            ">

                                <div style="
                                    background:#f9fafb;
                                    padding:15px 20px;
                                    font-weight:bold;
                                    font-size:18px;
                                ">
                                    Thông tin hủy booking
                                </div>

                                <div style="padding:20px;">

                                    <table style="
                                        width:100%;
                                        border-collapse:collapse;
                                    ">

                                        <tr>
                                            <td style="padding:10px 0;">
                                                Mã booking
                                            </td>

                                            <td style="
                                                text-align:right;
                                                font-weight:bold;
                                            ">
                                                ${booking.maBooking}
                                            </td>
                                        </tr>

                                        <tr>
                                            <td style="padding:10px 0;">
                                                Phòng
                                            </td>

                                            <td style="text-align:right;">
                                                ${room?.maPhong || ''}
                                            </td>
                                        </tr>

                                        <tr>
                                            <td style="padding:10px 0;">
                                                Ngày nhận phòng
                                            </td>

                                            <td style="text-align:right;">
                                                ${new Date(booking.ngayNhanPhong).toLocaleDateString('vi-VN')}
                                            </td>
                                        </tr>

                                        <tr>
                                            <td style="padding:10px 0;">
                                                Ngày trả phòng
                                            </td>

                                            <td style="text-align:right;">
                                                ${new Date(booking.ngayTraPhong).toLocaleDateString('vi-VN')}
                                            </td>
                                        </tr>

                                        <tr>
                                            <td style="padding:10px 0;">
                                                Trạng thái
                                            </td>

                                            <td style="
                                                text-align:right;
                                                color:#dc2626;
                                                font-weight:bold;
                                            ">
                                                Đã hủy
                                            </td>
                                        </tr>

                                        <tr>
                                            <td style="
                                                padding-top:20px;
                                                font-size:18px;
                                                font-weight:bold;
                                            ">
                                                Số tiền hoàn
                                            </td>

                                            <td style="
                                                text-align:right;
                                                padding-top:20px;
                                                color:#059669;
                                                font-size:22px;
                                                font-weight:bold;
                                            ">
                                                ${soTienHoan.toLocaleString('vi-VN')} VNĐ
                                            </td>
                                        </tr>

                                    </table>

                                </div>

                            </div>

                            <div style="
                                margin-top:30px;
                                background:#f9fafb;
                                padding:20px;
                                border-radius:12px;
                                color:#374151;
                                line-height:1.7;
                            ">
                                Nếu có phát sinh liên quan đến hoàn tiền,
                                vui lòng liên hệ khách sạn để được hỗ trợ.
                            </div>

                            <div style="
                                margin-top:35px;
                                text-align:center;
                            ">
                                <a 
                                    href="http://localhost:5173"
                                    style="
                                        background:#111827;
                                        color:white;
                                        padding:14px 28px;
                                        text-decoration:none;
                                        border-radius:10px;
                                        display:inline-block;
                                        font-weight:bold;
                                    "
                                >
                                    Truy cập website
                                </a>
                            </div>

                        </div>

                        <div style="
                            background:#111827;
                            color:#d1d5db;
                            text-align:center;
                            padding:20px;
                            font-size:14px;
                        ">
                            © 2026 The Imperial Hanoi Hotel
                        </div>

                    </div>

                </div>
                `
            );
        }

        return res.status(200).json({
            success: true,
            message: 'Xác nhận hoàn tiền và hủy đơn thành công',
            data: booking
        });

    } catch (error) {
        console.error('confirmRefund error:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi khi xác nhận hoàn tiền',
            error: error.message
        });
    }
};

exports.rejectCancelRequest = async (req, res) => {
    try {
        const { maBooking } = req.params;

        const booking = await findBookingByParam(maBooking);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy đơn đặt phòng'
            });
        }

        if (!['CHO_XAC_NHAN_HUY', 'DANG_XU_LY_HOAN_TIEN'].includes(booking.trangThaiBooking)) {
            return res.status(400).json({
                success: false,
                message: 'Đơn này không nằm trong luồng yêu cầu hủy'
            });
        }

        booking.trangThaiBooking = req.body.trangThaiQuayLai || 'DA_XAC_NHAN';

        booking.thongTinHuy = buildCancelInfo(booking.thongTinHuy, req.body, {
            ngayTuChoi: new Date(),
            trangThaiYeuCau: 'TU_CHOI',
            trangThaiHoanTien: 'KHONG_HOAN',
            lyDoTuChoi: req.body.lyDoTuChoi || req.body.rejectReason || ''
        });

        await booking.save();

        return res.status(200).json({
            success: true,
            message: 'Đã từ chối yêu cầu hủy phòng',
            data: booking
        });

    } catch (error) {
        console.error('rejectCancelRequest error:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi khi từ chối yêu cầu hủy phòng',
            error: error.message
        });
    }
};