import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import styles from './Register.module.css'; 

export default function Register() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false); // State cho ô nhập lại MK

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState(''); // 📍 Biến lưu Mật khẩu nhập lại
  
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // 📍 KIỂM TRA MẬT KHẨU KHỚP NHAU
    if (password !== confirmPassword) {
      setErrorMsg("Mật khẩu nhập lại không khớp! Vui lòng kiểm tra lại.");
      return;
    }

    setIsLoading(true);

    let formattedPhone = phone.trim();
    if (formattedPhone.startsWith('0')) {
      formattedPhone = formattedPhone; 
    }

    try {
      const response = await fetch('http://localhost:8000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hoTen: fullName.trim(),
          email: email.trim().toLowerCase(),
          sdt: formattedPhone,
          matKhau: password,
          role: 'KHACH_HANG' 
        })
      });

      const data = await response.json();

      if (data.success) {
        setSuccessMsg("Đăng ký tài khoản thành công! Hệ thống đang chuyển hướng...");
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      } else {
        setErrorMsg(data.message || 'Đăng ký thất bại. Email hoặc Số điện thoại đã được sử dụng!');
        setIsLoading(false);
      }
    } catch (error) {
      setErrorMsg('Không thể kết nối đến máy chủ hệ thống. Vui lòng kiểm tra lại mạng hoặc server!');
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.authPage}>
      <header className={styles.authHeader}>
        <Link to="/" className={styles.brandLink}>The Imperial Hanoi</Link>
      </header>

      <main className={styles.formCard}>
        <h1 className={styles.formTitle}>Đăng ký tài khoản</h1>
        <p className={styles.formSubtitle}>Trải nghiệm dịch vụ lưu trú đẳng cấp.</p>

        {successMsg && (
          <div style={{ backgroundColor: '#f0fdf4', color: '#16a34a', padding: '12px', borderRadius: '8px', border: '1px solid #bbf7d0', fontSize: '14px', marginBottom: '1.25rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <span className="material-symbols-outlined">check_circle</span>
            {successMsg}
          </div>
        )}

        {errorMsg && (
          <div style={{ backgroundColor: '#fef2f2', color: '#dc2626', padding: '10px 12px', borderRadius: '8px', border: '1px solid #fecaca', fontSize: '13px', marginBottom: '1.25rem', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>error</span>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleRegister}>
          <div className={styles.inputGroup}>
            <label className={styles.label}>Họ và tên *</label>
            <input className={styles.inputControl} type="text" placeholder="VD: Nguyễn Văn A" value={fullName} onChange={(e) => setFullName(e.target.value)} disabled={isLoading || successMsg} required />
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.label}>Email *</label>
            <input className={styles.inputControl} type="email" placeholder="nguyenvana@example.com" value={email} onChange={(e) => setEmail(e.target.value)} disabled={isLoading || successMsg} required />
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.label}>Số điện thoại *</label>
            <div className={styles.inputWrapper}>
              <select className={styles.inputControl} style={{ width: '80px', padding: '0.75rem 0.5rem' }} disabled={isLoading || successMsg}><option>+84</option></select>
              <input className={styles.inputControl} type="tel" placeholder="0987 654 321" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={isLoading || successMsg} required />
            </div>
          </div>

          {/* Ô MẬT KHẨU */}
          <div className={styles.inputGroup}>
            <label className={styles.label}>Mật khẩu *</label>
            <div className={styles.inputWrapper} style={{ position: 'relative' }}>
              <input className={styles.inputControl} type={showPassword ? "text" : "password"} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} disabled={isLoading || successMsg} required />
              <button type="button" onClick={() => !isLoading && !successMsg && setShowPassword(!showPassword)} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: (isLoading || successMsg) ? 'not-allowed' : 'pointer', color: 'var(--on-surface-variant)' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>{showPassword ? "visibility" : "visibility_off"}</span>
              </button>
            </div>
          </div>

          {/* 📍 Ô NHẬP LẠI MẬT KHẨU */}
          <div className={styles.inputGroup}>
            <label className={styles.label}>Nhập lại mật khẩu *</label>
            <div className={styles.inputWrapper} style={{ position: 'relative' }}>
              <input className={styles.inputControl} type={showConfirmPassword ? "text" : "password"} placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} disabled={isLoading || successMsg} required />
              <button type="button" onClick={() => !isLoading && !successMsg && setShowConfirmPassword(!showConfirmPassword)} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: (isLoading || successMsg) ? 'not-allowed' : 'pointer', color: 'var(--on-surface-variant)' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>{showConfirmPassword ? "visibility" : "visibility_off"}</span>
              </button>
            </div>
          </div>

          <button type="submit" className={styles.submitBtn} disabled={isLoading || successMsg}>
            {isLoading ? 'Đang khởi tạo tài khoản...' : (
              <>Đăng ký <span className="material-symbols-outlined">arrow_forward</span></>
            )}
          </button>
        </form>

        <div className={styles.socialDivider}>
          <div className={styles.dividerLine}></div>
          <span className={styles.dividerText}>Hoặc đăng ký bằng</span>
          <div className={styles.dividerLine}></div>
        </div>

        <div className={styles.socialGrid}>
          <button className={styles.socialBtn} type="button" disabled={isLoading || successMsg}>Google</button>
          <button className={styles.socialBtn} type="button" disabled={isLoading || successMsg}>Facebook</button>
        </div>

        <div className={styles.footerLink}>
          Đã có tài khoản? <span onClick={() => !isLoading && !successMsg && navigate('/login')} style={{ cursor: 'pointer' }}>Đăng nhập</span>
        </div>

        <div className={styles.termsText}>
          Bằng việc đăng ký, bạn đồng ý với <u>Điều khoản dịch vụ</u> và <u>Chính sách bảo mật</u> của chúng tôi.
        </div>
      </main>
    </div>
  );
}