import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

import Navbar from '../../../components/Client/Layout/Navbar/Navbar';
import Footer from '../../../components/Client/Layout/Footer/Footer';

const API_BASE_URL = 'http://localhost:8000';

function formatCurrency(value) {
  return Number(value || 0).toLocaleString('vi-VN') + ' đ';
}

function formatDate(value) {
  if (!value) return '---';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '---';

  return date.toLocaleDateString('vi-VN');
}

function calculateNights(checkIn, checkOut) {
  const start = new Date(checkIn);
  const end = new Date(checkOut);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 0;
  }

  const diff = end.getTime() - start.getTime();

  if (diff <= 0) return 0;

  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function getHoursBeforeCheckIn(checkIn) {
  const now = new Date();
  const checkInDate = new Date(checkIn);

  if (Number.isNaN(checkInDate.getTime())) return 0;

  return Math.floor((checkInDate.getTime() - now.getTime()) / (1000 * 60 * 60));
}

function getPaymentLabel(code) {
  if (code === 'CHUYEN_KHOAN') return 'Chuyển khoản ngân hàng';
  if (code === 'THE') return 'Thẻ tín dụng / Thẻ ghi nợ';
  if (code === 'TIEN_MAT') return 'Tiền mặt';
  return code || '---';
}

function getPaymentPlanLabel(code) {
  if (code === 'DAT_COC_60') return 'Thanh toán trước 60%, còn lại trả tại quầy';
  if (code === 'THANH_TOAN_TOAN_BO') return 'Thanh toán toàn bộ';
  return code || '---';
}

function calculateRefundPreview(booking) {
  const thanhToan = booking?.thanhToan || {};

  const totalAfterDiscount = Number(thanhToan.tongTienPhaiTra || 0);

  let paidAmount = Number(thanhToan.soTienDaThanhToan || 0);

  if (!paidAmount && thanhToan.trangThaiThanhToan === 'DA_THANH_TOAN') {
    paidAmount = totalAfterDiscount;
  }

  const hoursBeforeCheckIn = getHoursBeforeCheckIn(booking?.ngayNhanPhong);

  const freeCancelHours = 24;
  const refundRateAfterDeadline = 50;

  let refundRate = 0;
  let refundAmount = 0;

  if (hoursBeforeCheckIn >= freeCancelHours) {
    refundRate = 100;
    refundAmount = paidAmount;
  } else if (hoursBeforeCheckIn > 0) {
    refundRate = refundRateAfterDeadline;

    const refundByOriginalOrder = Math.round(
      (totalAfterDiscount * refundRateAfterDeadline) / 100
    );

    refundAmount = Math.min(paidAmount, refundByOriginalOrder);
  } else {
    refundRate = 0;
    refundAmount = 0;
  }

  const cancelFee = Math.max(paidAmount - refundAmount, 0);

  return {
    totalAfterDiscount,
    paidAmount,
    hoursBeforeCheckIn,
    freeCancelHours,
    refundRate,
    refundAmount,
    cancelFee
  };
}

