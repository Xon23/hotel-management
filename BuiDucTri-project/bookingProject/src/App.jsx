import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';

// 1. Import các trang Client - Giao diện chính
import Home from './pages/Client/Home/Home';
import RoomList from './pages/Client/RoomList/RoomList';
import RoomDetail from './pages/Client/RoomDetail/RoomDetail';
import BookingInfo from './pages/Client/BookingFlow/BookingInfo';
import Checkout from './pages/Client/BookingFlow/Checkout';
import BookingSuccess from './pages/Client/BookingFlow/BookingSuccess';
import CancelBooking from './pages/Client/BookingFlow/CancelBooking';
import MyBookings from './pages/Client/MyBookings/MyBookings';
import Contact from './pages/Client/Contact/Contact';
import MyAccount from './pages/Client/MyAccount/MyAccount';
import Facilities from './pages/Client/Facilities/Facilities';
import Offers from './pages/Client/Offers/Offers';

// 2. Import các trang Client - Xác thực (Auth)
import Login from './pages/Client/Auth/Login';
import Register from './pages/Client/Auth/Register';
import ForgotPassword from './pages/Client/Auth/ForgotPassword';

// 3. IMPORT TOÀN BỘ CÁC TRANG ADMIN ĐÃ XÂY DỰNG
import AdminLogin from './pages/Admin/Auth/AdminLogin';
import AdminForgotPassword from './pages/Admin/Auth/AdminForgotPassword';
import AdminDashboard from './pages/Admin/Dashboard/AdminDashboard';

// Nhóm Front Desk
import CheckInOut from './pages/Admin/FrontDesk/CheckInOut';
import RoomStatus from './pages/Admin/FrontDesk/RoomStatus';

// Nhóm Manager
import BookingManagement from './pages/Admin/Manager/BookingManagement';
import RoomInventory from './pages/Admin/Manager/RoomInventory';
import CustomerDirectory from './pages/Admin/Manager/CustomerDirectory';
import AccountManagement from './pages/Admin/Manager/AccountManagement';
import PromoManagement from './pages/Admin/Manager/PromoManagement';
import ServiceManagement from './pages/Admin/Manager/ServiceManagement';

// Nhóm Accounting
import InvoiceManagement from './pages/Admin/Accounting/InvoiceManagement';
import CancelRequestManagement from './pages/Admin/Manager/CancelRequestManagement';

// Nhóm Cá nhân (Profile)
import AdminProfile from './pages/Admin/Profile/AdminProfile';
import AdminEditProfile from './pages/Admin/Profile/AdminEditProfile';


function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* === LUỒNG KHÁCH HÀNG === */}
        <Route path="/" element={<Home />} />
        <Route path="/rooms" element={<RoomList />} />
        
        {/* 📍 SỬA BUG: Khai báo Route động để nhận mã phòng trên URL */}
        <Route path="/room-detail" element={<RoomDetail />} />
        <Route path="/room-detail/:maPhong" element={<RoomDetail />} />

        <Route path="/booking-info" element={<BookingInfo />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/booking-success" element={<BookingSuccess />} />
        <Route path="/cancel-booking" element={<CancelBooking />} />
        <Route path="/my-bookings" element={<MyBookings />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/my-account" element={<MyAccount />} />
        <Route path="/facilities" element={<Facilities />} />
        <Route path="/offers" element={<Offers />} />

        {/* === LUỒNG ĐĂNG NHẬP / ĐĂNG KÝ === */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* === LUỒNG QUẢN TRỊ VIÊN (ADMIN) === */}
        <Route path="/admin" element={<AdminLogin />} />
        <Route path="/admin/forgot-password" element={<AdminForgotPassword />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />

        {/* Nhóm Lễ Tân */}
        <Route path="/admin/check-in-out" element={<CheckInOut />} />
        <Route path="/admin/room-status" element={<RoomStatus />} />
        
        {/* Nhóm Quản Lý */}
        <Route path="/admin/bookings" element={<BookingManagement />} />
        <Route path="/admin/rooms" element={<RoomInventory />} />
        <Route path="/admin/customers" element={<CustomerDirectory />} />
        <Route path="/admin/accounts" element={<AccountManagement />} />
        <Route path="/admin/services" element={<ServiceManagement />} />
        <Route path="/admin/promotions" element={<PromoManagement />} />
        
        {/* Nhóm Kế Toán */}
        <Route path="/admin/invoices" element={<InvoiceManagement />} />
        <Route path="/admin/cancel-requests" element={<CancelRequestManagement />} />
        
        {/* Nhóm Hồ Sơ */}
        <Route path="/admin/profile" element={<AdminProfile />} />
        <Route path="/admin/profile/edit" element={<AdminEditProfile />} />

        {/* === 📍 TÍNH NĂNG CHỐNG CRASH: TRANG 404 NOT FOUND === */}
        <Route path="*" element={
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', backgroundColor: '#f9fafb', fontFamily: 'sans-serif' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '64px', color: '#9ca3af', marginBottom: '1rem' }}>sentiment_dissatisfied</span>
            <h1 style={{ fontSize: '32px', color: '#111827', marginBottom: '0.5rem' }}>404 - Không tìm thấy trang</h1>
            <p style={{ color: '#4b5563', marginBottom: '2rem' }}>Đường dẫn bạn truy cập không tồn tại hoặc đã bị gỡ bỏ.</p>
            <Link to="/" style={{ padding: '12px 24px', backgroundColor: '#d4af37', color: '#fff', textDecoration: 'none', borderRadius: '8px', fontWeight: 'bold' }}>
              Trở về Trang Chủ
            </Link>
          </div>
        } />

      </Routes>
    </BrowserRouter>
  );
}

export default App;