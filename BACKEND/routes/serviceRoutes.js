const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const { verifyToken } = require('../middlewares/authMiddleware');

router.get('/', serviceController.getAllServices); // Lễ tân và Khách đều xem được
router.post('/', verifyToken, serviceController.createService); // Chỉ Admin tạo
router.put('/:id', verifyToken, serviceController.updateService);
router.delete('/:id', verifyToken, serviceController.deleteService);

module.exports = router;