const express = require('express');
const router = express.Router();

const bookingController = require('../controllers/bookingController');
const { verifyToken } = require('../middlewares/authMiddleware');

router.post('/', verifyToken, bookingController.createBooking);

router.get('/my-bookings', verifyToken, bookingController.getMyBookings);

router.get('/cancel-requests', verifyToken, bookingController.getCancelRequests);

router.get('/room/:maPhong/booked-ranges', bookingController.getBookedRangesByRoom);

router.get('/', verifyToken, bookingController.getAllBookings);

router.post('/:maBooking/add-service', verifyToken, bookingController.addServiceToBooking);

router.post('/:maBooking/cancel-request', verifyToken, bookingController.requestCancelBooking);

router.patch('/:maBooking/refund-processing', verifyToken, bookingController.markRefundProcessing);

router.patch('/:maBooking/confirm-refund', verifyToken, bookingController.confirmRefund);

router.patch('/:maBooking/reject-cancel-request', verifyToken, bookingController.rejectCancelRequest);

router.get('/:maBooking/invoice', bookingController.getInvoiceDetails);

router.put('/:maBooking', verifyToken, bookingController.updateBooking);
router.patch('/:maBooking/confirm-refund', bookingController.confirmRefund);

module.exports = router;