const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
    maDichVu: { type: String, required: true, unique: true }, // VD: DV-GIATUI, DV-BUFFET
    tenDichVu: { type: String, required: true },
    giaDichVu: { type: Number, required: true },
    donViTinh: { type: String, required: true }, // VD: "Lần", "Kg", "Vé"
    moTa: { type: String },
    hinhAnh: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Service', serviceSchema);