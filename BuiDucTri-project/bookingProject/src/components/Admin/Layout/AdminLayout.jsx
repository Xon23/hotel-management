import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import styles from './AdminLayout.module.css';

// ================= IMPORT THÊM CHO REALTIME =================
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import socket from '../../../socket'; // Đảm bảo đường dẫn này khớp với file socket của bạn
// ==========================================================

export default function AdminLayout({ children, activeItem }) {
  const navigate = useNavigate();
  
  // State để lưu thông tin user đang đăng nhập
  const [currentUser, setCurrentUser] = useState({ hoTen: 'Admin' });

  useEffect(() => {
    // Kéo thông tin user từ localStorage (Đã được lưu lúc gọi API Login)
    const userStr = localStorage.getItem('user');
    if (userStr) {
      setCurrentUser(JSON.parse(userStr));
    }
  }, []);

  // ================= SOCKET REALTIME EFFECT =================
  useEffect(() => {
    // 1. Lắng nghe Booking Mới
    socket.on('admin_new_booking', (data) => {
      toast.success(`🛎️ Booking mới: Mã ${data.maBooking} - ${data.khachHang}`, {
        position: "top-right",
        autoClose: 5000,
        theme: "colored",
        style: { cursor: 'pointer' },
        // Click vào popup để sang thẳng trang chi tiết
        onClick: () => navigate(`/admin/bookings/${data.maBooking}`) 
      });
    });

    // 2. Lắng nghe Yêu cầu hủy phòng
    socket.on('admin_cancel_request', (data) => {
      toast.warning(`⚠️ Yêu cầu hủy phòng: Mã ${data.maBooking}`, {
        position: "top-right",
        autoClose: 7000,
        theme: "colored",
        style: { cursor: 'pointer' },
        // Click vào popup để sang thẳng trang chi tiết
        onClick: () => navigate(`/admin/bookings/${data.maBooking}`)
      });
    });

    // Dọn dẹp Listener khi component unmount
    return () => {
      socket.off('admin_new_booking');
      socket.off('admin_cancel_request');
    };
  }, [navigate]);
  // ==========================================================

  // Hàm xử lý đăng xuất sạch sẽ: Xóa Token và Data thay vì chỉ xóa cờ (flag)
  const handleLogout = () => {
    localStorage.removeItem('token'); // Xóa thẻ thông hành JWT
    localStorage.removeItem('user');  // Xóa data người dùng
    navigate('/admin'); // Chuyển hướng về trang đăng nhập
  };

  // Hàm tự động tạo chữ viết tắt cho Avatar (Ví dụ: "Hữu Hoàn" -> "HH")
  const getInitials = (name) => {
    if (!name) return 'AD';
    const words = name.trim().split(' ');
    if (words.length >= 2) {
      return (words[0][0] + words[words.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <div className={styles.layoutWrapper}>
      
      {/* Khai báo ToastContainer ở đây để nó nổi lên trên toàn ứng dụng */}
      <ToastContainer style={{ zIndex: 9999 }} />

      {/* ================= SIDEBAR (CỘT TRÁI) ================= */}
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <h2 className={styles.brandTitle}>THE IMPERIAL</h2>
          <p className={styles.brandSubtitle}>MANAGEMENT</p>
        </div>

        <nav className={styles.navMenu}>
          {/* Menu chính */}
          <div 
            className={`${styles.navItem} ${activeItem === 'dashboard' ? styles.navActive : ''}`} 
            onClick={() => navigate('/admin/dashboard')}
          >
            <span className="material-symbols-outlined">dashboard</span> Master Dashboard
          </div>

          {/* Nhóm Front Desk */}
          <div className={styles.navGroupTitle}>FRONT DESK</div>
          <div 
            className={`${styles.navItem} ${activeItem === 'checkin' ? styles.navActive : ''}`} 
            onClick={() => navigate('/admin/check-in-out')}
          >
            <span className="material-symbols-outlined">how_to_reg</span> Check-in / Check-out
          </div>
          <div 
            className={`${styles.navItem} ${activeItem === 'roomstatus' ? styles.navActive : ''}`} 
            onClick={() => navigate('/admin/room-status')}  
            >
            <span className="material-symbols-outlined">grid_view</span> Room Status Board
          </div>

          {/* Nhóm Manager */}
          <div className={styles.navGroupTitle}>MANAGER</div>
          <div 
            className={`${styles.navItem} ${activeItem === 'bookings' ? styles.navActive : ''}`} 
            onClick={() => navigate('/admin/bookings')}
          >
            <span className="material-symbols-outlined">book_online</span> Quản lý đặt phòng
          </div>
          <div 
            className={`${styles.navItem} ${activeItem === 'rooms' ? styles.navActive : ''}`} 
            onClick={() => navigate('/admin/rooms')}
          >
            <span className="material-symbols-outlined">meeting_room</span> Quản lý phòng
          </div>
          <div 
            className={`${styles.navItem} ${activeItem === 'customers' ? styles.navActive : ''}`} 
            onClick={() => navigate('/admin/customers')}
          >
            <span className="material-symbols-outlined">groups</span> Quản lý khách hàng
          </div>
          <div 
            className={`${styles.navItem} ${activeItem === 'accounts' ? styles.navActive : ''}`} 
            onClick={() => navigate('/admin/accounts')}
          >
            <span className="material-symbols-outlined">manage_accounts</span> Quản lý tài khoản
          </div>

          {/* Nhóm Accounting */}
          <div className={styles.navGroupTitle}>ACCOUNTING</div>
          <div 
            className={`${styles.navItem} ${activeItem === 'invoices' ? styles.navActive : ''}`} 
            onClick={() => navigate('/admin/invoices')}
          >
            <span className="material-symbols-outlined">receipt_long</span> Quản lý hóa đơn
          </div>
          <div 
            className={`${styles.navItem} ${activeItem === 'cancelRequests' ? styles.navActive : ''}`} 
            onClick={() => navigate('/admin/cancel-requests')}
          >
            <span className="material-symbols-outlined">currency_exchange</span> Yêu cầu hủy / hoàn tiền
          </div>
          <div 
            className={`${styles.navItem} ${activeItem === 'promotions' ? styles.navActive : ''}`} 
            onClick={() => navigate('/admin/promotions')}
          >
            <span className="material-symbols-outlined">loyalty</span> Quản lý khuyến mãi
          </div>
          <div 
            className={`${styles.navItem} ${activeItem === 'services' ? styles.navActive : ''}`} 
            onClick={() => navigate('/admin/services')}
          >
            <span className="material-symbols-outlined">room_service</span> Quản lý dịch vụ
          </div>
          
          {/* Nút Đăng xuất */}
          <div 
            className={`${styles.navItem} ${styles.logoutItem}`}
            onClick={handleLogout}
            style={{ color: '#ef4444' }} 
          >
            <span className="material-symbols-outlined" style={{ color: '#ef4444' }}>logout</span> Đăng xuất hệ thống
          </div>
        </nav>
      </aside>

      {/* ================= MAIN AREA (CỘT PHẢI) ================= */}
      <div className={styles.mainArea}>
        
        {/* HEADER TRÊN CÙNG */}
        <header className={styles.topHeader}>
          <div className={styles.searchBox}>
            <span className="material-symbols-outlined" style={{ color: '#6b7280' }}>search</span>
            <input type="text" placeholder="Search..." className={styles.searchInput} />
          </div>

          <div className={styles.userInfo}>
            <div className={styles.userDetails}>
              {/* 📍 Tự động lấy tên User viết hoa */}
              <span className={styles.userName}>{currentUser.hoTen.toUpperCase()}</span>
              <span className={styles.userStatus}><span className={styles.statusDot}></span> ONLINE</span>
            </div>
            
            <div 
              className={styles.userAvatar} 
              onClick={() => navigate('/admin/profile')} 
              title="Hồ sơ cá nhân" 
              style={{ cursor: 'pointer' }}
            >
              {/* 📍 Tự động hiển thị chữ cái đầu của tên */}
              {getInitials(currentUser.hoTen)}
            </div>
          </div>
        </header>

        {/* NƠI CHỨA NỘI DUNG BIẾN ĐỔI CỦA CÁC TRANG CON */}
        <main className={styles.pageContent}>
          {children}
        </main>

      </div>
    </div>
  );
}