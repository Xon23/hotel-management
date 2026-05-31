import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../../components/Client/Layout/Navbar/Navbar';
import Footer from '../../../components/Client/Layout/Footer/Footer';

export default function MyAccount() {
  const navigate = useNavigate();
  
  // State lưu trữ tạm thời (chỉ dùng hiển thị khi đang gõ)
  const [formData, setFormData] = useState({
    hoTen: '',
    email: '',
    sdt: '',
    ngaySinh: '',
    diaChi: '',
    cccd: '' // 📍 Bổ sung CCCD cho đồng bộ Booking
  });

  const [isLoading, setIsLoading] = useState(false);

  // Kéo dữ liệu từ LocalStorage khi mới vào trang
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      navigate('/login');
    } else {
      const user = JSON.parse(storedUser);
      setFormData({
        hoTen: user.hoTen || '',
        email: user.email || '',
        sdt: user.sdt || '',
        ngaySinh: user.ngaySinh ? user.ngaySinh.split('T')[0] : '', // Chuyển định dạng ngày
        diaChi: user.diaChi || '',
        cccd: user.cccd || ''
      });
    }
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // 📍 HÀM LƯU THAY ĐỔI (Chỉ cập nhật khi bấm nút)
  const handleSaveChanges = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      // Gọi API cập nhật thông tin User trên DB (Bạn nhớ đảm bảo Backend có route này)
      const response = await fetch('http://localhost:8000/api/users/profile', {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();
      
      if (data.success) {
        // Cập nhật lại LocalStorage
        const currentUser = JSON.parse(localStorage.getItem('user'));
        const updatedUser = { ...currentUser, ...formData };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        alert("Đã lưu thay đổi thông tin thành công!");
      } else {
        alert(data.message || "Lỗi cập nhật thông tin!");
      }
    } catch (error) {
      alert("Không kết nối được với máy chủ!");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    if(window.confirm("Bạn có chắc chắn muốn đăng xuất?")) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/login');
    }
  };

  // Bóc chữ cái đầu làm Avatar
  const getAvatarInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length > 1) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <div style={{ backgroundColor: '#f3f4f6', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      
      <main style={{ flex: 1, maxWidth: '1100px', margin: '0 auto', width: '100%', padding: '3rem 1rem', display: 'flex', gap: '2rem', alignItems: 'flex-start' }}>
        
        {/* CỘT TRÁI: SIDEBAR THÔNG TIN NHANH */}
        <aside style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          <div style={{ backgroundColor: '#f9fafb', borderRadius: '12px', padding: '2rem 1.5rem', border: '1px solid #e5e7eb', textAlign: 'center' }}>
            <div style={{ width: '80px', height: '80px', backgroundColor: '#111827', color: '#fff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', fontWeight: 'bold', margin: '0 auto 1rem auto' }}>
              {getAvatarInitials(formData.hoTen)}
            </div>
            <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '20px', color: '#111827' }}>{formData.hoTen || 'Chưa cập nhật tên'}</h2>
            <p style={{ margin: '0 0 1.5rem 0', fontSize: '13px', color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>verified_user</span> Tài khoản khách hàng
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', textAlign: 'left', borderTop: '1px solid #e5e7eb', paddingTop: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#4b5563', fontSize: '14px' }}>
                <span className="material-symbols-outlined">mail</span> {formData.email}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#4b5563', fontSize: '14px' }}>
                <span className="material-symbols-outlined">phone_iphone</span> {formData.sdt || 'Chưa cập nhật SĐT'}
              </div>
            </div>
          </div>

          <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <button style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.5rem', backgroundColor: '#111827', color: '#fff', border: 'none', fontSize: '15px', fontWeight: 'bold', textAlign: 'left', cursor: 'pointer' }}>
              <span className="material-symbols-outlined">person</span> Thông tin cá nhân
            </button>
            <button onClick={() => navigate('/my-bookings')} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.5rem', backgroundColor: '#fff', color: '#4b5563', border: 'none', borderBottom: '1px solid #e5e7eb', fontSize: '15px', fontWeight: '500', textAlign: 'left', cursor: 'pointer' }}>
              <span className="material-symbols-outlined">history</span> Lịch sử đặt phòng
            </button>
            <button onClick={handleLogout} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.5rem', backgroundColor: '#fff', color: '#dc2626', border: 'none', fontSize: '15px', fontWeight: '500', textAlign: 'left', cursor: 'pointer' }}>
              <span className="material-symbols-outlined">logout</span> Đăng xuất
            </button>
          </div>

        </aside>

        {/* CỘT PHẢI: FORM CHỈNH SỬA */}
        <section style={{ flex: 1, backgroundColor: '#f9fafb', borderRadius: '12px', padding: '2.5rem', border: '1px solid #e5e7eb' }}>
          <h2 style={{ fontSize: '22px', color: '#111827', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '28px' }}>badge</span> Thông tin cơ bản
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            
            <div style={{ gridColumn: 'span 2' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>Họ và tên (*)</label>
              <input type="text" name="hoTen" value={formData.hoTen} onChange={handleChange} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #d1d5db', outline: 'none' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>Email (Tài khoản đăng nhập)</label>
              <input type="email" name="email" value={formData.email} disabled style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #d1d5db', backgroundColor: '#e5e7eb', color: '#6b7280', outline: 'none', cursor: 'not-allowed' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>Số điện thoại</label>
              <input type="tel" name="sdt" value={formData.sdt} onChange={handleChange} placeholder="Nhập số điện thoại..." style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #d1d5db', outline: 'none' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>Ngày sinh</label>
              <input type="date" name="ngaySinh" value={formData.ngaySinh} onChange={handleChange} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #d1d5db', outline: 'none', fontFamily: 'inherit' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>Căn cước công dân / Hộ chiếu</label>
              <input type="text" name="cccd" value={formData.cccd} onChange={handleChange} placeholder="Dùng để Check-in nhanh" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #d1d5db', outline: 'none' }} />
            </div>

            <div style={{ gridColumn: 'span 2' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>Địa chỉ liên hệ</label>
              <input type="text" name="diaChi" value={formData.diaChi} onChange={handleChange} placeholder="Nhập địa chỉ của bạn..." style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #d1d5db', outline: 'none' }} />
            </div>

          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '3rem' }}>
            <button onClick={() => navigate('/')} style={{ padding: '12px 24px', backgroundColor: '#e5e7eb', color: '#374151', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
              Trở về Trang chủ
            </button>
            <button onClick={handleSaveChanges} disabled={isLoading} style={{ padding: '12px 32px', backgroundColor: '#111827', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
              {isLoading ? 'ĐANG LƯU...' : 'Lưu thay đổi'}
            </button>
          </div>
          
        </section>

      </main>
      <Footer />
    </div>
  );
}