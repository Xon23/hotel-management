import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './ForgotPassword.module.css';

export default function ForgotPassword() {
  const navigate = useNavigate();

  // 1. CÁC STATE QUẢN LÝ FORM VÀ BẢO VỆ CHỐNG LỖI
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // 2. HÀM XỬ LÝ KHÔI PHỤC MẬT KHẨU KẾT NỐI DATABASE
  const handleReset = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });

      const data = await response.json();

      if (data.success) {
        // Gõ đúng email có trên cơ sở dữ liệu
        setSuccessMsg(`Hệ thống đã gửi liên kết khôi phục mật khẩu. Vui lòng kiểm tra hòm thư của bạn!`);
        setEmail(''); // Xóa trắng ô input sau khi thành công
      } else {
        // Email không tồn tại
        setErrorMsg(data.message || 'Địa chỉ email này chưa được đăng ký trong hệ thống!');
      }
    } catch (error) {
      // Đề phòng sập mạng hoặc Backend chưa bật
      setErrorMsg('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng!');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.authPage}>
      <header className={styles.authHeader}>
        <span onClick={() => navigate('/')} className={styles.brandLink}>The Imperial Hanoi</span>
      </header>

      <main className={styles.formCard}>
        <h1 className={styles.formTitle}>Khôi phục mật khẩu</h1>
        
        {/* THÔNG BÁO THÀNH CÔNG (HIỂN THỊ ĐỘNG) */}
        {successMsg ? (
          <div style={{ backgroundColor: '#f0fdf4', color: '#16a34a', padding: '12px', borderRadius: '8px', border: '1px solid #bbf7d0', fontSize: '14px', lineHeight: '1.5', marginBottom: '1.5rem', textAlign: 'center' }}>
            <span className="material-symbols-outlined" style={{ verticalAlign: 'middle', marginRight: '6px' }}>check_circle</span>
            {successMsg}
          </div>
        ) : (
          <p className={styles.formSubtitle}>Nhập email của bạn, chúng tôi sẽ gửi liên kết tạo mật khẩu mới qua hòm thư.</p>
        )}

        {/* THÔNG BÁO LỖI (HIỂN THỊ ĐỘNG) */}
        {errorMsg && (
          <div style={{ backgroundColor: '#fef2f2', color: '#dc2626', padding: '10px', borderRadius: '8px', border: '1px solid #fecaca', fontSize: '13px', marginBottom: '1rem', textAlign: 'center' }}>
            <span className="material-symbols-outlined" style={{ verticalAlign: 'middle', marginRight: '6px', fontSize: '18px' }}>error</span>
            {errorMsg}
          </div>
        )}

        {/* Chỉ hiện Form nếu chưa gửi thành công */}
        {!successMsg && (
          <form onSubmit={handleReset}>
            <div className={styles.inputGroup}>
              <label className={styles.label}>Email đã đăng ký</label>
              <input 
                className={styles.inputControl} 
                type="email" 
                placeholder="VD: nguyenvana@example.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                required 
              />
            </div>

            <button type="submit" className={styles.submitBtn} disabled={isLoading}>
              {isLoading ? 'Đang xử lý...' : (
                <>Gửi liên kết <span className="material-symbols-outlined">mail</span></>
              )}
            </button>
          </form>
        )}

        <div className={styles.footerLink} style={{ marginTop: '1.5rem' }}>
          Nhớ mật khẩu rồi? <span onClick={() => navigate('/login')}>Quay lại đăng nhập</span>
        </div>
      </main>
    </div>
  );
}