export default function CancelBooking() {
  const navigate = useNavigate();
  const location = useLocation();

  const bookingToCancel = location.state?.bookingId || null;

  const [booking, setBooking] = useState(null);
  const [isLoadingBooking, setIsLoadingBooking] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRequestSubmitted, setIsRequestSubmitted] = useState(false);

  const [reason, setReason] = useState('');
  const [customReason, setCustomReason] = useState('');

  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');

  const refundPreview = useMemo(() => {
    if (!booking) return null;

    return calculateRefundPreview(booking);
  }, [booking]);

  useEffect(() => {
    if (!bookingToCancel) {
      alert('Không tìm thấy dữ liệu đơn hàng cần hủy!');
      navigate('/my-bookings');
      return;
    }

    const fetchBookingDetail = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/bookings/${bookingToCancel}/invoice`);
        const result = await response.json();

        if (!response.ok || !result.success) {
          alert(result.message || 'Không tải được thông tin đơn đặt phòng!');
          navigate('/my-bookings');
          return;
        }

        const bookingData = result.data;

        setBooking(bookingData);

        if (bookingData?.khachHangId?.email) {
          setConfirmEmail(bookingData.khachHangId.email);
        }

        if (bookingData?.khachHangId?.hoTen) {
          setAccountName(String(bookingData.khachHangId.hoTen).toUpperCase());
        }
      } catch (error) {
        console.error('Lỗi tải thông tin booking:', error);
        alert('Lỗi kết nối máy chủ khi tải thông tin đơn!');
        navigate('/my-bookings');
      } finally {
        setIsLoadingBooking(false);
      }
    };

    fetchBookingDetail();
  }, [bookingToCancel, navigate]);

  const handleConfirmCancellation = async () => {
    if (!reason) {
      alert('Vui lòng chọn lý do hủy phòng!');
      return;
    }

    if (reason === 'Khác' && !customReason.trim()) {
      alert('Vui lòng nhập lý do hủy cụ thể!');
      return;
    }

    if (!bankName.trim() || !accountNumber.trim() || !accountName.trim()) {
      alert('Vui lòng nhập đầy đủ thông tin tài khoản nhận hoàn tiền!');
      return;
    }

    if (!confirmEmail.trim()) {
      alert('Vui lòng nhập email nhận thông báo xác nhận!');
      return;
    }

    const confirmMessage = [
      'Bạn chắc chắn muốn gửi yêu cầu hủy đơn này?',
      '',
      'Lưu ý: Sau bước này, đơn sẽ chuyển sang trạng thái CHỜ XỬ LÝ HỦY.',
      'Kế toán sẽ kiểm tra và xác nhận hoàn tiền sau.'
    ].join('\n');

    if (!window.confirm(confirmMessage)) {
      return;
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/api/bookings/${bookingToCancel}/cancel-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          lyDo: reason === 'Khác' ? customReason.trim() : reason,
          nganHangHoanTien: bankName.trim(),
          stkHoanTien: accountNumber.trim(),
          chuTaiKhoan: accountName.trim().toUpperCase(),
          emailXacNhan: confirmEmail.trim()
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(data.message || 'Lỗi gửi yêu cầu hủy phòng!');
        return;
      }

      setBooking(data.data || booking);
      setIsRequestSubmitted(true);
    } catch (error) {
      console.error('Lỗi gửi yêu cầu hủy:', error);
      alert('Lỗi kết nối đến hệ thống máy chủ!');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!bookingToCancel) return null;

  if (isLoadingBooking) {
    return (
      <div style={{ backgroundColor: '#f9fafb', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Navbar />

        <main
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '3rem 1rem'
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              padding: '2rem',
              boxShadow: '0 10px 30px rgba(0,0,0,0.05)'
            }}
          >
            Đang tải thông tin đơn đặt phòng...
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  const customer = booking?.khachHangId || {};
  const room = booking?.phongId || {};
  const payment = booking?.thanhToan || {};
  const services = Array.isArray(booking?.dichVuSuDung) ? booking.dichVuSuDung : [];

  const nights = calculateNights(booking?.ngayNhanPhong, booking?.ngayTraPhong);

  return (
    <div
      style={{
        backgroundColor: '#f9fafb',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <Navbar />

      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          padding: '3rem 1rem'
        }}
      >
        <div
          style={{
            backgroundColor: '#fff',
            width: '100%',
            maxWidth: '880px',
            borderRadius: '16px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.05)',
            overflow: 'hidden',
            border: '1px solid #e5e7eb'
          }}
        >
          {!isRequestSubmitted ? (
            <>
              <div
                style={{
                  padding: '2rem',
                  backgroundColor: '#fef2f2',
                  borderBottom: '1px solid #fee2e2',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '1rem'
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: '34px', color: '#dc2626' }}
                >
                  warning
                </span>

                <div>
                  <h1
                    style={{
                      margin: '0 0 0.5rem 0',
                      fontSize: '26px',
                      color: '#991b1b'
                    }}
                  >
                    Gửi yêu cầu hủy đặt phòng
                  </h1>

                  <p style={{ margin: 0, color: '#b91c1c', fontSize: '14px' }}>
                    Mã đặt phòng: <strong>{booking?.maBooking || bookingToCancel}</strong>
                  </p>

                  <p style={{ margin: '8px 0 0 0', color: '#7f1d1d', fontSize: '13px' }}>
                    Đây là bước gửi yêu cầu hủy. Đơn chỉ được hủy hoàn tất sau khi kế toán xác nhận hoàn tiền.
                  </p>
                </div>
              </div>

              <div style={{ padding: '2rem' }}>
                <section
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '14px',
                    padding: '1.5rem',
                    marginBottom: '1.5rem',
                    background: '#fff'
                  }}
                >
                  <h2
                    style={{
                      margin: '0 0 1rem 0',
                      fontSize: '20px',
                      color: '#111827'
                    }}
                  >
                    Thông tin đơn cần hủy
                  </h2>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '1rem'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', color: '#6b7280' }}>Phòng</div>
                      <strong>{room?.maPhong || '---'} - {room?.loaiPhong?.tenLoai || room?.loaiPhong?.ten || '---'}</strong>
                    </div>

                    <div>
                      <div style={{ fontSize: '13px', color: '#6b7280' }}>Khách hàng</div>
                      <strong>{customer?.hoTen || '---'}</strong>
                    </div>

                    <div>
                      <div style={{ fontSize: '13px', color: '#6b7280' }}>Ngày nhận phòng</div>
                      <strong>{formatDate(booking?.ngayNhanPhong)}</strong>
                    </div>

                    <div>
                      <div style={{ fontSize: '13px', color: '#6b7280' }}>Ngày trả phòng</div>
                      <strong>{formatDate(booking?.ngayTraPhong)}</strong>
                    </div>

                    <div>
                      <div style={{ fontSize: '13px', color: '#6b7280' }}>Số đêm</div>
                      <strong>{nights || '---'}</strong>
                    </div>

                    <div>
                      <div style={{ fontSize: '13px', color: '#6b7280' }}>Số khách</div>
                      <strong>{booking?.soKhach || '---'}</strong>
                    </div>

                    <div>
                      <div style={{ fontSize: '13px', color: '#6b7280' }}>Email khách hàng</div>
                      <strong>{customer?.email || '---'}</strong>
                    </div>

                    <div>
                      <div style={{ fontSize: '13px', color: '#6b7280' }}>Số điện thoại</div>
                      <strong>{customer?.sdt || '---'}</strong>
                    </div>
                  </div>
                </section>

                <section
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '14px',
                    padding: '1.5rem',
                    marginBottom: '1.5rem',
                    background: '#fff'
                  }}
                >
                  <h2
                    style={{
                      margin: '0 0 1rem 0',
                      fontSize: '20px',
                      color: '#111827'
                    }}
                  >
                    Chi tiết thanh toán và hoàn tiền dự kiến
                  </h2>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Tiền phòng</span>
                      <strong>{formatCurrency(payment?.tongTienPhong)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Dịch vụ thêm</span>
                      <strong>{formatCurrency(payment?.tongTienDichVu)}</strong>
                    </div>

                    {services.length > 0 && (
                      <div
                        style={{
                          borderTop: '1px dashed #d1d5db',
                          borderBottom: '1px dashed #d1d5db',
                          padding: '10px 0',
                          margin: '4px 0'
                        }}
                      >
                        {services.map((service, index) => (
                          <div
                            key={`${service._id || 'service'}-${index}`}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              marginBottom: '6px',
                              color: '#4b5563',
                              fontSize: '14px'
                            }}
                          >
                            <span>
                              {service.tenDichVuSnapshot || service.dichVuId?.tenDichVu || 'Dịch vụ'} x {service.soLuong}
                            </span>
                            <strong>{formatCurrency(service.thanhTien)}</strong>
                          </div>
                        ))}
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Tổng trước giảm</span>
                      <strong>{formatCurrency(payment?.tongTienTruocGiam || (Number(payment?.tongTienPhong || 0) + Number(payment?.tongTienDichVu || 0)))}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a' }}>
                      <span>Khuyến mãi đã giảm</span>
                      <strong>-{formatCurrency(booking?.tienGiamGia)}</strong>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        borderTop: '2px solid #111827',
                        paddingTop: '12px',
                        marginTop: '6px'
                      }}
                    >
                      <span style={{ fontWeight: 800 }}>Tổng đơn sau giảm</span>
                      <strong>{formatCurrency(payment?.tongTienPhaiTra)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Hình thức thanh toán</span>
                      <strong>{getPaymentPlanLabel(payment?.hinhThucThanhToan)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Phương thức thanh toán</span>
                      <strong>{getPaymentLabel(payment?.phuongThuc)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a' }}>
                      <span>Đã thanh toán</span>
                      <strong>{formatCurrency(refundPreview?.paidAmount)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#dc2626' }}>
                      <span>Còn lại tại quầy</span>
                      <strong>{formatCurrency(payment?.soTienConLai)}</strong>
                    </div>

                    <div
                      style={{
                        background: '#fff7ed',
                        border: '1px solid #fed7aa',
                        borderRadius: '12px',
                        padding: '14px',
                        marginTop: '10px',
                        color: '#9a3412'
                      }}
                    >
                      <div style={{ fontWeight: 800, marginBottom: '8px' }}>
                        Chính sách hoàn tiền dự kiến
                      </div>

                      <div style={{ fontSize: '14px', lineHeight: 1.6 }}>
                        Còn khoảng <strong>{refundPreview?.hoursBeforeCheckIn || 0} giờ</strong> trước thời gian nhận phòng.
                        Nếu hủy trước <strong>24 giờ</strong>, khách được hoàn 100% số tiền đã thanh toán.
                        Nếu sau mốc 24 giờ, tiền hoàn được tính theo chính sách trên tổng đơn sau khuyến mãi
                        và không vượt quá số tiền khách đã thanh toán.
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: '12px',
                          marginTop: '14px'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '13px' }}>Tỷ lệ hoàn dự kiến</div>
                          <strong style={{ fontSize: '20px' }}>{refundPreview?.refundRate || 0}%</strong>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '13px' }}>Số tiền có thể nhận lại</div>
                          <strong style={{ fontSize: '22px', color: '#16a34a' }}>
                            {formatCurrency(refundPreview?.refundAmount)}
                          </strong>
                        </div>

                        <div>
                          <div style={{ fontSize: '13px' }}>Phí hủy dự kiến</div>
                          <strong>{formatCurrency(refundPreview?.cancelFee)}</strong>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '13px' }}>Trạng thái sau khi gửi</div>
                          <strong>Chờ xử lý hủy</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                <section style={{ marginBottom: '1.5rem' }}>
                  <label
                    style={{
                      display: 'block',
                      fontWeight: 'bold',
                      marginBottom: '0.5rem',
                      color: '#374151'
                    }}
                  >
                    Lý do hủy phòng *
                  </label>

                  <select
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    disabled={isSubmitting}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #d1d5db',
                      outline: 'none',
                      backgroundColor: '#f9fafb'
                    }}
                  >
                    <option value="" disabled>Chọn một lý do...</option>
                    <option value="Thay đổi kế hoạch lịch trình">Thay đổi kế hoạch lịch trình</option>
                    <option value="Tìm được giá tốt hơn ở nơi khác">Tìm được giá tốt hơn ở nơi khác</option>
                    <option value="Lý do cá nhân / Sức khỏe">Lý do cá nhân / Sức khỏe</option>
                    <option value="Chuyến bay / Di chuyển bị hủy">Chuyến bay / Di chuyển bị hủy</option>
                    <option value="Khác">Lý do khác</option>
                  </select>

                  {reason === 'Khác' && (
                    <textarea
                      value={customReason}
                      onChange={(event) => setCustomReason(event.target.value)}
                      placeholder="Nhập lý do hủy cụ thể..."
                      disabled={isSubmitting}
                      style={{
                        width: '100%',
                        minHeight: '90px',
                        marginTop: '10px',
                        padding: '12px',
                        borderRadius: '8px',
                        border: '1px solid #d1d5db',
                        outline: 'none',
                        resize: 'vertical'
                      }}
                    />
                  )}
                </section>

                <section
                  style={{
                    backgroundColor: '#f3f4f6',
                    padding: '1.5rem',
                    borderRadius: '12px',
                    border: '1px dashed #d1d5db',
                    marginBottom: '2rem'
                  }}
                >
                  <h3
                    style={{
                      margin: '0 0 1rem 0',
                      fontSize: '16px',
                      color: '#111827'
                    }}
                  >
                    Thông tin nhận hoàn tiền và xác nhận *
                  </h3>

                  <p
                    style={{
                      fontSize: '13px',
                      color: '#6b7280',
                      marginBottom: '1.5rem',
                      lineHeight: 1.6
                    }}
                  >
                    Số tiền hoàn dự kiến sẽ được kế toán kiểm tra và chuyển vào tài khoản dưới đây.
                    Email xác nhận sẽ tự lấy từ hồ sơ khách hàng, bạn có thể chỉnh lại nếu muốn nhận thông báo ở email khác.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                      <label
                        style={{
                          fontSize: '12px',
                          fontWeight: 'bold',
                          color: '#4b5563',
                          textTransform: 'uppercase'
                        }}
                      >
                        Email nhận xác nhận
                      </label>

                      <input
                        type="email"
                        placeholder="email@example.com"
                        value={confirmEmail}
                        onChange={(event) => setConfirmEmail(event.target.value)}
                        disabled={isSubmitting}
                        style={{
                          width: '100%',
                          padding: '10px',
                          marginTop: '4px',
                          borderRadius: '6px',
                          border: '1px solid #d1d5db'
                        }}
                      />
                    </div>

                    <div>
                      <label
                        style={{
                          fontSize: '12px',
                          fontWeight: 'bold',
                          color: '#4b5563',
                          textTransform: 'uppercase'
                        }}
                      >
                        Tên ngân hàng
                      </label>

                      <input
                        type="text"
                        placeholder="VD: Vietcombank, Techcombank..."
                        value={bankName}
                        onChange={(event) => setBankName(event.target.value)}
                        disabled={isSubmitting}
                        style={{
                          width: '100%',
                          padding: '10px',
                          marginTop: '4px',
                          borderRadius: '6px',
                          border: '1px solid #d1d5db'
                        }}
                      />
                    </div>

                    <div>
                      <label
                        style={{
                          fontSize: '12px',
                          fontWeight: 'bold',
                          color: '#4b5563',
                          textTransform: 'uppercase'
                        }}
                      >
                        Số tài khoản
                      </label>

                      <input
                        type="text"
                        placeholder="Nhập chính xác số tài khoản..."
                        value={accountNumber}
                        onChange={(event) => setAccountNumber(event.target.value)}
                        disabled={isSubmitting}
                        style={{
                          width: '100%',
                          padding: '10px',
                          marginTop: '4px',
                          borderRadius: '6px',
                          border: '1px solid #d1d5db'
                        }}
                      />
                    </div>

                    <div>
                      <label
                        style={{
                          fontSize: '12px',
                          fontWeight: 'bold',
                          color: '#4b5563',
                          textTransform: 'uppercase'
                        }}
                      >
                        Tên chủ tài khoản
                      </label>

                      <input
                        type="text"
                        placeholder="NGUYEN VAN A"
                        value={accountName}
                        onChange={(event) => setAccountName(event.target.value.toUpperCase())}
                        disabled={isSubmitting}
                        style={{
                          width: '100%',
                          padding: '10px',
                          marginTop: '4px',
                          borderRadius: '6px',
                          border: '1px solid #d1d5db',
                          textTransform: 'uppercase'
                        }}
                      />
                    </div>
                  </div>
                </section>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button
                    type="button"
                    onClick={() => navigate(-1)}
                    disabled={isSubmitting}
                    style={{
                      flex: 1,
                      padding: '14px',
                      backgroundColor: '#f3f4f6',
                      color: '#374151',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                  >
                    Quay lại
                  </button>

                  <button
                    type="button"
                    onClick={handleConfirmCancellation}
                    disabled={isSubmitting}
                    style={{
                      flex: 1,
                      padding: '14px',
                      backgroundColor: '#dc2626',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 'bold',
                      cursor: isSubmitting ? 'not-allowed' : 'pointer',
                      opacity: isSubmitting ? 0.7 : 1
                    }}
                  >
                    {isSubmitting ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu hủy phòng'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div style={{ padding: '3rem 2rem', textAlign: 'center' }}>
              <div
                style={{
                  width: '80px',
                  height: '80px',
                  backgroundColor: '#fef3c7',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1.5rem auto'
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: '40px', color: '#d97706' }}
                >
                  hourglass_top
                </span>
              </div>

              <h1
                style={{
                  margin: '0 0 1rem 0',
                  fontSize: '28px',
                  color: '#111827'
                }}
              >
                Đã gửi yêu cầu hủy phòng
              </h1>

              <p
                style={{
                  color: '#4b5563',
                  lineHeight: 1.7,
                  marginBottom: '2rem'
                }}
              >
                Đơn đặt phòng <strong>{booking?.maBooking || bookingToCancel}</strong> đã được chuyển sang trạng thái{' '}
                <strong>chờ xử lý hủy</strong>.
                <br />
                Kế toán sẽ kiểm tra và xử lý hoàn tiền theo chính sách của khách sạn.
              </p>

              <div
                style={{
                  maxWidth: '560px',
                  margin: '0 auto 2rem',
                  textAlign: 'left',
                  border: '1px solid #e5e7eb',
                  borderRadius: '14px',
                  padding: '1.25rem',
                  background: '#f9fafb'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span>Số tiền đã thanh toán</span>
                  <strong>{formatCurrency(refundPreview?.paidAmount)}</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span>Số tiền có thể nhận lại</span>
                  <strong style={{ color: '#16a34a' }}>
                    {formatCurrency(refundPreview?.refundAmount)}
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span>Phí hủy dự kiến</span>
                  <strong style={{ color: refundPreview?.cancelFee > 0 ? '#dc2626' : '#111827' }}>
                    {formatCurrency(refundPreview?.cancelFee)}
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span>Tài khoản nhận hoàn</span>
                  <strong style={{ textAlign: 'right' }}>
                    {accountNumber} - {bankName}
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Email nhận xác nhận</span>
                  <strong>{confirmEmail}</strong>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/my-bookings')}
                style={{
                  padding: '12px 32px',
                  backgroundColor: '#111827',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                Về trang Quản lý đơn
              </button>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}