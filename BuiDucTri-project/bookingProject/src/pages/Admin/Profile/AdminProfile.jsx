import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../../components/Admin/Layout/AdminLayout';
import styles from './AdminProfile.module.css';

export default function AdminProfile() {
  const navigate = useNavigate();
  
  // 1. STATE LƯU TRỮ DỮ LIỆU TỪ MONGODB
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // 2. KÉO DỮ LIỆU TỪ BACKEND
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:8000/api/users/profile', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const result = await response.json();
        if (result.success) {
          setProfile(result.data);
        }
      } catch (error) {
        console.error('Lỗi kết nối Backend tải hồ sơ:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, []);

  // Helper lấy 2 chữ cái đầu làm Avatar
  const getInitials = (name) => {
    if (!name) return 'AD';
    const words = name.trim().split(' ');
    if (words.length >= 2) return (words[0][0] + words[words.length - 1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  if (isLoading) {
    return (
      <AdminLayout activeItem="profile">
        <div style={{ padding: '3rem', textAlign: 'center', color: '#d4af37' }}>Đang tải thông tin hồ sơ...</div>
      </AdminLayout>
    );
  }

  // Fallback nếu không có data
  if (!profile) {
    return (
      <AdminLayout activeItem="profile">
        <div style={{ padding: '3rem', textAlign: 'center', color: '#ef4444' }}>Không thể tải hồ sơ lúc này.</div>
      </AdminLayout>
    );
  }

  // Format dữ liệu hiển thị
  const roleDisplay = profile.role === 'ADMIN' ? 'SYSTEM ADMIN' : profile.role === 'LE_TAN' ? 'LỄ TÂN / FD MANAGER' : 'GENERAL MANAGER';
  const departmentDisplay = profile.role === 'ADMIN' ? 'Phòng Công Nghệ IT' : profile.role === 'LE_TAN' ? 'Tiền Sảnh (Front Desk)' : 'Ban Giám Đốc';
  const shortId = `NV-${profile._id.substring(profile._id.length - 4).toUpperCase()}`;
  const joinDate = new Date(profile.createdAt).toLocaleDateString('vi-VN');

  return (
    <AdminLayout activeItem="profile">
      <div className={styles.profileWrapper}>
        
        {/* KHỐI BANNER PHÍA TRÊN & AVATAR CHÍNH GIỮA */}
        <div className={styles.upperBg}>
          <div className={styles.avatarContainer}>
            {/* Chèn chữ cái đầu vào Avatar */}
            <div className={styles.avatarBig} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '36px', color: '#fff', fontWeight: 'bold' }}>
              {getInitials(profile.hoTen)}
            </div>
            <button type="button" className={styles.camBtn}>
              <span className="material-symbols-outlined">photo_camera</span>
            </button>
          </div>
        </div>

        {/* TÊN VÀ TRẠNG THÁI TÀI KHOẢN */}
        <div className={styles.profileMeta}>
          <h2 className={styles.adminName}>{profile.hoTen.toUpperCase()}</h2>
          <div className={styles.badgeRow}>
            <span className={styles.roleBadge}>{roleDisplay}</span>
            <span className={styles.statusBadge}>
              <span className={styles.dot}></span> {profile.trangThai === 'HOAT_DONG' ? 'ACTIVE STATUS' : 'LOCKED'}
            </span>
          </div>
        </div>

        {/* LƯỚI THÔNG TIN CHI TIẾT (GRID 2 CỘT) */}
        <div className={styles.infoGrid}>
          
          {/* Cột 1: Thông tin cơ bản */}
          <div className={styles.infoCard}>
            <h3 className={styles.cardTitle}>
              <span className="material-symbols-outlined">person</span> THÔNG TIN CƠ BẢN
            </h3>
            <div className={styles.cardBody}>
              <div className={styles.fieldRow}>
                <div className={styles.fieldItem}>
                  <label>MÃ NHÂN VIÊN</label>
                  <p>{shortId}</p>
                </div>
                <div className={styles.fieldItem}>
                  <label>NGÀY SINH</label>
                  <p>{profile.ngaySinh || 'Chưa cập nhật'}</p>
                </div>
              </div>
              <div className={styles.fieldItem}>
                <label>SỐ ĐIỆN THOẠI</label>
                <p>{profile.sdt || 'Chưa cập nhật'}</p>
              </div>
              <div className={styles.fieldItem}>
                <label>EMAIL NỘI BỘ</label>
                <p>{profile.email}</p>
              </div>
              <div className={styles.fieldItem}>
                <label>ĐỊA CHỈ</label>
                <p>{profile.diaChi || 'Chưa cập nhật'}</p>
              </div>
            </div>
          </div>

          {/* Cột 2: Chi tiết công việc */}
          <div className={styles.infoCard}>
            <h3 className={styles.cardTitle}>
              <span className="material-symbols-outlined">business_center</span> CHI TIẾT CÔNG VIỆC
            </h3>
            <div className={styles.cardBody}>
              <div className={styles.fieldItem}>
                <label>PHÒNG BAN</label>
                <p>{departmentDisplay}</p>
              </div>
              <div className={styles.fieldItem}>
                <label>NGÀY VÀO LÀM</label>
                <p>{joinDate}</p>
              </div>
              <div className={styles.fieldItem}>
                <label>HỢP ĐỒNG</label>
                <p>Dài hạn (Vô thời hạn)</p>
              </div>
              <div className={styles.fieldItem}>
                <label>QUẢN LÝ TRỰC TIẾP</label>
                <p>Hotel Owner / General Manager</p>
              </div>
            </div>
          </div>
        </div>

        {/* KHỐI TÀI KHOẢN & BẢO MẬT (DƯỚI CÙNG) */}
        <div className={styles.securityCard}>
          <div className={styles.securityHeader}>
            <h3 className={styles.cardTitle}>
              <span className="material-symbols-outlined">verified_user</span> TÀI KHOẢN & BẢO MẬT
            </h3>
            <button type="button" className={styles.btnChangePassword} onClick={() => navigate('/admin/profile/edit')}>ĐỔI MẬT KHẨU</button>
          </div>
          <div className={styles.securityGrid}>
            <div className={styles.fieldItem}>
              <label>TÊN ĐĂNG NHẬP</label>
              <p>{profile.email}</p>
            </div>
            <div className={styles.fieldItem}>
              <label>LẦN ĐĂNG NHẬP CUỐI</label>
              <p>Phiên hiện tại</p>
            </div>
            <div className={styles.fieldItem}>
              <label>QUYỀN TRUY CẬP</label>
              <p className={styles.goldLink}>View System Permissions</p>
            </div>
          </div>
        </div>

        {/* NÚT BẤM CHUYỂN SANG TRANG CHỈNH SỬA */}
        <div className={styles.actionRow}>
          <button 
            type="button" 
            className={styles.btnEditProfile} 
            onClick={() => navigate('/admin/profile/edit')}
          >
            <span className="material-symbols-outlined">edit</span> CHỈNH SỬA HỒ SƠ
          </button>
        </div>

      </div>
    </AdminLayout>
  );
}