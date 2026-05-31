import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import styles from './Login.module.css';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation(); 
  
  // 📍 TÍN HIỆU ĐIỀU HƯỚNG: Lấy trang trước đó khách đang đứng, nếu không có thì mặc định về Home
  const from = location.state?.from || '/';

  const [showPassword, setShowPassword] = useState(false);

  const [account, setAccount] = useState(''); 
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: account.trim(), 
          matKhau: password
        })
      });

      const data = await response.json();

      if (data.success) {
        localStorage.setItem('token', data.token);
        // Lưu data.data thay vì data.user để khớp với cấu trúc Backend chuẩn
        localStorage.setItem('user', JSON.stringify(data.data || data.user)); 
        localStorage.setItem('isLoggedIn', 'true'); 

        // 📍 ĐIỀU HƯỚNG THÔNG MINH TRẢ KHÁCH VỀ ĐÚNG CHỖ
        navigate(from);
      } else {
        setErrorMsg(data.message || 'Tên đăng nhập hoặc mật khẩu không chính xác!');
      }
    } catch (error) {
      setErrorMsg('Không thể kết nối đến máy chủ hệ thống. Vui lòng thử lại sau!');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.loginContainer}>
      <div className={styles.imageSection}>
        <img 
          alt="Luxury hotel lobby" 
          className={styles.coverImage} 
          src="https://images.pexels.com/photos/189296/pexels-photo-189296.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1"
        />
        <div className={styles.imageOverlay}>
          <h2 className={styles.overlayTitle}>Trải nghiệm lưu trú<br/>đẳng cấp.</h2>
          <p className={styles.overlayText}>
            Khám phá không gian tinh tế và dịch vụ chuẩn 5 sao tại trung tâm thủ đô Hà Nội.
          </p>
        </div>
      </div>

      <div className={styles.formSection}>
        <button className={styles.backButton} onClick={() => navigate('/')} disabled={isLoading}>
          <span className="material-symbols-outlined" style={{ fontSize: '24px' }}>arrow_back</span>
        </button>

        <div className={styles.formWrapper}>
          <div className={styles.formHeader}>
            <span className={`material-symbols-outlined ${styles.hotelIcon}`}>apartment</span>
            <h1 className={styles.title}>Đăng nhập</h1>
            <p className={styles.subtitle}>Chào mừng bạn quay lại The Imperial Hanoi.</p>
          </div>

          {errorMsg && (
            <div style={{ backgroundColor: '#fef2f2', color: '#dc2626', padding: '10px 12px', borderRadius: '8px', border: '1px solid #fecaca', fontSize: '13px', marginBottom: '1.25rem', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>error</span>
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className={styles.inputGroup}>
              <label className={styles.label}>Email hoặc Số điện thoại</label>
              <input 
                className={styles.inputControl} 
                type="text" 
                placeholder="Nhập email hoặc số điện thoại" 
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                disabled={isLoading}
                required
              />
            </div>

            <div className={styles.inputGroup}>
              <div className={styles.labelFlex}>
                <label className={styles.label}>Mật khẩu</label>
                <span onClick={() => !isLoading && navigate('/forgot-password')} className={styles.forgotLink} style={{ cursor: isLoading ? 'not-allowed' : 'pointer' }}>
                  Quên mật khẩu?
                </span>
              </div>
              <div className={styles.inputWrapper}>
                <input 
                  className={styles.inputControl} 
                  type={showPassword ? "text" : "password"} 
                  placeholder="Nhập mật khẩu" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  required
                />
                <button 
                  type="button" 
                  className={styles.showPasswordBtn}
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                >
                  {showPassword ? "Ẩn" : "Hiện"}
                </button>
              </div>
            </div>

            <button type="submit" className={styles.submitBtn} disabled={isLoading}>
              {isLoading ? 'Đang xử lý đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>

          <div className={styles.divider}>
            <div className={styles.dividerLine}></div>
            <span className={styles.dividerText}>Hoặc đăng nhập bằng</span>
            <div className={styles.dividerLine}></div>
          </div>

          <div className={styles.socialGrid}>
            <button className={styles.socialBtn} type="button" disabled={isLoading}>Google</button>
            <button className={styles.socialBtn} type="button" disabled={isLoading}>Facebook</button>
          </div>

          <div className={styles.registerLink}>
            Bạn chưa có tài khoản?{' '}
            <span 
              onClick={() => !isLoading && navigate('/register')} 
              style={{ cursor: isLoading ? 'not-allowed' : 'pointer', color: 'var(--primary)', fontWeight: '600' }}
            >
              Đăng ký ngay
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}