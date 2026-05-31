import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './AdminForgotPassword.module.css';

export default function AdminForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState(''); // Thêm state quản lý lỗi
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    try {
      // Gọi API giả lập kiểm tra email
      const response = await fetch('http://localhost:8000/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await response.json();

      if (data.success) {
        setIsSubmitted(true); // Gõ đúng email có trong DB -> Chuyển màn hình xanh
      } else {
        setErrorMsg(data.message); // Gõ sai email -> Báo lỗi
      }
    } catch (error) {
      setErrorMsg('Lỗi kết nối đến máy chủ!');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        
        {/* TIÊU ĐỀ */}
        <div className={styles.header}>
          <div className={styles.logoCircle}>
            <span className="material-symbols-outlined" style={{ fontSize: '24px', color: '#d4af37' }}>lock_reset</span>
          </div>
          <h1 className={styles.title}>LẤY LẠI MẬT KHẨU</h1>
          <p className={styles.subtitle}>HỆ THỐNG QUẢN TRỊ</p>
        </div>

        {!isSubmitted ? (
          /* GIAO DIỆN NHẬP EMAIL */
          <form onSubmit={handleSubmit} className={styles.form}>
            <p className={styles.instruction}>
              Vui lòng nhập địa chỉ email liên kết với tài khoản quản trị của bạn. Chúng tôi sẽ gửi một liên kết để đặt lại mật khẩu.
            </p>

            <div className={styles.inputGroup}>
              <span className={`material-symbols-outlined ${styles.iconLeft}`}>mail</span>
              <input 
                type="email" 
                placeholder="Admin Email" 
                className={styles.inputControl}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {/* Hiển thị lỗi nếu email không tồn tại */}
            {errorMsg && <div style={{ color: '#ef4444', fontSize: '13px', marginTop: '0.5rem', textAlign: 'center' }}>{errorMsg}</div>}

            <button type="submit" className={styles.submitBtn} disabled={isLoading}>
              {isLoading ? 'ĐANG XỬ LÝ...' : (
                <>GỬI YÊU CẦU <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>send</span></>
              )}
            </button>
          </form>
        ) : (
          /* GIAO DIỆN THÔNG BÁO GỬI THÀNH CÔNG */
          <div className={styles.successBox}>
            <span className="material-symbols-outlined" style={{ fontSize: '48px', color: '#00b050', marginBottom: '1rem' }}>mark_email_read</span>
            <h3 style={{ color: '#fff', margin: '0 0 0.5rem 0' }}>Đã gửi Email!</h3>
            <p style={{ color: '#9ca3af', fontSize: '14px', lineHeight: '1.5', margin: 0 }}>
              Nếu email <strong>{email}</strong> tồn tại trong hệ thống, bạn sẽ nhận được hướng dẫn khôi phục mật khẩu trong ít phút.
            </p>
          </div>
        )}

        {/* NÚT QUAY LẠI */}
        <div className={styles.backRow}>
          <button 
            type="button" 
            className={styles.backBtn} 
            onClick={() => navigate('/admin')}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>arrow_back</span>
            Quay lại trang Đăng nhập
          </button>
        </div>

      </div>
    </div>
  );
}