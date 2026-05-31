import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../../components/Client/Layout/Navbar/Navbar';
import Footer from '../../../components/Client/Layout/Footer/Footer';

export default function MyBookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');

  useEffect(() => {
    const fetchMyBookings = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Vui lòng đăng nhập để xem đơn đặt phòng!');
        navigate('/login');
        return;
      }
      try {
        const response = await fetch('http://localhost:8000/api/bookings/my-bookings', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await response.json();
        if (result.success) {
          setBookings(result.data);
        }
      } catch (error) {
        console.error("Lỗi lấy danh sách:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchMyBookings();
  }, [navigate]);

const filteredBookings = bookings.filter((b) => {
  if (activeTab === 'ALL') return true;

  if (activeTab === 'UPCOMING') {
    return ['CHO_XAC_NHAN', 'DA_XAC_NHAN'].includes(b.trangThaiBooking);
  }

  if (activeTab === 'COMPLETED') {
    return ['DANG_LUU_TRU', 'DA_TRA_PHONG'].includes(b.trangThaiBooking);
  }

  if (activeTab === 'CANCELLED') {
    return [
      'CHO_XAC_NHAN_HUY',
      'DANG_XU_LY_HOAN_TIEN',
      'DA_HUY',
    ].includes(b.trangThaiBooking);
  }

  return true;
});


const getStatusBadge = (status) => {
  switch (status) {
    case 'CHO_XAC_NHAN':
      return (
        <span style={{ padding: '6px 12px', backgroundColor: '#fef3c7', color: '#92400e', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' }}>
          Chờ xác nhận
        </span>
      );

    case 'DA_XAC_NHAN':
      return (
        <span style={{ padding: '6px 12px', backgroundColor: '#dbeafe', color: '#1d4ed8', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' }}>
          Sắp tới
        </span>
      );

    case 'DANG_LUU_TRU':
      return (
        <span style={{ padding: '6px 12px', backgroundColor: '#dcfce7', color: '#16a34a', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' }}>
          Đang ở
        </span>
      );

    case 'DA_TRA_PHONG':
      return (
        <span style={{ padding: '6px 12px', backgroundColor: '#f3f4f6', color: '#4b5563', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' }}>
          Đã hoàn thành
        </span>
      );

    case 'CHO_XAC_NHAN_HUY':
      return (
        <span style={{ padding: '6px 12px', backgroundColor: '#ffedd5', color: '#c2410c', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' }}>
          Chờ duyệt hủy
        </span>
      );

    case 'DANG_XU_LY_HOAN_TIEN':
      return (
        <span style={{ padding: '6px 12px', backgroundColor: '#e0f2fe', color: '#0369a1', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' }}>
          Đang hoàn tiền
        </span>
      );

    case 'DA_HUY':
      return (
        <span style={{ padding: '6px 12px', backgroundColor: '#fee2e2', color: '#dc2626', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' }}>
          Đã hủy
        </span>
      );

    default:
      return null;
  }
};

  const REFUND_RATE_AFTER_48H = 50;

const getBookingTotal = (booking) => {
  return Number(
    booking?.thanhToan?.tongTienPhaiTra ||
    booking?.thanhToan?.tongTien ||
    booking?.tongTien ||
    0
  );
};

const getHoursBeforeCheckIn = (ngayNhanPhong) => {
  const now = new Date();
  const checkInDate = new Date(ngayNhanPhong);

  if (Number.isNaN(checkInDate.getTime())) return 0;

  return Math.floor(
    (checkInDate.getTime() - now.getTime()) / (1000 * 60 * 60)
  );
};

const canRequestCancel = (booking) => {
  const statusCanCancel = ['CHO_XAC_NHAN', 'DA_XAC_NHAN'].includes(
    booking?.trangThaiBooking
  );

  const hoursBeforeCheckIn = getHoursBeforeCheckIn(booking?.ngayNhanPhong);

  return statusCanCancel && hoursBeforeCheckIn > 0;
};

const calculateRefundPreview = (booking) => {
  const totalAmount = getBookingTotal(booking);
  const hoursBeforeCheckIn = getHoursBeforeCheckIn(booking?.ngayNhanPhong);

  let refundRate = 0;

  if (hoursBeforeCheckIn >= 48) {
    refundRate = 100;
  } else if (hoursBeforeCheckIn > 0) {
    refundRate = REFUND_RATE_AFTER_48H;
  } else {
    refundRate = 0;
  }

  const refundAmount = Math.round((totalAmount * refundRate) / 100);

  return {
    totalAmount,
    hoursBeforeCheckIn,
    refundRate,
    refundAmount,
  };
};

const formatCurrency = (value) => {
  return Number(value || 0).toLocaleString('vi-VN') + ' đ';
};

  return (
    <div style={{ backgroundColor: '#f9fafb', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      
      <main style={{ flex: 1, maxWidth: '1000px', margin: '0 auto', width: '100%', padding: '3rem 1rem' }}>
        <h1 style={{ fontSize: '32px', fontFamily: 'serif', color: '#111827', marginBottom: '0.5rem' }}>Đơn đặt phòng của tôi</h1>
        <p style={{ color: '#6b7280', marginBottom: '2rem' }}>Quản lý lịch sử và các đơn đặt phòng sắp tới của bạn tại The Imperial Hanoi.</p>

        <div style={{ display: 'flex', gap: '2rem', borderBottom: '1px solid #e5e7eb', marginBottom: '2rem' }}>
          {[{ id: 'ALL', label: 'Tất cả' }, { id: 'UPCOMING', label: 'Sắp tới' }, { id: 'COMPLETED', label: 'Đã hoàn thành' }, { id: 'CANCELLED', label: 'Đã hủy' }].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{ padding: '0 0 1rem 0', background: 'none', border: 'none', borderBottom: activeTab === tab.id ? '2px solid #111827' : '2px solid transparent', color: activeTab === tab.id ? '#111827' : '#6b7280', fontWeight: activeTab === tab.id ? 'bold' : 'normal', fontSize: '16px', cursor: 'pointer' }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>Đang tải dữ liệu...</div>
        ) : filteredBookings.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '5rem 0', color: '#6b7280' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '48px', opacity: 0.5, marginBottom: '1rem' }}>inbox</span>
            <p>Không có đơn đặt phòng nào trong mục này.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {filteredBookings.map(b => (
              <div key={b._id} style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                
                <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f9fafb' }}>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <span style={{ fontWeight: 'bold', color: '#111827' }}>Mã: {b.maBooking}</span>
                    <span style={{ fontSize: '13px', color: '#6b7280' }}>Đặt lúc: {new Date(b.createdAt).toLocaleDateString('vi-VN')}</span>
                  </div>
                  {getStatusBadge(b.trangThaiBooking)}
                </div>

                <div style={{ padding: '1.5rem', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                  <img src={b.phongId?.hinhAnh?.[0] || "https://images.pexels.com/photos/164595/pexels-photo-164595.jpeg"} alt="Room" style={{ width: '200px', height: '140px', objectFit: 'cover', borderRadius: '8px' }} />
                  
                  <div style={{ flex: 1, minWidth: '300px' }}>
                    <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '20px', color: '#111827' }}>{b.phongId?.maPhong} - {b.phongId?.loaiPhong?.tenLoai || 'Phòng Khách Sạn'}</h3>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
                      <div>
                        <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#6b7280', fontWeight: 'bold' }}>NHẬN PHÒNG</p>
                        <p style={{ margin: 0, color: '#111827', fontWeight: '500' }}>
                          {new Date(b.ngayNhanPhong).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - {new Date(b.ngayNhanPhong).toLocaleDateString('vi-VN')}
                        </p>
                      </div>
                      <div>
                        <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#6b7280', fontWeight: 'bold' }}>TRẢ PHÒNG</p>
                        <p style={{ margin: 0, color: '#111827', fontWeight: '500' }}>
                          {new Date(b.ngayTraPhong).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - {new Date(b.ngayTraPhong).toLocaleDateString('vi-VN')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div style={{ borderLeft: '1px dashed #d1d5db', paddingLeft: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-end', minWidth: '150px' }}>
                    <p style={{ margin: '0 0 4px 0', fontSize: '13px', color: '#6b7280' }}>Tổng thanh toán</p>
                    <p style={{ margin: '0 0 1rem 0', fontSize: '22px', fontWeight: 'bold', color: '#16a34a' }}>
                      {formatCurrency(getBookingTotal(b))}
                    </p>

                    {/* 📍 NÚT XEM HÓA ĐƠN ĐƯỢC THÊM VÀO ĐÂY */}
                    <button 
                      onClick={() => navigate('/booking-success', { state: { bookingData: b } })}
                      style={{ width: '100%', padding: '8px 16px', backgroundColor: '#111827', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s', marginBottom: '8px' }}
                    >
                      Xem hóa đơn
                    </button>

                    {canRequestCancel(b) && (() => {
                      const refundPreview = calculateRefundPreview(b);

                      return (
                        <>
                          <div
                            style={{
                              width: '100%',
                              marginBottom: '8px',
                              padding: '8px 10px',
                              backgroundColor: '#fff7ed',
                              border: '1px solid #fed7aa',
                              borderRadius: '6px',
                              fontSize: '12px',
                              color: '#9a3412',
                              lineHeight: '1.4',
                              textAlign: 'left',
                            }}
                          >
                            <strong>Dự kiến hoàn:</strong> {formatCurrency(refundPreview.refundAmount)}
                            <br />
                            Tỷ lệ hoàn: {refundPreview.refundRate}% · Còn {refundPreview.hoursBeforeCheckIn} giờ trước check-in
                          </div>

                          <button
                            onClick={() =>
                              navigate('/cancel-booking', {
                                state: {
                                  bookingId: b.maBooking,
                                  bookingData: b,
                                  refundPreview,
                                },
                              })
                            }
                            style={{
                              width: '100%',
                              padding: '8px 16px',
                              backgroundColor: '#fff',
                              color: '#dc2626',
                              border: '1px solid #dc2626',
                              borderRadius: '6px',
                              fontSize: '13px',
                              fontWeight: 'bold',
                              cursor: 'pointer',
                            }}
                          >
                            Yêu cầu hủy phòng
                          </button>
                        </>
                      );
                    })()}


                  </div>
                </div>

              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}