import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import Footer from '../../../components/Client/Layout/Footer/Footer';
import styles from './Checkout.module.css';

const API_BASE_URL = 'http://localhost:8000';

function formatCurrency(value) {
  return Number(value || 0).toLocaleString('vi-VN') + ' đ';
}

function getRoomCode(selectedRoom) {
  if (!selectedRoom) return '';

  if (selectedRoom.maPhong) return selectedRoom.maPhong;
  if (selectedRoom.idPhong) return selectedRoom.idPhong;

  return String(selectedRoom.roomName || '').split(' ')[0];
}

function getStoredNumber(key, fallback = 0) {
  const rawValue = localStorage.getItem(key);
  const value = Number(rawValue);

  if (Number.isNaN(value)) {
    return fallback;
  }

  return value;
}

export default function Checkout() {
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState('credit_card');
  const [paymentPlan, setPaymentPlan] = useState('THANH_TOAN_TOAN_BO');
  const [isLoading, setIsLoading] = useState(false);

  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState('');
  const [promoSuccess, setPromoSuccess] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);

  const savedRoomData = localStorage.getItem('selectedRoom');
  const savedGuestData = localStorage.getItem('currentGuest');
  const savedServicesData = localStorage.getItem('selectedBookingServices');

  const selectedRoom = savedRoomData ? JSON.parse(savedRoomData) : null;
  const guest = savedGuestData ? JSON.parse(savedGuestData) : null;
  const selectedServices = savedServicesData ? JSON.parse(savedServicesData) : [];

  const roomAmount = useMemo(() => {
    const storedRoomAmount = getStoredNumber('bookingRoomAmount', 0);

    if (storedRoomAmount > 0) {
      return storedRoomAmount;
    }

    if (!selectedRoom) return 0;

    if (selectedRoom.bookingType === 'trong_ngay') {
      return Number(selectedRoom.price || 0);
    }

    return Number(selectedRoom.price || 0) * Number(selectedRoom.nights || 1);
  }, [selectedRoom]);

  const serviceAmount = useMemo(() => {
    const storedServiceAmount = getStoredNumber('bookingServiceAmount', 0);

    if (storedServiceAmount > 0) {
      return storedServiceAmount;
    }

    return selectedServices.reduce((total, service) => {
      return total + Number(service.thanhTien || 0);
    }, 0);
  }, [selectedServices]);

  const totalBeforePromo = roomAmount + serviceAmount;
  const finalOrderAmount = Math.max(0, totalBeforePromo - discountAmount);

  const paymentRate = paymentPlan === 'DAT_COC_60' ? 60 : 100;

  const amountPaidToday = Math.round((finalOrderAmount * paymentRate) / 100);

  const remainingAmount = Math.max(finalOrderAmount - amountPaidToday, 0);

  useEffect(() => {
    if (!savedRoomData || !savedGuestData) {
      alert('Thiếu thông tin đặt phòng! Vui lòng làm lại từ đầu.');
      navigate('/rooms');
    }
  }, [navigate, savedRoomData, savedGuestData]);

  if (!selectedRoom || !guest) return null;

  const handleApplyPromoCode = async () => {
    setPromoError('');
    setPromoSuccess('');
    setAppliedPromo(null);
    setDiscountAmount(0);

    const code = promoCodeInput.trim().toUpperCase();

    if (!code) {
      setPromoError('Vui lòng nhập mã ưu đãi!');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/promotions`);
      const result = await response.json();

      if (!result.success) {
        setPromoError(result.message || 'Không tải được danh sách khuyến mãi!');
        return;
      }

      const promo = (result.data || []).find((item) => {
        return String(item.maKhuyenMai || '').toUpperCase() === code;
      });

      if (!promo) {
        setPromoError('Mã khuyến mãi không tồn tại!');
        return;
      }

      if (promo.trangThai !== 'DANG_CHAY') {
        setPromoError('Mã khuyến mãi đã dừng áp dụng!');
        return;
      }

      const now = new Date();
      const startDate = new Date(promo.ngayBatDau);
      const endDate = new Date(promo.ngayKetThuc);

      if (now < startDate) {
        setPromoError('Mã khuyến mãi chưa đến thời gian áp dụng!');
        return;
      }

      if (now > endDate) {
        setPromoError('Mã khuyến mãi đã hết hạn!');
        return;
      }

      if (Number(promo.soLuongDaDung || 0) >= Number(promo.soLuongBanDau || 0)) {
        setPromoError('Mã khuyến mãi đã hết lượt sử dụng!');
        return;
      }

      let nextDiscountAmount = 0;

      if (promo.loaiGiamGia === 'PHAN_TRAM') {
        nextDiscountAmount = Math.round(
          (totalBeforePromo * Number(promo.giaTriGiam || 0)) / 100
        );
      } else {
        nextDiscountAmount = Number(promo.giaTriGiam || 0);
      }

      if (nextDiscountAmount > totalBeforePromo) {
        nextDiscountAmount = totalBeforePromo;
      }

      setAppliedPromo(promo);
      setDiscountAmount(nextDiscountAmount);
      setPromoSuccess(`Đã áp dụng mã ${promo.maKhuyenMai}: ${promo.tenKhuyenMai}`);

    } catch (error) {
      console.error('Lỗi áp mã khuyến mãi:', error);
      setPromoError('Lỗi kết nối máy chủ khi áp mã khuyến mãi!');
    }
  };

  const handleRemovePromoCode = () => {
    setPromoCodeInput('');
    setAppliedPromo(null);
    setPromoError('');
    setPromoSuccess('');
    setDiscountAmount(0);
  };

  const handleCompletePayment = async () => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || 'null');

      if (!token) {
        alert('Vui lòng đăng nhập trước khi thanh toán!');
        navigate('/login');
        return;
      }

      const payloadData = {
        maPhong: getRoomCode(selectedRoom),

        hoTen: guest.fullName,
        sdt: guest.phone,
        email: guest.email || user?.email || '',
        cccd: guest.cccd,
        diaChi: guest.address || '',

        ngayNhanPhong: selectedRoom.checkIn,
        ngayTraPhong: selectedRoom.checkOut,
        soKhach: selectedRoom.guests,

        ghiChu: guest.specialRequest || '',

        maGiamGiaDaDung: appliedPromo ? appliedPromo.maKhuyenMai : null,
        maKhuyenMaiApDung: appliedPromo ? appliedPromo.maKhuyenMai : null,

        dichVuSuDung: selectedServices.map((service) => ({
          dichVuId: service._id,
          maDichVu: service.maDichVu,
          soLuong: Number(service.soLuong || 1)
        })),

        tongTienPhong: roomAmount,
        tongTienDichVu: serviceAmount,
        tongTienTruocGiam: totalBeforePromo,
        tienGiamGia: discountAmount,
        tongTien: finalOrderAmount,

        hinhThucThanhToan: paymentPlan,
        tyLeThanhToanTruoc: paymentRate,

        soTienDaThanhToan: amountPaidToday,
        soTienConLai: remainingAmount,

        phuongThucThanhToan:
          paymentMethod === 'bank_transfer'
            ? 'CHUYEN_KHOAN'
            : 'THE'
      };

      const response = await fetch(`${API_BASE_URL}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payloadData)
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(data.message || 'Lỗi xử lý đặt phòng!');
        return;
      }

      const booking = data.data || {};

      const finalOrderAmountFromServer = Number(
        booking?.thanhToan?.tongTienPhaiTra || finalOrderAmount
      );

      const paidTodayFromServer = Number(
        booking?.thanhToan?.soTienDaThanhToan || amountPaidToday
      );

      const remainingFromServer = Number(
        booking?.thanhToan?.soTienConLai || remainingAmount
      );

      const finalDiscountAmount = Number(
        booking?.tienGiamGia ?? discountAmount ?? 0
      );

      const invoiceData = {
        bookingDate: new Date().toISOString(),

        guest: {
          fullName: guest.fullName,
          email: guest.email || '',
          phone: guest.phone || '',
          cccd: guest.cccd || '',
          address: guest.address || ''
        },

        selectedRoom,

        services: selectedServices,

        roomAmount,
        serviceAmount,
        totalBeforePromo,
        discountAmount: finalDiscountAmount,

        finalOrderAmount: finalOrderAmountFromServer,
        amountPaidToday: paidTodayFromServer,
        remainingAmount: remainingFromServer,

        paymentPlan,
        paymentRate,

        paymentPlanLabel:
          paymentPlan === 'DAT_COC_60'
            ? 'Thanh toán trước 60%, còn lại trả tại quầy'
            : 'Thanh toán toàn bộ',

        paymentMethodCode:
          paymentMethod === 'bank_transfer' ? 'CHUYEN_KHOAN' : 'THE',

        paymentMethodLabel:
          paymentMethod === 'bank_transfer'
            ? 'Chuyển khoản ngân hàng nội địa'
            : 'Thẻ tín dụng / Thẻ ghi nợ',

        appliedPromo: appliedPromo
          ? {
              code: appliedPromo.maKhuyenMai,
              name: appliedPromo.tenKhuyenMai || ''
            }
          : null
      };

      localStorage.setItem(
        'lastBookingCode',
        data.maBooking || booking?.maBooking || ''
      );

      localStorage.setItem('lastBookingTotal', String(paidTodayFromServer));

      localStorage.setItem('lastBookingInvoice', JSON.stringify(invoiceData));

      navigate('/booking-success', {
        state: {
          maBooking: data.maBooking || booking?.maBooking,
          totalAmount: paidTodayFromServer,
          invoiceData
        }
      });

    } catch (error) {
      console.error('Lỗi thanh toán:', error);
      alert('Không thể kết nối đến máy chủ thanh toán!');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.pageWrapper}>
      <main className={styles.mainContent}>
        <div className={styles.headerRow}>
          <button
            className={styles.backBtn}
            onClick={() => navigate(-1)}
            disabled={isLoading}
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>

          <h1 className={styles.pageTitle}>Xác nhận & Thanh toán</h1>
        </div>

        <div className={styles.layoutFlex}>
          <div className={styles.formColumn}>
            <section className={styles.sectionCard} style={{ marginBottom: '1.5rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem'
                }}
              >
                <h2 className={styles.sectionTitle} style={{ margin: 0 }}>
                  Thông tin liên hệ
                </h2>

                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  style={{
                    color: 'var(--primary)',
                    background: 'none',
                    border: 'none',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  Chỉnh sửa
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '1rem',
                  fontSize: '14px'
                }}
              >
                <div>
                  <span style={{ color: '#6b7280', display: 'block', marginBottom: '4px' }}>
                    Họ và tên:
                  </span>
                  <strong>{guest.fullName}</strong>
                </div>

                <div>
                  <span style={{ color: '#6b7280', display: 'block', marginBottom: '4px' }}>
                    Số điện thoại:
                  </span>
                  <strong>{guest.phone}</strong>
                </div>

                <div>
                  <span style={{ color: '#6b7280', display: 'block', marginBottom: '4px' }}>
                    Email:
                  </span>
                  <strong>{guest.email}</strong>
                </div>

                <div>
                  <span style={{ color: '#6b7280', display: 'block', marginBottom: '4px' }}>
                    CCCD/Hộ chiếu:
                  </span>
                  <strong>{guest.cccd}</strong>
                </div>

                {guest.address && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <span style={{ color: '#6b7280', display: 'block', marginBottom: '4px' }}>
                      Địa chỉ:
                    </span>
                    <strong>{guest.address}</strong>
                  </div>
                )}
              </div>
            </section>

            <section className={styles.sectionCard} style={{ marginBottom: '1.5rem' }}>
              <h2 className={styles.sectionTitle}>Dịch vụ đã chọn</h2>

              {selectedServices.length === 0 ? (
                <p style={{ color: '#6b7280', margin: 0 }}>
                  Bạn chưa chọn dịch vụ thêm.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {selectedServices.map((service) => (
                    <div
                      key={service._id || service.maDichVu}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr auto',
                        gap: '16px',
                        alignItems: 'center',
                        padding: '14px',
                        border: '1px solid #e5e7eb',
                        borderRadius: '10px',
                        background: '#f9fafb'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: '#111827' }}>
                          {service.tenDichVu}
                        </div>

                        <div style={{ color: '#6b7280', fontSize: '13px', marginTop: '4px' }}>
                          {formatCurrency(service.giaDichVu)} / {service.donViTinh} x {service.soLuong}
                        </div>
                      </div>

                      <strong style={{ color: '#16a34a' }}>
                        {formatCurrency(service.thanhTien)}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className={styles.sectionCard} style={{ marginBottom: '1.5rem' }}>
              <h2 className={styles.sectionTitle}>Chọn hình thức thanh toán</h2>

              <div className={styles.paymentMethodsList}>
                <label
                  className={`${styles.methodItem} ${
                    paymentPlan === 'THANH_TOAN_TOAN_BO' ? styles.methodActive : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentPlan"
                    value="THANH_TOAN_TOAN_BO"
                    checked={paymentPlan === 'THANH_TOAN_TOAN_BO'}
                    onChange={(event) => setPaymentPlan(event.target.value)}
                    disabled={isLoading}
                  />

                  <span className="material-symbols-outlined">payments</span>

                  <div>
                    <strong>Thanh toán toàn bộ</strong>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '13px',
                        color: 'var(--on-surface-variant)'
                      }}
                    >
                      Thanh toán 100% giá trị đơn sau khuyến mãi.
                    </p>
                  </div>
                </label>

                <label
                  className={`${styles.methodItem} ${
                    paymentPlan === 'DAT_COC_60' ? styles.methodActive : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentPlan"
                    value="DAT_COC_60"
                    checked={paymentPlan === 'DAT_COC_60'}
                    onChange={(event) => setPaymentPlan(event.target.value)}
                    disabled={isLoading}
                  />

                  <span className="material-symbols-outlined">price_check</span>

                  <div>
                    <strong>Thanh toán trước 60%</strong>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '13px',
                        color: 'var(--on-surface-variant)'
                      }}
                    >
                      Phần còn lại thanh toán tại quầy khi nhận phòng.
                    </p>
                  </div>
                </label>
              </div>

              <div
                style={{
                  marginTop: '1rem',
                  padding: '14px',
                  borderRadius: '10px',
                  background: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  fontSize: '14px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span>Tổng đơn sau khuyến mãi:</span>
                  <strong>{formatCurrency(finalOrderAmount)}</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span>Cần thanh toán hôm nay:</span>
                  <strong style={{ color: '#16a34a' }}>{formatCurrency(amountPaidToday)}</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Còn lại trả tại quầy:</span>
                  <strong style={{ color: remainingAmount > 0 ? '#dc2626' : '#111827' }}>
                    {formatCurrency(remainingAmount)}
                  </strong>
                </div>
              </div>
            </section>

            <section className={styles.sectionCard}>
              <h2 className={styles.sectionTitle}>Chọn phương thức thanh toán</h2>

              <div className={styles.paymentMethodsList}>
                <label
                  className={`${styles.methodItem} ${
                    paymentMethod === 'credit_card' ? styles.methodActive : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="credit_card"
                    checked={paymentMethod === 'credit_card'}
                    onChange={(event) => setPaymentMethod(event.target.value)}
                    disabled={isLoading}
                  />

                  <span className="material-symbols-outlined">credit_card</span>

                  <div>
                    <strong>Thẻ tín dụng / Thẻ ghi nợ</strong>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '13px',
                        color: 'var(--on-surface-variant)'
                      }}
                    >
                      Visa, MasterCard, JCB
                    </p>
                  </div>
                </label>

                <label
                  className={`${styles.methodItem} ${
                    paymentMethod === 'bank_transfer' ? styles.methodActive : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="bank_transfer"
                    checked={paymentMethod === 'bank_transfer'}
                    onChange={(event) => setPaymentMethod(event.target.value)}
                    disabled={isLoading}
                  />

                  <span className="material-symbols-outlined">account_balance</span>

                  <div>
                    <strong>Chuyển khoản ngân hàng nội địa</strong>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '13px',
                        color: 'var(--on-surface-variant)'
                      }}
                    >
                      Chuyển khoản nhanh qua mã VietQR
                    </p>
                  </div>
                </label>
              </div>

              {paymentMethod === 'bank_transfer' && (
                <div
                  style={{
                    marginTop: '2rem',
                    padding: '1.5rem',
                    backgroundColor: '#f3f4f6',
                    borderRadius: '8px',
                    border: '1px dashed #d1d5db'
                  }}
                >
                  <h3 style={{ fontSize: '16px', margin: '0 0 1rem 0' }}>
                    Thông tin thanh toán VietQR
                  </h3>

                  <div
                    style={{
                      display: 'flex',
                      gap: '2rem',
                      flexWrap: 'wrap',
                      alignItems: 'center'
                    }}
                  >
                    <div style={{ flex: 1, minWidth: '200px' }}>
                      <p style={{ margin: '0 0 0.5rem 0', fontSize: '14px' }}>
                        <strong>Ngân hàng:</strong> Vietcombank (VCB)
                      </p>

                      <p style={{ margin: '0 0 0.5rem 0', fontSize: '14px' }}>
                        <strong>Số tài khoản:</strong> 1029384756
                      </p>

                      <p style={{ margin: '0 0 0.5rem 0', fontSize: '14px' }}>
                        <strong>Chủ tài khoản:</strong> THE IMPERIAL HANOI
                      </p>

                      <p style={{ margin: '0 0 0.5rem 0', fontSize: '14px' }}>
                        <strong>Số tiền cần chuyển:</strong>{' '}
                        <span
                          style={{
                            color: '#16a34a',
                            fontWeight: 'bold',
                            fontSize: '16px'
                          }}
                        >
                          {formatCurrency(amountPaidToday)}
                        </span>
                      </p>

                      <p style={{ margin: '0 0 0.5rem 0', fontSize: '14px' }}>
                        <strong>Nội dung CK:</strong> THANHTOAN {guest.phone}
                      </p>
                    </div>

                    <div
                      style={{
                        width: '150px',
                        height: '150px',
                        backgroundColor: '#fff',
                        padding: '10px',
                        borderRadius: '8px',
                        border: '1px solid #ddd',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/d/d0/QR_code_for_mobile_English_Wikipedia.svg"
                        alt="QR Code"
                        style={{ width: '100%', height: '100%' }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>

          <aside className={styles.summaryColumn}>
            <div className={styles.summaryCard}>
              <div className={styles.summarySection}>
                <div className={styles.roomInfoFlex}>
                  <div>
                    <h3 className={styles.hotelName}>The Imperial Hanoi</h3>
                    <p className={styles.roomName}>{selectedRoom.roomName}</p>
                  </div>

                  <img
                    src={selectedRoom.image}
                    alt="Room"
                    className={styles.roomImg}
                    style={{ objectFit: 'cover' }}
                  />
                </div>
              </div>

              <div className={styles.summarySection}>
                <div className={styles.detailRow}>
                  <div className={styles.detailLabelFlex}>
                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                      calendar_today
                    </span>
                    Lịch trình
                  </div>

                  <div className={styles.detailValue} style={{ textAlign: 'right' }}>
                    {selectedRoom.bookingType === 'trong_ngay' ? (
                      <>
                        <span
                          style={{
                            display: 'inline-block',
                            backgroundColor: '#fef3c7',
                            color: '#d97706',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            marginBottom: '4px'
                          }}
                        >
                          TRONG NGÀY
                        </span>

                        <div style={{ fontWeight: 'bold', color: '#111827' }}>
                          {new Date(selectedRoom.checkIn).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}{' '}
                          -{' '}
                          {new Date(selectedRoom.checkOut).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>

                        <div style={{ fontSize: '13px', color: '#6b7280' }}>
                          Ngày {new Date(selectedRoom.checkIn).toLocaleDateString('vi-VN')}
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          {new Date(selectedRoom.checkIn).toLocaleDateString('vi-VN')} -{' '}
                          {new Date(selectedRoom.checkOut).toLocaleDateString('vi-VN')}
                        </div>

                        <div className={styles.detailSubValue}>
                          {selectedRoom.nights} Đêm
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className={styles.detailRow} style={{ marginTop: '1rem' }}>
                  <div className={styles.detailLabelFlex}>
                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                      person
                    </span>
                    Số lượng khách
                  </div>

                  <div className={styles.detailValue}>
                    {selectedRoom.guests} Người lớn
                  </div>
                </div>
              </div>

              <div
                className={styles.summarySection}
                style={{
                  borderBottom: '1px solid #e5e7eb',
                  paddingBottom: '1rem'
                }}
              >
                <label
                  style={{
                    fontSize: '13px',
                    fontWeight: 'bold',
                    color: '#4b5563',
                    display: 'block',
                    marginBottom: '6px'
                  }}
                >
                  Mã khuyến mãi / Quà tặng
                </label>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    placeholder="Nhập mã ưu đãi..."
                    value={promoCodeInput}
                    onChange={(event) => setPromoCodeInput(event.target.value)}
                    disabled={isLoading}
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: '6px',
                      border: '1px solid #d1d5db',
                      outline: 'none',
                      fontSize: '14px'
                    }}
                  />

                  {!appliedPromo ? (
                    <button
                      type="button"
                      onClick={handleApplyPromoCode}
                      disabled={isLoading}
                      style={{
                        padding: '0 16px',
                        backgroundColor: '#111827',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '6px',
                        fontWeight: 'bold',
                        fontSize: '13px',
                        cursor: 'pointer'
                      }}
                    >
                      Áp dụng
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRemovePromoCode}
                      disabled={isLoading}
                      style={{
                        padding: '0 16px',
                        backgroundColor: '#dc2626',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '6px',
                        fontWeight: 'bold',
                        fontSize: '13px',
                        cursor: 'pointer'
                      }}
                    >
                      Hủy
                    </button>
                  )}
                </div>

                {promoError && (
                  <p
                    style={{
                      color: '#dc2626',
                      fontSize: '12px',
                      margin: '4px 0 0 0',
                      fontWeight: '500'
                    }}
                  >
                    {promoError}
                  </p>
                )}

                {promoSuccess && (
                  <p
                    style={{
                      color: '#16a34a',
                      fontSize: '12px',
                      margin: '4px 0 0 0',
                      fontWeight: 'bold'
                    }}
                  >
                    {promoSuccess}
                  </p>
                )}
              </div>

              <div
                style={{
                  padding: '1rem 0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  fontSize: '14px',
                  color: '#4b5563',
                  borderBottom: '1px dashed #e5e7eb'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>
                    Tiền phòng ({selectedRoom.bookingType === 'trong_ngay' ? 'Gói ngày' : 'Gói qua đêm'}):
                  </span>
                  <span>{formatCurrency(roomAmount)}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Dịch vụ thêm:</span>
                  <span>{formatCurrency(serviceAmount)}</span>
                </div>

                {selectedServices.length > 0 && (
                  <div
                    style={{
                      paddingTop: '8px',
                      marginTop: '4px',
                      borderTop: '1px dashed #e5e7eb'
                    }}
                  >
                    {selectedServices.map((service) => (
                      <div
                        key={service._id || service.maDichVu}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: '8px',
                          fontSize: '13px',
                          color: '#6b7280',
                          marginBottom: '6px'
                        }}
                      >
                        <span>
                          {service.tenDichVu} x {service.soLuong}
                        </span>

                        <span>{formatCurrency(service.thanhTien)}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: '#111827',
                    fontWeight: 700,
                    paddingTop: '8px'
                  }}
                >
                  <span>Tổng tạm tính:</span>
                  <span>{formatCurrency(totalBeforePromo)}</span>
                </div>

                {discountAmount > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      color: '#16a34a',
                      fontWeight: '600'
                    }}
                  >
                    <span>Ưu đãi đã giảm:</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: '#111827',
                    fontWeight: 700
                  }}
                >
                  <span>Tổng đơn sau giảm:</span>
                  <span>{formatCurrency(finalOrderAmount)}</span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: '#16a34a',
                    fontWeight: 700
                  }}
                >
                  <span>Thanh toán hôm nay ({paymentRate}%):</span>
                  <span>{formatCurrency(amountPaidToday)}</span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: remainingAmount > 0 ? '#dc2626' : '#111827',
                    fontWeight: 700
                  }}
                >
                  <span>Còn lại tại quầy:</span>
                  <span>{formatCurrency(remainingAmount)}</span>
                </div>
              </div>

              <div className={styles.totalSection}>
                <span>Cần thanh toán hôm nay</span>

                <span style={{ fontSize: '20px', color: '#16a34a' }}>
                  {formatCurrency(amountPaidToday)}
                </span>
              </div>

              <div className={styles.actionSection}>
                <button
                  className={styles.checkoutBtn}
                  onClick={handleCompletePayment}
                  disabled={isLoading}
                  style={{
                    opacity: isLoading ? 0.7 : 1,
                    cursor: isLoading ? 'not-allowed' : 'pointer'
                  }}
                >
                  {isLoading ? 'Đang xử lý...' : 'Hoàn tất thanh toán'}

                  {!isLoading && (
                    <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
                      lock
                    </span>
                  )}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}