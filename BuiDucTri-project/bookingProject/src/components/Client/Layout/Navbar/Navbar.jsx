import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import styles from './Navbar.module.css';

export default function Navbar() {
  const navigate = useNavigate(); 
  
  // State để lưu trạng thái đăng nhập của khách
  const [user, setUser] = useState(null);

  // Khi Navbar vừa load lên, kiểm tra xem trong bộ nhớ có Token và thông tin User không
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (storedUser && token) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  // Hàm xử lý đăng xuất của Khách
  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
    navigate('/'); // Đăng xuất xong đá về trang chủ
  };

  return (
    <nav className={styles.navbar}>
      <NavLink to="/" className={styles.brand} style={{ textDecoration: 'none' }}>
        The Imperial Hanoi
      </NavLink>
      
      <div className={styles.menu}>
        <NavLink to="/" className={({ isActive }) => isActive ? `${styles.menuItem} ${styles.active}` : styles.menuItem} end>
          Home
        </NavLink>
        <NavLink to="/rooms" className={({ isActive }) => isActive ? `${styles.menuItem} ${styles.active}` : styles.menuItem}>
          Rooms
        </NavLink>
        <NavLink to="/facilities" className={({ isActive }) => isActive ? `${styles.menuItem} ${styles.active}` : styles.menuItem}>
          Facilities
        </NavLink>
        <NavLink to="/my-bookings" className={({ isActive }) => isActive ? `${styles.menuItem} ${styles.active}` : styles.menuItem}>
          My Bookings
        </NavLink>
        <NavLink to="/offers" className={({ isActive }) => isActive ? `${styles.menuItem} ${styles.active}` : styles.menuItem}>
          Offers
        </NavLink>
        <NavLink to="/contact" className={({ isActive }) => isActive ? `${styles.menuItem} ${styles.active}` : styles.menuItem}>
          Contact
        </NavLink>
      </div>

      <div className={styles.actions}>
        <button className={styles.iconBtn} aria-label="Language">
          <span className="material-symbols-outlined">language</span>
        </button>
        <button className={styles.iconBtn} aria-label="Cart">
          <span className="material-symbols-outlined">shopping_cart</span>
        </button>

        {/* 📍 KHU VỰC THAY ĐỔI ĐỘNG: LOGIC ĐĂNG NHẬP / ĐĂNG XUẤT */}
        {user ? (
          // NẾU ĐÃ ĐĂNG NHẬP: Hiện tên và nút Đăng xuất
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div 
              className={styles.accountBtn} 
              onClick={() => navigate('/my-account')} 
              style={{ cursor: 'pointer', fontWeight: 'bold' }}
            >
              Hi, {user.hoTen.split(' ').pop()} {/* Chỉ lấy Tên cuối cùng cho gọn */}
            </div>
            <button 
              className={styles.iconBtn} 
              onClick={handleLogout} 
              title="Đăng xuất"
            >
              <span className="material-symbols-outlined" style={{ color: '#ef4444' }}>logout</span>
            </button>
          </div>
        ) : (
          // NẾU CHƯA ĐĂNG NHẬP: Hiện nút Login
          <div 
            className={styles.accountBtn} 
            onClick={() => navigate('/login')} 
            style={{ cursor: 'pointer' }}
          >
            Login / Register
          </div>
        )}

        {/* 📍 SỬA LẠI: Nút Book Now nên đưa khách đến xem phòng */}
        <button className={styles.bookBtn} onClick={() => navigate('/rooms')}>
          Book Now
        </button>
      </div>
    </nav>
  );
}