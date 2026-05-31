const express = require('express');

const {
  createRequest,
  getAllRequests,
  updateRequest
} = require('../controllers/supportController');

const router = express.Router();

router.post('/', createRequest);

router.get('/', getAllRequests);

router.put('/:id', updateRequest);

router.patch('/:id', updateRequest);

module.exports = router;