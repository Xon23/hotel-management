const express = require('express');
const router = express.Router();
const roomController = require('../controllers/roomController');
const { verifyToken } = require('../middlewares/authMiddleware');

router.post('/', verifyToken, roomController.createRoom);
router.get('/', roomController.getAllRooms);
router.get('/available', roomController.getAvailableRooms);
router.get('/:maPhong', roomController.getRoomByMaPhong);
router.put('/:maPhong', verifyToken, roomController.updateRoomByMaPhong);

module.exports = router;