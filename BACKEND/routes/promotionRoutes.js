const express = require('express');
const router = express.Router();
const promotionController = require('../controllers/promotionController');
const { verifyToken } = require('../middlewares/authMiddleware');

router.get('/', promotionController.getAllPromotions); 
router.post('/', verifyToken, promotionController.createPromotion); 
router.put('/:id', verifyToken, promotionController.updatePromotion); // Admin sửa

module.exports = router;