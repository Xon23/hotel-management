const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

const http = require('http');
const { Server } = require('socket.io');

dotenv.config();

const app = express();



// ================= MIDDLEWARE =================

app.use(cors());

app.use(express.json());

app.use(express.urlencoded({ extended: true }));



// ================= ROUTES =================

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Backend is running'
  });
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/rooms', require('./routes/roomRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/customers', require('./routes/customerRoutes'));
app.use('/api/services', require('./routes/serviceRoutes'));
app.use('/api/promotions', require('./routes/promotionRoutes'));
app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/api/requests', require('./routes/supportRoutes'));



// ================= MONGODB =================

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log(
      '===> MongoDb connected:',
      mongoose.connection.host,
      '=== '
    );
  })
  .catch((err) => {
    console.log(err);
  });



// ================= SOCKET IO =================

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});

global.io = io;



io.on('connection', (socket) => {

  console.log('Socket connected:', socket.id);



  socket.on('disconnect', () => {

    console.log('Socket disconnected');

  });

});



// ================= START SERVER =================

const PORT = process.env.PORT || 8000;

server.listen(PORT, () => {

  console.log(
    `===> Server đang chạy tại cổng : http://localhost:${PORT}`
  );

});