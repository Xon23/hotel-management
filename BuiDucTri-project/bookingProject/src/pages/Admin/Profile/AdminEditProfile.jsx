import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './AdminEditProfile.module.css';

export default function AdminEditProfile() {
  const navigate = useNavigate();

  // STATES CHỨA DỮ LIỆU FORM
  const [formData, setFormData] = useState({
    hoTen: '',
    ngaySinh: '',
    sdt: '',
    diaChi: '',
    email: '',
    role: '',
    idUser: '' // ID cắt ngắn hiển thị cho đẹp
  });

  const [passwords, setPasswords] = useState({
    matKhauHienTai: '',
    matKhauMoi: ''
  });

  const [isLoading, setIsLoading] = useState(true);

  // KÉO DỮ LIỆU HỒ SƠ TỪ BACKEND
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:8000/api/users/profile', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const result = await response.json();
        if (result.success) {
          const user = result.data;
          setFormData({
            hoTen: user.hoTen || '',
            ngaySinh: user.ngaySinh || '',
            sdt: user.sdt || '',
            diaChi: user.diaChi || '',
            email: user.email || '',
            role: user.role || 'ADMIN',
            idUser: `NV-${user._id.substring(user._id.length - 4).toUpperCase()}`
          });
        }
      } catch (error) {
        console.error('Lỗi tải hồ sơ cá nhân:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, []);

  // XỬ LÝ LƯU THAY ĐỔI
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      
      // Ghép cục data cần gửi đi
      const payload = {
        hoTen: formData.hoTen,
        ngaySinh: formData.ngaySinh,
        sdt: formData.sdt,
        diaChi: formData.diaChi,
      };

      // Chỉ gửi mật khẩu nếu người dùng có gõ vào ô mật khẩu mới
      if (passwords.matKhauMoi.trim() !== '') {
        payload.matKhauHienTai = passwords.matKhauHienTai;
        payload.matKhauMoi = passwords.matKhauMoi;
      }

      const response = await fetch('http://localhost:8000/api/users/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(payload)
      });

      const result = await response.json();
      
      if (result.success) {
        // Lưu ngược lại thông tin mới vào LocalStorage để các Header tự cập nhật tên
        localStorage.setItem('user', JSON.stringify(result.data));
        alert('Cập nhật hồ sơ thành công!');
        navigate('/admin/profile'); // Đóng hộp thoại
      } else {
        alert(result.message || 'Lỗi cập nhật hồ sơ!');
      }
    } catch (error) {
      alert('Lỗi kết nối đến máy chủ Backend!');
    }
  };

  // Helper lấy 2 chữ cái đầu của tên làm Avatar
  const getInitials = (name) => {
    if (!name) return 'AD';
    const words = name.trim().split(' ');
    if (words.length >= 2) return (words[0][0] + words[words.length - 1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  if (isLoading) {
    return (
      <div className={styles.overlayBg}>
        <div className={styles.modalCard} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
          <p style={{ color: '#d4af37' }}>Đang tải hồ sơ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.overlayBg}>
      <div className={styles.modalCard}>
        
        {/* HEADER CỦA HỘP THOẠI MODAL */}
        <div className={styles.modalHeader}>
          <div className={styles.headerTitleArea}>
            <div className={styles.headerTitleRow}>
              <span className="material-symbols-outlined" style={{color: '#d4af37', fontSize: '20px'}}>manage_accounts</span>
              <h3>CẬP NHẬT HỒ SƠ NHÂN VIÊN</h3>
              <span className={styles.idBadge}>{formData.idUser}</span>
            </div>
            <p className={styles.headerSub}>THAY ĐỔI ẢNH ĐẠI DIỆN, THÔNG TIN CÁ NHÂN VÀ MẬT KHẨU</p>
          </div>
          <button type="button" className={styles.btnCloseModal} onClick={() => navigate('/admin/profile')}>×</button>
        </div>

        {/* KHU VỰC ẢNH ĐẠI DIỆN TRONG MODAL */}
        <div className={styles.modalAvatarArea}>
          <div className={styles.avatarCircle}>{getInitials(formData.hoTen)}</div>
          <h4 className={styles.modalName}>{formData.hoTen.toUpperCase()}</h4>
          <span className={styles.modalRoleBadge}>{formData.role === 'ADMIN' ? 'SYSTEM ADMIN' : 'GENERAL MANAGER'}</span>
        </div>

        {/* KHU VỰC ĐIỀN THÔNG TIN FORM */}
        <form className={styles.modalForm} onSubmit={handleSaveProfile}>
          <div className={styles.formGrid}>
            
            {/* CỘT BÊN TRÁI: THÔNG TIN CÁ NHÂN */}
            <div className={styles.formColumn}>
              <h5 className={styles.columnSectionTitle}>
                <span className="material-symbols-outlined">person</span> THÔNG TIN CÁ NHÂN
              </h5>
              <div className={styles.formGroup}>
                <label>HỌ VÀ TÊN (*)</label>
                <input type="text" className={styles.inputControl} value={formData.hoTen} onChange={(e) => setFormData({...formData, hoTen: e.target.value})} required />
              </div>
              <div className={styles.formRowInline}>
                <div className={styles.formGroup}>
                  <label>NGÀY SINH</label>
                  <input type="text" placeholder="DD/MM/YYYY" className={styles.inputControl} value={formData.ngaySinh} onChange={(e) => setFormData({...formData, ngaySinh: e.target.value})} />
                </div>
                <div className={styles.formGroup}>
                  <label>SỐ ĐIỆN THOẠI</label>
                  <input type="text" className={styles.inputControl} value={formData.sdt} onChange={(e) => setFormData({...formData, sdt: e.target.value})} />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label>ĐỊA CHỈ LIÊN HỆ</label>
                <input type="text" className={styles.inputControl} value={formData.diaChi} onChange={(e) => setFormData({...formData, diaChi: e.target.value})} />
              </div>
            </div>

            {/* CỘT BÊN PHẢI: DỮ LIỆU CÔNG VIỆC & KHỐI ĐỔI MẬT KHẨU */}
            <div className={styles.formColumn}>
              <h5 className={styles.columnSectionTitle}>
                <span className="material-symbols-outlined">badge</span> DỮ LIỆU CÔNG VIỆC
              </h5>
              <div className={styles.formGroup}>
                <label>EMAIL NỘI BỘ</label>
                <input type="email" className={styles.inputControlDisabled} value={formData.email} disabled title="Email không thể tự đổi" />
              </div>
              <div className={styles.formGroup}>
                <label>PHÒNG BAN</label>
                <input type="text" value={formData.role === 'ADMIN' ? "Phòng Công Nghệ IT" : "Ban Giám Đốc"} disabled className={styles.inputControlDisabled} />
              </div>

              <h5 className={styles.columnSectionTitle} style={{marginTop: '1.25rem'}}>
                <span className="material-symbols-outlined">lock_reset</span> THAY ĐỔI MẬT KHẨU
              </h5>
              <div className={styles.formGroup}>
                <input type="password" placeholder="Mật khẩu hiện tại (Bỏ trống nếu không đổi)" className={styles.inputControl} value={passwords.matKhauHienTai} onChange={(e) => setPasswords({...passwords, matKhauHienTai: e.target.value})} />
              </div>
              <div className={styles.formGroup}>
                <input type="password" placeholder="Mật khẩu mới" className={styles.inputControl} value={passwords.matKhauMoi} onChange={(e) => setPasswords({...passwords, matKhauMoi: e.target.value})} />
              </div>
            </div>

          </div>

          <div className={styles.modalActions}>
            <button type="button" className={styles.btnModalCancel} onClick={() => navigate('/admin/profile')}>
              HỦY BỎ
            </button>
            <button type="submit" className={styles.btnModalSave}>
              <span className="material-symbols-outlined" style={{fontSize: '16px'}}>save</span> LƯU THAY ĐỔI
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}