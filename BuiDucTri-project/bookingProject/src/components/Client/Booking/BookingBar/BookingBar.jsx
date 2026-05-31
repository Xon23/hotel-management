import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './BookingBar.module.css';

export default function BookingBar() {
  const navigate = useNavigate();

  // 1. Khởi tạo State để lưu trữ lựa chọn của khách hàng
  // (Mặc định checkIn là ngày hôm nay, checkOut là ngày mai)
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(tomorrow);
  const [guests, setGuests] = useState(2);

  // 2. Hàm xử lý khi bấm nút tìm kiếm
  const handleSearch = () => {
    // Ràng buộc sơ bộ: Ngày đi phải sau ngày đến
    if (new Date(checkOut) <= new Date(checkIn)) {
      alert("Ngày trả phòng phải sau ngày nhận phòng!");
      return;
    }

    // 📍 ĐÓNG GÓI DỮ LIỆU: Mang theo checkIn, checkOut, guests sang trang /rooms
    navigate('/rooms', { 
      state: { 
        fromSearch: true,
        searchParams: { checkIn, checkOut, guests } 
      } 
    });
  };

  return (
    <section className={styles.wrapper}>
      <div className={styles.container}>
        
        {/* Check-in Date */}
        <div className={styles.inputGroup}>
          <label className={styles.label}>Check-in Date</label>
          <div className={styles.inputWrapper}>
            <span className={`material-symbols-outlined ${styles.icon}`}>calendar_today</span>
            <input 
              className={styles.inputControl} 
              type="date" 
              value={checkIn}
              min={today} // Không cho chọn ngày trong quá khứ
              onChange={(e) => setCheckIn(e.target.value)} 
            />
          </div>
        </div>

        {/* Check-out Date */}
        <div className={styles.inputGroup}>
          <label className={styles.label}>Check-out Date</label>
          <div className={styles.inputWrapper}>
            <span className={`material-symbols-outlined ${styles.icon}`}>calendar_today</span>
            <input 
              className={styles.inputControl} 
              type="date" 
              value={checkOut}
              min={checkIn} // Ngày đi bé nhất phải bằng ngày đến
              onChange={(e) => setCheckOut(e.target.value)} 
            />
          </div>
        </div>

        {/* Guests */}
        <div className={styles.inputGroup}>
          <label className={styles.label}>Guests</label>
          <div className={styles.inputWrapper}>
            <span className={`material-symbols-outlined ${styles.icon}`}>group</span>
            <select 
              className={styles.inputControl}
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
            >
              <option value={1}>1 Guest</option>
              <option value={2}>2 Guests</option>
              <option value={3}>3 Guests</option>
              <option value={4}>4 Guests</option>
            </select>
          </div>
        </div>

        {/* Submit Button */}
        <button className={styles.submitBtn} onClick={handleSearch}>
          Check Availability
        </button>
      </div>
    </section>
  );
}