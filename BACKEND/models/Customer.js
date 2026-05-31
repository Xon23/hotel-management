const mongoose = require('mongoose');
const { encrypt, decrypt, hashValue } = require('../utils/crypto');

const customerSchema = new mongoose.Schema({
    taiKhoanId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },

    hoTen: {
        type: String,
        required: true
    },

    email: {
        type: String
    },

    diaChi: {
        type: String
    },

    cccd: {
        type: String,
        required: true,
        set: encrypt,
        get: decrypt
    },

    cccdHash: {
        type: String,
        index: true,
        default: ''
    },

    sdt: {
        type: String,
        required: true,
        set: encrypt,
        get: decrypt
    },

    sdtHash: {
        type: String,
        index: true,
        default: ''
    },

    hangThanhVien: {
        tenHang: {
            type: String,
            default: 'Thường'
        },

        diemTichLuy: {
            type: Number,
            default: 0
        },

        mucgiamGia: {
            type: Number,
            default: 0
        }
    }
}, {
    timestamps: true,
    toJSON: {
        getters: true,
        virtuals: false,
        transform: function (doc, ret) {
            delete ret.id;
            return ret;
        }
    },
    toObject: {
        getters: true,
        virtuals: false
    }
});

customerSchema.pre('validate', function setSensitiveHashes(next) {
    const plainCccd = this.cccd;
    const plainSdt = this.sdt;

    if (plainCccd && !String(plainCccd).includes(':')) {
        this.cccdHash = hashValue(plainCccd);
    }

    if (plainSdt && !String(plainSdt).includes(':')) {
        this.sdtHash = hashValue(plainSdt);
    }

    next();
});

module.exports = mongoose.model('Customer', customerSchema);