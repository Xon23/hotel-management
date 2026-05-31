const express = require('express');
const router = express.Router();

const customerController = require('../controllers/customerController');
const { verifyToken } = require('../middlewares/authMiddleware');

router.get('/me', verifyToken, customerController.getMyCustomer);

router.get('/', verifyToken, customerController.getAllCustomers);

router.post('/', verifyToken, customerController.createCustomer);

router.put('/:id', verifyToken, customerController.updateCustomer);

module.exports = router;