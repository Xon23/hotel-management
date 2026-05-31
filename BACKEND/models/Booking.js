const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    maBooking: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    khachHangId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer',
        required: true
    },

    phongId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room',
        required: true
    },

    ngayNhanPhong: {
        type: Date,
        required: true
    },

    ngayTraPhong: {
        type: Date,
        required: true
    },

    soKhach: {
        type: Number,
        required: true,
        min: 1
    },

    maKhuyenMaiApDung: {
        type: String,
        default: null
    },

    tienGiamGia: {
        type: Number,
        default: 0,
        min: 0
    },

    dichVuSuDung: [
        {
            dichVuId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Service'
            },

            tenDichVuSnapshot: {
                type: String,
                default: ''
            },

            donGia: {
                type: Number,
                default: 0,
                min: 0
            },

            soLuong: {
                type: Number,
                required: true,
                min: 1
            },

            thanhTien: {
                type: Number,
                required: true,
                min: 0
            },

            ngayGoi: {
                type: Date,
                default: Date.now
            }
        }
    ],

    thanhToan: {
        tongTienPhong: {
            type: Number,
            default: 0,
            min: 0
        },

        tongTienDichVu: {
            type: Number,
            default: 0,
            min: 0
        },

        tongTienTruocGiam: {
            type: Number,
            default: 0,
            min: 0
        },

        tongTienPhaiTra: {
            type: Number,
            required: true,
            min: 0
        },

        hinhThucThanhToan: {
            type: String,
            enum: ['THANH_TOAN_TOAN_BO', 'DAT_COC_60'],
            default: 'THANH_TOAN_TOAN_BO'
        },

        tyLeThanhToanTruoc: {
            type: Number,
            default: 100,
            min: 0,
            max: 100
        },

        soTienDaThanhToan: {
            type: Number,
            default: 0,
            min: 0
        },

        soTienConLai: {
            type: Number,
            default: 0,
            min: 0
        },

        phuongThuc: {
            type: String,
            enum: ['TIEN_MAT', 'CHUYEN_KHOAN', 'THE'],
            default: 'TIEN_MAT'
        },

        trangThaiThanhToan: {
            type: String,
            enum: ['CHUA_THANH_TOAN', 'THANH_TOAN_MOT_PHAN', 'DA_THANH_TOAN'],
            default: 'CHUA_THANH_TOAN'
        },

        ngayThanhToan: {
    type: Date
},

tongPhuThu: {
    type: Number,
    default: 0,
    min: 0
},

lichSuThuTaiQuay: [
    {
        soTien: {
            type: Number,
            default: 0,
            min: 0
        },

        phuongThuc: {
            type: String,
            enum: ['TIEN_MAT', 'CHUYEN_KHOAN', 'THE'],
            default: 'TIEN_MAT'
        },

        loaiThu: {
            type: String,
            default: ''
        },

        ghiChu: {
            type: String,
            default: ''
        },

        thoiGian: {
            type: Date,
            default: Date.now
        },

        nhanVienId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }
]
    },

    trangThaiBooking: {
        type: String,
        enum: [
            'CHO_XAC_NHAN',
            'DA_XAC_NHAN',
            'DANG_LUU_TRU',
            'DA_TRA_PHONG',
            'CHO_XAC_NHAN_HUY',
            'DANG_XU_LY_HOAN_TIEN',
            'DA_HUY'
        ],
        default: 'DA_XAC_NHAN'
    },

    thongTinHuy: {
        lyDo: {
            type: String,
            default: ''
        },

        ngayYeuCauHuy: {
            type: Date
        },

        nguoiYeuCauHuy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },

        nganHangHoanTien: {
            type: String,
            default: ''
        },

        stkHoanTien: {
            type: String,
            default: ''
        },

        chuTaiKhoan: {
            type: String,
            default: ''
        },

        emailXacNhan: {
            type: String,
            default: ''
        },
        soGioTruocCheckIn: {
            type: Number,
            default: 0
        },

        mocHoanTienTheoGio: {
            type: Number,
            default: 24
        },

        tyLeHoan: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },

        soTienDaThanhToan: {
            type: Number,
            default: 0,
            min: 0
        },

        tongTienGocSauGiam: {
            type: Number,
            default: 0,
            min: 0
        },

        soTienHoan: {
            type: Number,
            default: 0,
            min: 0
        },

        phiHuy: {
            type: Number,
            default: 0,
            min: 0
        },

        trangThaiYeuCau: {
            type: String,
            enum: ['CHUA_GUI', 'CHO_XAC_NHAN', 'DANG_XU_LY', 'DA_HOAN_TAT', 'TU_CHOI'],
            default: 'CHUA_GUI'
        },

        trangThaiHoanTien: {
            type: String,
            enum: ['CHUA_HOAN', 'DANG_HOAN', 'DA_HOAN', 'KHONG_HOAN'],
            default: 'CHUA_HOAN'
        },

        ngayBatDauXuLy: {
            type: Date
        },

        ngayHoanTien: {
            type: Date
        },
        maGiaoDichHoanTien: {
            type: String,
            default: ''
        },

        nguoiXacNhanHoanTien: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },

        ghiChuKeToan: {
            type: String,
            default: ''
        },

        ngayTuChoi: {
            type: Date
        },

        lyDoTuChoi: {
            type: String,
            default: ''
        }
    }
}, { timestamps: true });

bookingSchema.index({ phongId: 1, ngayNhanPhong: 1, ngayTraPhong: 1 });
bookingSchema.index({ khachHangId: 1, createdAt: -1 });
bookingSchema.index({ trangThaiBooking: 1, updatedAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);