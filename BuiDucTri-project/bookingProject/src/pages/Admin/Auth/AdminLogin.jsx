import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './AdminLogin.module.css';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState(''); // Ở Backend chúng ta dùng email làm username
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Các state để bảo vệ và hiển thị lỗi
  const [isLoading, setIsLoading] = useState(false); 
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    try {
      // 1. Gọi API Backend
      const response = await fetch('http://localhost:8000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: username.trim(), // Backend yêu cầu 'email'
          matKhau: password       // Backend yêu cầu 'matKhau'
        })
      });

      const data = await response.json();

      if (data.success) {
        // 2. KIỂM TRA PHÂN QUYỀN CHẶT CHẼ
        // Chỉ cho phép Lễ Tân hoặc Admin truy cập trang này
        if (data.user.role !== 'ADMIN' && data.user.role !== 'LE_TAN') {
          setErrorMsg('Truy cập bị từ chối! Tài khoản không có quyền quản trị.');
          setIsLoading(false);
          return;
        }

        // 3. Đăng nhập thành công -> Lưu JWT Token và User Info
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        // 4. Chuyển hướng mượt mà
        navigate('/admin/dashboard'); 
      } else {
        // Sai pass hoặc email
        setErrorMsg(data.message || 'Tài khoản hoặc mật khẩu không chính xác!');
      }
    } catch (error) {
      // Lỗi do sập server hoặc mất mạng
      setErrorMsg('Không thể kết nối đến máy chủ. Vui lòng thử lại sau!');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.loginWrapper}>
      <div className={styles.loginCard}>
        
        {/* LOGO & TIÊU ĐỀ */}
        <div className={styles.header}>
          <h1 className={styles.title}>THE IMPERIAL</h1>
          <p className={styles.subtitle}>HANOI HOTEL</p>
          <div className={styles.logoCircle}>
            <span className="material-symbols-outlined" style={{ fontSize: '24px', color: '#d4af37' }}>diamond</span>
          </div>
        </div>

        {/* FORM ĐĂNG NHẬP */}
        <form onSubmit={handleLogin} className={styles.form}>
          
          {/* Hiển thị lỗi ngay trên UI */}
          {errorMsg && (
            <div style={{ color: '#ef4444', fontSize: '13px', marginBottom: '1rem', textAlign: 'center', backgroundColor: '#fef2f2', padding: '8px', borderRadius: '4px', border: '1px solid #fecaca' }}>
              {errorMsg}
            </div>
          )}

          {/* USERNAME */}
          <div className={styles.inputGroup}>
            <span className={`material-symbols-outlined ${styles.iconLeft}`}>person</span>
            <input 
              type="text" 
              placeholder="Email đăng nhập" 
              className={styles.inputControl}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          {/* PASSWORD */}
          <div className={styles.inputGroup}>
            <span className={`material-symbols-outlined ${styles.iconLeft}`}>lock</span>
            <input 
              type={showPassword ? "text" : "password"} 
              placeholder="Mật khẩu" 
              className={styles.inputControl}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading}
            />
            <span 
              className={`material-symbols-outlined ${styles.iconRight}`}
              onClick={() => !isLoading && setShowPassword(!showPassword)}
              style={{ cursor: isLoading ? 'not-allowed' : 'pointer' }}
            >
              {showPassword ? 'visibility' : 'visibility_off'}
            </span>
          </div>

          <button type="submit" className={styles.submitBtn} disabled={isLoading}>
            {isLoading ? 'ĐANG XỬ LÝ...' : (
              <>SIGN IN <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>login</span></>
            )}
          </button>

        </form>

        {/* LIÊN KẾT ĐIỀU HƯỚNG */}
        <div className={styles.linksRow}>
          <span 
            className={styles.link} 
            onClick={() => !isLoading && navigate('/admin/forgot-password')}
            style={{ cursor: isLoading ? 'not-allowed' : 'pointer' }}
          >
            Forgot Password?
          </span>
          <a href="#" className={styles.link} style={{ pointerEvents: isLoading ? 'none' : 'auto' }}>IT Support</a>
        </div>

        <div className={styles.footer}>
          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>security</span>
          SECURED SYSTEM
        </div>

      </div>
    </div>
  );
}