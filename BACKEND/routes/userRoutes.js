const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { verifyToken } = require('../middlewares/authMiddleware');


router.get('/profile', verifyToken, userController.getProfile);
router.put('/profile', verifyToken, userController.updateProfile);


router.get('/', verifyToken, userController.getAllUsers);
router.put('/:id', verifyToken, userController.updateUser);

module.exports = router;