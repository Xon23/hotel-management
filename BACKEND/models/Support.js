const mongoose = require('mongoose');

const supportSchema = new mongoose.Schema({
    soPhong: {
        type: String,
        required: true,
        trim: true
    },

    loaiYeuCau: {
        type: String,
        required: true,
        trim: true
    },

    noiDung: {
        type: String,
        default: '',
        trim: true
    },

    trangThai: {
        type: String,
        enum: ['CHO_XU_LY', 'DANG_XU_LY', 'DA_XU_LY', 'DA_HUY'],
        default: 'CHO_XU_LY'
    },

    nguoiGuiId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true
});

supportSchema.index({
    trangThai: 1,
    createdAt: -1
});

module.exports = mongoose.model('Support', supportSchema);