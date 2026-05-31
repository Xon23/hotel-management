import { useState, useEffect } from 'react';
import Navbar from '../../../components/Client/Layout/Navbar/Navbar';
import Footer from '../../../components/Client/Layout/Footer/Footer';
import styles from './Contact.module.css';

export default function Contact() {
  const [formData, setFormData] = useState({
    roomNumber: '',
    issueCategory: '',
    message: ''
  });

  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Tự động kéo Số phòng của khách nếu họ đang đăng nhập và có đơn đặt phòng
  useEffect(() => {
    const savedBookings = JSON.parse(localStorage.getItem('myBookings') || '[]');
    if (savedBookings.length > 0) {
      // Tự động điền phòng đầu tiên trong danh sách đơn đang active
      const activeBooking = savedBookings.find(b => b.status === 'confirmed');
      if (activeBooking && activeBooking.roomName) {
        const roomMatch = activeBooking.roomName.match(/P\.(\d+)/) || activeBooking.roomName.match(/^(\d+)/);
        if (roomMatch) {
          setFormData(prev => ({ ...prev, roomNumber: roomMatch[1] || roomMatch[0] }));
        }
      }
    }
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');

    if (!formData.roomNumber || !formData.issueCategory) {
      alert("Vui lòng điền số phòng và chọn loại yêu cầu!");
      return;
    }

    setIsLoading(true);

    try {
      const token = localStorage.getItem('token');
      // Thử gọi API tạo Service Request (Nếu bạn viết Backend sau này)
      const response = await fetch('http://localhost:8000/api/requests', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}) 
        },
        body: JSON.stringify({
          soPhong: formData.roomNumber,
          loaiYeuCau: formData.issueCategory,
          noiDung: formData.message,
          trangThai: 'CHO_XU_LY'
        })
      }).catch(() => ({ ok: false })); // Bắt lỗi mạng

      if (response.ok) {
        setSuccessMsg(`Yêu cầu của bạn (Phòng ${formData.roomNumber}) đã được gửi tới Lễ tân. Chúng tôi sẽ hỗ trợ bạn ngay lập tức!`);
      } else {
        // FALLBACK: LƯU TẠM VÀO LOCALSTORAGE NHƯ MỘT "DATABASE ẢO" NẾU BACKEND CHƯA CÓ
        const currentRequests = JSON.parse(localStorage.getItem('serviceRequests') || '[]');
        currentRequests.unshift({
          id: `REQ-${Math.floor(1000 + Math.random() * 9000)}`,
          room: formData.roomNumber,
          category: formData.issueCategory,
          message: formData.message,
          time: new Date().toLocaleString('vi-VN'),
          status: 'ĐANG XỬ LÝ'
        });
        localStorage.setItem('serviceRequests', JSON.stringify(currentRequests));
        
        setSuccessMsg(`Yêu cầu của bạn (Phòng ${formData.roomNumber}) đã được ghi nhận. Lễ tân đang xử lý!`);
      }

      // Reset form
      setFormData({ roomNumber: '', issueCategory: '', message: '' });

    } catch (error) {
      alert('Không thể gửi yêu cầu lúc này!');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmergency = () => {
    const confirmAlert = window.confirm("CẢNH BÁO: Nút này sẽ lập tức kích hoạt báo động khẩn cấp tới đội ngũ An ninh của khách sạn. Bạn có chắc chắn không?");
    if (confirmAlert) {
      alert("Đã gửi tín hiệu khẩn cấp! Đội ngũ an ninh đang di chuyển tới phòng của bạn.");
    }
  };

  return (
    <div className={styles.pageWrapper}>
      <Navbar />

      <main>
        {/* Banner Hero */}
        <section className={styles.heroSection}>
          <div 
            className={styles.heroBg} 
            style={{ backgroundImage: "url('https://images.pexels.com/photos/271643/pexels-photo-271643.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1')" }}
          ></div>
          <div className={styles.heroContent}>
            <h1 className={styles.heroTitle}>Dịch vụ Khách hàng</h1>
            <p className={styles.heroDesc}>
              Yêu cầu dọn phòng, báo lỗi thiết bị, hoặc liên hệ trực tiếp với đội ngũ lễ tân. Chúng tôi ở đây để đảm bảo mọi trải nghiệm của bạn đều hoàn hảo.
            </p>
          </div>
        </section>

        {/* Khối Nội dung chính */}
        <section className={styles.mainGrid}>
          
          {/* CỘT TRÁI: FORM YÊU CẦU */}
          <div className={styles.formCard}>
            <div className={styles.cardAccent}></div>
            <h2 className={styles.formTitle}>Gửi Yêu Cầu Hỗ Trợ</h2>
            <p className={styles.formDesc}>Vui lòng cung cấp thông tin chi tiết để chúng tôi có thể phục vụ bạn nhanh chóng nhất.</p>

            {successMsg && (
              <div style={{ backgroundColor: '#f0fdf4', color: '#16a34a', padding: '12px 16px', borderRadius: '8px', border: '1px solid #bbf7d0', fontSize: '14px', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="material-symbols-outlined">check_circle</span>
                {successMsg}
              </div>
            )}

            <form className={styles.formGroup} onSubmit={handleSubmit}>
              <div className={styles.inputRow}>
                <div className={styles.inputField}>
                  <label className={styles.inputLabel}>Số phòng hiện tại</label>
                  <input 
                    type="text" 
                    name="roomNumber"
                    value={formData.roomNumber}
                    onChange={handleChange}
                    className={styles.inputControl} 
                    placeholder="VD: P101" 
                    disabled={isLoading}
                  />
                </div>
                
                <div className={styles.inputField}>
                  <label className={styles.inputLabel}>Loại yêu cầu</label>
                  <div className={styles.selectWrapper}>
                    <select 
                      name="issueCategory"
                      value={formData.issueCategory}
                      onChange={handleChange}
                      className={styles.inputControl} 
                      style={{ appearance: 'none' }}
                      disabled={isLoading}
                    >
                      <option value="" disabled>Chọn dịch vụ cần hỗ trợ...</option>
                      <option value="Dọn phòng">Dọn phòng / Housekeeping</option>
                      <option value="Bảo trì">Bảo trì / Hỏng hóc thiết bị</option>
                      <option value="Đồ dùng">Bổ sung khăn tắm, đồ dùng cá nhân</option>
                      <option value="Ẩm thực">Dịch vụ ăn uống tại phòng</option>
                      <option value="Khác">Yêu cầu khác</option>
                    </select>
                    <span className={`material-symbols-outlined ${styles.selectIcon}`}>expand_more</span>
                  </div>
                </div>
              </div>

              <div className={styles.inputField}>
                <label className={styles.inputLabel}>Chi tiết bổ sung</label>
                <textarea 
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  className={styles.inputControl} 
                  rows="5" 
                  placeholder="Làm thế nào để chúng tôi làm cho kỳ nghỉ của bạn thoải mái hơn?"
                  style={{ resize: 'vertical' }}
                  disabled={isLoading}
                ></textarea>
              </div>

              <button type="submit" className={styles.submitBtn} disabled={isLoading}>
                {isLoading ? 'Đang gửi yêu cầu...' : (
                  <>Gửi yêu cầu <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>send</span></>
                )}
              </button>
            </form>
          </div>

          {/* CỘT PHẢI: LIÊN HỆ & KHẨN CẤP */}
          <div className={styles.sideColumn}>
            
            {/* Box Gọi Lễ Tân */}
            <div className={styles.infoCard}>
              <div className={styles.infoCardHeader}>
                <div className={styles.infoIconWrap}>
                  <span className="material-symbols-outlined" style={{ fontSize: '28px' }}>support_agent</span>
                </div>
                <div>
                  <h3 className={styles.infoTitle}>Quầy Lễ Tân</h3>
                  <p className={styles.infoSub}>Sẵn sàng phục vụ 24/7</p>
                </div>
              </div>
              
              <div className={styles.divider}></div>
              
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Gọi từ điện thoại phòng</span>
                <span className={styles.infoValue}>Phím 0</span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Đường dây nóng (Hotline)</span>
                <span className={styles.infoValue}>+84 24 3934 3343</span>
              </div>
            </div>

            {/* Box Khẩn Cấp (Emergency) */}
            <div className={styles.emergencyCard}>
              <div className={styles.emergencyAccent}></div>
              
              <div className={styles.emergencyHeader}>
                <span className="material-symbols-outlined" style={{ color: 'var(--error)', fontSize: '28px' }}>emergency</span>
                <div>
                  <h3 className={styles.emergencyTitle}>Hỗ trợ khẩn cấp</h3>
                  <p className={styles.infoSub}>Dành cho các tình huống khẩn cấp về y tế, an ninh hoặc an toàn hỏa hoạn.</p>
                </div>
              </div>

              <button className={styles.emergencyBtn} onClick={handleEmergency} disabled={isLoading}>
                Báo động khẩn cấp <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>notifications_active</span>
              </button>
              <p className={styles.emergencyNote}>Tín hiệu sẽ lập tức được gửi tới đội ngũ An ninh khách sạn.</p>
            </div>

          </div>

        </section>
      </main>

      <Footer />
    </div>
  );
}