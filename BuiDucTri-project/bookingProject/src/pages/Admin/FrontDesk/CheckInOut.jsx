import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '../../../components/Admin/Layout/AdminLayout';
import styles from './CheckInOut.module.css';

const API_BASE_URL = 'http://localhost:8000/api';

function formatCurrency(value) {
  return Number(value || 0).toLocaleString('vi-VN') + ' đ';
}

function formatDate(value) {
  if (!value) return '---';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '---';

  return date.toLocaleDateString('vi-VN');
}

function formatTime(value) {
  if (!value) return '---';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '---';

  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateTime(value) {
  if (!value) return '---';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '---';

  return date.toLocaleString('vi-VN');
}

function getDateKey(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return date.toISOString().split('T')[0];
}

function getCustomerName(booking) {
  return booking?.khachHangId?.hoTen || 'Khách vãng lai';
}

function getCustomerPhone(booking) {
  return booking?.khachHangId?.sdt || '';
}

function getCustomerEmail(booking) {
  return booking?.khachHangId?.email || '';
}

function getCustomerCccd(booking) {
  return booking?.khachHangId?.cccd || '';
}

function getCustomerAddress(booking) {
  return booking?.khachHangId?.diaChi || '';
}

function getRoomCode(booking) {
  return booking?.phongId?.maPhong || 'Chưa gán';
}

function getRoomType(booking) {
  return (
    booking?.phongId?.loaiPhong?.tenLoai ||
    booking?.phongId?.loaiPhong?.tenLoaiPhong ||
    booking?.phongId?.loaiPhong?.ten ||
    'Chưa rõ loại phòng'
  );
}

function getRoomStatus(booking) {
  return booking?.phongId?.trangThai || 'KHONG_RO';
}

function getPayment(booking) {
  return booking?.thanhToan || {};
}

function getTotalAmount(booking) {
  return Number(getPayment(booking)?.tongTienPhaiTra || 0);
}

function getPaidAmount(booking) {
  const payment = getPayment(booking);

  if (Number(payment?.soTienDaThanhToan || 0) > 0) {
    return Number(payment.soTienDaThanhToan);
  }

  if (payment?.trangThaiThanhToan === 'DA_THANH_TOAN') {
    return getTotalAmount(booking);
  }

  return 0;
}

function getRemainingAmount(booking) {
  const payment = getPayment(booking);

  if (payment?.soTienConLai !== undefined) {
    return Number(payment.soTienConLai || 0);
  }

  return Math.max(getTotalAmount(booking) - getPaidAmount(booking), 0);
}

function getPaymentPlanLabel(booking) {
  const plan = getPayment(booking)?.hinhThucThanhToan;

  if (plan === 'DAT_COC_60') return 'Thanh toán trước 60%';
  if (plan === 'THANH_TOAN_TOAN_BO') return 'Thanh toán toàn bộ';

  return 'Chưa rõ';
}

function getPaymentStatusLabel(booking) {
  const status = getPayment(booking)?.trangThaiThanhToan;

  if (status === 'DA_THANH_TOAN') return 'Đã thanh toán';
  if (status === 'THANH_TOAN_MOT_PHAN') return 'Thanh toán một phần';
  if (status === 'CHUA_THANH_TOAN') return 'Chưa thanh toán';

  return status || 'Chưa rõ';
}

function calculateLateCheckoutInfo(booking) {
  const now = new Date();
  const scheduled = new Date(booking?.ngayTraPhong);

  if (Number.isNaN(scheduled.getTime())) {
    return {
      isLate: false,
      lateHours: 0,
    };
  }

  const diffMs = now.getTime() - scheduled.getTime();

  if (diffMs <= 0) {
    return {
      isLate: false,
      lateHours: 0,
    };
  }

  return {
    isLate: true,
    lateHours: Math.ceil(diffMs / (1000 * 60 * 60)),
  };
}

function buildSearchText(booking) {
  return [
    booking?.maBooking,
    getRoomCode(booking),
    getRoomType(booking),
    getCustomerName(booking),
    getCustomerPhone(booking),
    getCustomerEmail(booking),
    getCustomerCccd(booking),
    getCustomerAddress(booking),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export default function CheckInOut() {
  const [searchTerm, setSearchTerm] = useState('');
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [checkInBooking, setCheckInBooking] = useState(null);
  const [checkOutBooking, setCheckOutBooking] = useState(null);

  const [deskPaymentMethod, setDeskPaymentMethod] = useState('TIEN_MAT');
  const [deskPaymentAmount, setDeskPaymentAmount] = useState('');
  const [deskPaymentNote, setDeskPaymentNote] = useState('');
  const [forceCleanConfirm, setForceCleanConfirm] = useState(false);
  const [modalError, setModalError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [lateFee, setLateFee] = useState('0');
  const [checkoutNote, setCheckoutNote] = useState('');

  const todayString = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).toUpperCase();

  const todayISO = new Date().toISOString().split('T')[0];

  const fetchCheckInOutData = async () => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem('token');

      if (!token) {
        setBookings([]);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/bookings`, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không tải được dữ liệu lễ tân');
      }

      setBookings(Array.isArray(result.data) ? result.data : []);
    } catch (error) {
      console.error('Lỗi tải dữ liệu lễ tân:', error);
      alert(error.message || 'Lỗi tải dữ liệu lễ tân');
      setBookings([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCheckInOutData();
  }, []);

  const arrivals = useMemo(() => {
    return bookings.filter((booking) => {
      return (
        getDateKey(booking?.ngayNhanPhong) === todayISO &&
        booking?.trangThaiBooking === 'DA_XAC_NHAN'
      );
    });
  }, [bookings, todayISO]);

  const departures = useMemo(() => {
    return bookings.filter((booking) => {
      return booking?.trangThaiBooking === 'DANG_LUU_TRU';
    });
  }, [bookings]);

  const filteredArrivals = arrivals.filter((booking) => {
    const keyword = searchTerm.trim().toLowerCase();
    if (!keyword) return true;
    return buildSearchText(booking).includes(keyword);
  });

  const filteredDepartures = departures.filter((booking) => {
    const keyword = searchTerm.trim().toLowerCase();
    if (!keyword) return true;
    return buildSearchText(booking).includes(keyword);
  });

  const openCheckInModal = (booking) => {
    const remaining = getRemainingAmount(booking);

    setCheckInBooking(booking);
    setDeskPaymentAmount(String(remaining));
    setDeskPaymentMethod('TIEN_MAT');
    setDeskPaymentNote('');
    setForceCleanConfirm(false);
    setModalError('');
  };

  const closeCheckInModal = () => {
    if (isSubmitting) return;

    setCheckInBooking(null);
    setDeskPaymentAmount('');
    setDeskPaymentMethod('TIEN_MAT');
    setDeskPaymentNote('');
    setForceCleanConfirm(false);
    setModalError('');
  };

  const openCheckOutModal = (booking) => {
    const remaining = getRemainingAmount(booking);

    setCheckOutBooking(booking);
    setDeskPaymentAmount(String(remaining));
    setDeskPaymentMethod('TIEN_MAT');
    setDeskPaymentNote('');
    setLateFee('0');
    setCheckoutNote('');
    setModalError('');
  };

  const closeCheckOutModal = () => {
    if (isSubmitting) return;

    setCheckOutBooking(null);
    setDeskPaymentAmount('');
    setDeskPaymentMethod('TIEN_MAT');
    setDeskPaymentNote('');
    setLateFee('0');
    setCheckoutNote('');
    setModalError('');
  };

  const submitCheckIn = async () => {
    if (!checkInBooking) return;

    const remaining = getRemainingAmount(checkInBooking);
    const amount = Number(deskPaymentAmount || 0);
    const roomStatus = getRoomStatus(checkInBooking);

    if (Number.isNaN(amount) || amount < 0) {
      setModalError('Số tiền thu tại quầy không hợp lệ.');
      return;
    }

    if (remaining > 0 && amount < remaining) {
      setModalError(`Khách còn thiếu ${formatCurrency(remaining)}. Vui lòng thu đủ trước khi check-in.`);
      return;
    }

    if (roomStatus !== 'TRONG' && !forceCleanConfirm) {
      setModalError('Phòng chưa ở trạng thái TRỐNG. Nếu buồng đã dọn xong, vui lòng tick xác nhận ép check-in.');
      return;
    }

    setIsSubmitting(true);
    setModalError('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/bookings/${checkInBooking.maBooking}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          trangThaiBooking: 'DANG_LUU_TRU',
          thuTaiQuay: {
            soTien: amount,
            phuongThuc: deskPaymentMethod,
            loaiThu: 'THU_CON_LAI_CHECK_IN',
            ghiChu: deskPaymentNote,
          },
          ghiChuLeTan: deskPaymentNote,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể check-in');
      }

      closeCheckInModal();
      fetchCheckInOutData();
    } catch (error) {
      console.error('Lỗi check-in:', error);
      setModalError(error.message || 'Lỗi check-in');
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitCheckOut = async () => {
    if (!checkOutBooking) return;

    const amount = Number(deskPaymentAmount || 0);
    const fee = Number(lateFee || 0);
    const currentRemaining = getRemainingAmount(checkOutBooking);
    const totalNeedCollect = currentRemaining + fee;

    if (Number.isNaN(amount) || amount < 0) {
      setModalError('Số tiền thu tại quầy không hợp lệ.');
      return;
    }

    if (Number.isNaN(fee) || fee < 0) {
      setModalError('Phụ thu checkout muộn không hợp lệ.');
      return;
    }

    if (amount < totalNeedCollect) {
      setModalError(`Khách cần thanh toán đủ ${formatCurrency(totalNeedCollect)} trước khi check-out.`);
      return;
    }

    setIsSubmitting(true);
    setModalError('');

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/bookings/${checkOutBooking.maBooking}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          trangThaiBooking: 'DA_TRA_PHONG',
          phuThuCheckoutMuon: fee,
          thuTaiQuay: {
            soTien: amount,
            phuongThuc: deskPaymentMethod,
            loaiThu: 'THU_CHECK_OUT',
            ghiChu: checkoutNote || deskPaymentNote,
          },
          ghiChuLeTan: checkoutNote || deskPaymentNote,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể check-out');
      }

      closeCheckOutModal();
      fetchCheckInOutData();
    } catch (error) {
      console.error('Lỗi check-out:', error);
      setModalError(error.message || 'Lỗi check-out');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderGuestCard = (booking, type) => {
    const isArrival = type === 'arrival';
    const roomStatus = getRoomStatus(booking);
    const isRoomReady = roomStatus === 'TRONG';
    const remaining = getRemainingAmount(booking);
    const isDayUse = getDateKey(booking?.ngayNhanPhong) === getDateKey(booking?.ngayTraPhong);

    return (
      <div key={booking._id || booking.maBooking} className={styles.guestCard}>
        <div className={styles.cardTop}>
          <div className={isArrival ? styles.roomBoxArrival : styles.roomBoxDeparture}>
            <span>ROOM</span>
            <strong>{getRoomCode(booking)}</strong>
          </div>

          <div className={styles.guestInfo}>
            <h4>{getCustomerName(booking)}</h4>
            <p>
              REF: <span className={styles.highlight}>{booking.maBooking}</span> • {booking.soKhach || 1} ADULTS
            </p>
            <p style={{ marginTop: '4px' }}>
              {getCustomerPhone(booking) || 'Chưa có SĐT'} • {getCustomerEmail(booking) || 'Chưa có email'}
            </p>
          </div>

          <div className={styles.timeStatus}>
            {isArrival ? (
              <>
                <p>ETA: {formatTime(booking.ngayNhanPhong)}</p>
                <span className={isRoomReady ? styles.badgeReady : styles.badgeCleaning}>
                  {isRoomReady ? 'ROOM READY' : roomStatus}
                </span>
              </>
            ) : (
              <>
                <p>Due: {formatTime(booking.ngayTraPhong)}</p>
                <span className={styles.badgePacking}>
                  {formatDate(booking.ngayTraPhong)}
                </span>
              </>
            )}
          </div>
        </div>

        <div className={styles.cardFinance}>
          <span className={remaining > 0 ? styles.financeLabel : styles.financeLabelGreen}>
            <span className="material-symbols-outlined" style={{ fontSize: '14px', marginRight: '4px' }}>
              {remaining > 0 ? 'receipt_long' : 'check_circle'}
            </span>
            {remaining > 0 ? 'CẦN THU TẠI QUẦY' : 'BALANCE SETTLED'}
          </span>

          <strong className={remaining > 0 ? styles.financeAmount : styles.financeAmountGreen}>
            {formatCurrency(remaining)}
          </strong>
        </div>

        <div className={styles.cardBottom}>
          <div className={styles.tags}>
            {isDayUse && <span className={styles.tagVip}>DAY-USE</span>}
            <span className={remaining > 0 ? styles.tagNormal : styles.tagVip}>
              {getPaymentPlanLabel(booking)}
            </span>
            <span className={styles.tagNormal}>
              {getPaymentStatusLabel(booking)}
            </span>
          </div>

          {isArrival ? (
            <button className={styles.btnCheckIn} onClick={() => openCheckInModal(booking)}>
              <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                how_to_reg
              </span>
              CHECK IN
            </button>
          ) : (
            <button
              className={remaining > 0 ? styles.btnCheckoutYellow : styles.btnCheckoutOutline}
              onClick={() => openCheckOutModal(booking)}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                logout
              </span>
              CHECK OUT
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <AdminLayout activeItem="checkin">
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <div className={styles.titleRow}>
            <h1 className={styles.pageTitle}>Today's Operations</h1>
            <span className={styles.dateBadge}>{todayString}</span>
          </div>

          <p className={styles.pageSubtitle}>
            Tìm khách bằng mã booking, phòng, tên, CCCD, số điện thoại hoặc email. Check-in/check-out qua modal nghiệp vụ lễ tân.
          </p>
        </div>

        <div className={styles.headerRight}>
          <div className={`${styles.statBox} ${styles.statArrival}`}>
            <span className="material-symbols-outlined">login</span>
            <div>
              <p>ARRIVALS</p>
              <h3>{filteredArrivals.length} <span>Guests</span></h3>
            </div>
          </div>

          <div className={`${styles.statBox} ${styles.statDeparture}`}>
            <span className="material-symbols-outlined">logout</span>
            <div>
              <p>IN HOUSE</p>
              <h3>{filteredDepartures.length} <span>Guests</span></h3>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.searchBar}>
        <span className="material-symbols-outlined">search</span>
        <input
          type="text"
          placeholder="Tìm theo tên, phòng, mã booking, CCCD, SĐT, email..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />

        {searchTerm && (
          <button className={styles.clearBtn} onClick={() => setSearchTerm('')}>
            CLEAR
          </button>
        )}
      </div>

      {isLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#6b7280' }}>
          Đang tải dữ liệu Lễ tân...
        </div>
      ) : (
        <div className={styles.operationGrid}>
          <div className={styles.columnCard}>
            <div className={styles.columnHeader}>
              <div className={styles.colTitleWrap}>
                <span className="material-symbols-outlined" style={{ color: '#10b981' }}>
                  flight_land
                </span>
                <h3 style={{ color: '#10b981' }}>PENDING ARRIVALS</h3>
              </div>

              <span className={styles.countBadge}>{filteredArrivals.length} GUESTS</span>
            </div>

            <div className={styles.cardList}>
              {filteredArrivals.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#9ca3af', padding: '2rem 0' }}>
                  Không có khách đợi Check-in hôm nay.
                </p>
              ) : (
                filteredArrivals.map((booking) => renderGuestCard(booking, 'arrival'))
              )}
            </div>
          </div>

          <div className={styles.columnCard}>
            <div className={styles.columnHeader}>
              <div className={styles.colTitleWrap}>
                <span className="material-symbols-outlined" style={{ color: '#d4af37' }}>
                  flight_takeoff
                </span>
                <h3 style={{ color: '#d4af37' }}>IN HOUSE / DEPARTURES</h3>
              </div>

              <span className={styles.countBadge}>{filteredDepartures.length} GUESTS</span>
            </div>

            <div className={styles.cardList}>
              {filteredDepartures.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#9ca3af', padding: '2rem 0' }}>
                  Không có khách đang lưu trú.
                </p>
              ) : (
                filteredDepartures.map((booking) => renderGuestCard(booking, 'departure'))
              )}
            </div>
          </div>
        </div>
      )}

      {checkInBooking && (
        <FrontDeskModal
          title="Xác nhận Check-in"
          booking={checkInBooking}
          onClose={closeCheckInModal}
          onSubmit={submitCheckIn}
          submitText={isSubmitting ? 'Đang check-in...' : 'Xác nhận Check-in'}
          isSubmitting={isSubmitting}
          modalError={modalError}
        >
          <BookingDetailPanel booking={checkInBooking} />

          <PaymentCollectionPanel
            title="Thu phần còn lại tại quầy"
            booking={checkInBooking}
            amount={deskPaymentAmount}
            setAmount={setDeskPaymentAmount}
            method={deskPaymentMethod}
            setMethod={setDeskPaymentMethod}
            note={deskPaymentNote}
            setNote={setDeskPaymentNote}
          />

          {getRoomStatus(checkInBooking) !== 'TRONG' && (
            <label style={checkboxStyle}>
              <input
                type="checkbox"
                checked={forceCleanConfirm}
                onChange={(event) => setForceCleanConfirm(event.target.checked)}
              />
              <span>
                Phòng hiện đang ở trạng thái <strong>{getRoomStatus(checkInBooking)}</strong>.
                Tôi xác nhận buồng đã dọn xong và lễ tân được phép giao chìa khóa cho khách.
              </span>
            </label>
          )}

          <NoticeBox>
            Check-in sớm hoặc muộn không tự động phát sinh phụ thu. Lễ tân chỉ cần xác minh giấy tờ, tình trạng phòng và phần tiền còn thiếu.
          </NoticeBox>
        </FrontDeskModal>
      )}

      {checkOutBooking && (
        <FrontDeskModal
          title="Xác nhận Check-out"
          booking={checkOutBooking}
          onClose={closeCheckOutModal}
          onSubmit={submitCheckOut}
          submitText={isSubmitting ? 'Đang check-out...' : 'Xác nhận Check-out'}
          isSubmitting={isSubmitting}
          modalError={modalError}
        >
          <BookingDetailPanel booking={checkOutBooking} />

          <CheckoutLateFeePanel
            booking={checkOutBooking}
            lateFee={lateFee}
            setLateFee={setLateFee}
          />

          <PaymentCollectionPanel
            title="Thu tiền còn thiếu và phụ thu"
            booking={checkOutBooking}
            extraAmount={Number(lateFee || 0)}
            amount={deskPaymentAmount}
            setAmount={setDeskPaymentAmount}
            method={deskPaymentMethod}
            setMethod={setDeskPaymentMethod}
            note={checkoutNote}
            setNote={setCheckoutNote}
          />

          <NoticeBox>
            Check-out sớm được phép thực hiện và không tự động hoàn tiền. Check-out muộn có thể nhập phụ thu thủ công, sau đó thu cùng phần còn lại trước khi trả phòng.
          </NoticeBox>
        </FrontDeskModal>
      )}
    </AdminLayout>
  );
}

const checkboxStyle = {
  display: 'flex',
  gap: '10px',
  alignItems: 'flex-start',
  padding: '13px',
  borderRadius: '12px',
  background: '#422006',
  border: '1px solid #ca8a04',
  color: '#fde68a',
  fontSize: '14px',
  lineHeight: 1.6,
  cursor: 'pointer',
};

function FrontDeskModal({
  title,
  booking,
  children,
  onClose,
  onSubmit,
  submitText,
  isSubmitting,
  modalError,
}) {
  return (
    <div style={modalBackdropStyle} onMouseDown={onClose}>
      <div style={modalBoxStyle} onMouseDown={(event) => event.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <div>
            <h2 style={modalTitleStyle}>{title}</h2>
            <p style={modalSubtitleStyle}>
              Booking: <strong>{booking.maBooking}</strong> • Phòng <strong>{getRoomCode(booking)}</strong>
            </p>
          </div>

          <button type="button" onClick={onClose} disabled={isSubmitting} style={modalCloseButtonStyle}>
            ✕
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {children}
        </div>

        {modalError && (
          <div style={modalErrorStyle}>
            {modalError}
          </div>
        )}

        <div style={modalActionStyle}>
          <button type="button" onClick={onClose} disabled={isSubmitting} style={modalCancelButtonStyle}>
            Hủy
          </button>

          <button type="button" onClick={onSubmit} disabled={isSubmitting} style={modalSubmitButtonStyle}>
            {submitText}
          </button>
        </div>
      </div>
    </div>
  );
}

function BookingDetailPanel({ booking }) {
  const payment = getPayment(booking);

  return (
    <div style={panelStyle}>
      <h3 style={panelTitleStyle}>Thông tin kiểm tra</h3>

      <div style={infoGridStyle}>
        <InfoBox label="Khách hàng" value={getCustomerName(booking)} />
        <InfoBox label="CCCD / Passport" value={getCustomerCccd(booking) || 'Chưa có'} />
        <InfoBox label="Số điện thoại" value={getCustomerPhone(booking) || 'Chưa có'} />
        <InfoBox label="Email" value={getCustomerEmail(booking) || 'Chưa có'} />
        <InfoBox label="Phòng" value={`${getRoomCode(booking)} - ${getRoomType(booking)}`} />
        <InfoBox label="Trạng thái phòng" value={getRoomStatus(booking)} />
        <InfoBox label="Ngày nhận phòng" value={`${formatDate(booking.ngayNhanPhong)} ${formatTime(booking.ngayNhanPhong)}`} />
        <InfoBox label="Ngày trả phòng" value={`${formatDate(booking.ngayTraPhong)} ${formatTime(booking.ngayTraPhong)}`} />
        <InfoBox label="Tổng đơn sau giảm" value={formatCurrency(payment?.tongTienPhaiTra)} strong />
        <InfoBox label="Đã thanh toán" value={formatCurrency(getPaidAmount(booking))} highlight strong />
        <InfoBox label="Còn lại" value={formatCurrency(getRemainingAmount(booking))} danger={getRemainingAmount(booking) > 0} strong />
        <InfoBox label="Hình thức thanh toán" value={getPaymentPlanLabel(booking)} />
      </div>
    </div>
  );
}

function PaymentCollectionPanel({
  title,
  booking,
  extraAmount = 0,
  amount,
  setAmount,
  method,
  setMethod,
  note,
  setNote,
}) {
  const remaining = getRemainingAmount(booking);
  const needCollect = remaining + Number(extraAmount || 0);

  return (
    <div style={panelStyle}>
      <h3 style={panelTitleStyle}>{title}</h3>

      <div style={infoGridStyle}>
        <InfoBox label="Còn lại trước phụ thu" value={formatCurrency(remaining)} danger={remaining > 0} />
        <InfoBox label="Phụ thu" value={formatCurrency(extraAmount)} danger={extraAmount > 0} />
        <InfoBox label="Cần thu" value={formatCurrency(needCollect)} highlight strong />
        <InfoBox label="Phương thức" value={method} />
      </div>

      <div style={{ marginTop: '14px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <div>
          <label style={fieldLabelStyle}>Số tiền thu tại quầy</label>
          <input
            type="number"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            style={fieldInputStyle}
          />
        </div>

        <div>
          <label style={fieldLabelStyle}>Loại tiền / Phương thức thanh toán</label>
          <select
            value={method}
            onChange={(event) => setMethod(event.target.value)}
            style={fieldInputStyle}
          >
            <option value="TIEN_MAT">Tiền mặt</option>
            <option value="CHUYEN_KHOAN">Chuyển khoản</option>
            <option value="THE">Thẻ</option>
          </select>
        </div>
      </div>

      <div style={{ marginTop: '12px' }}>
        <label style={fieldLabelStyle}>Ghi chú lễ tân</label>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Ví dụ: Khách thanh toán phần còn lại tại quầy..."
          style={{ ...fieldInputStyle, minHeight: '74px', resize: 'vertical' }}
        />
      </div>
    </div>
  );
}

function CheckoutLateFeePanel({ booking, lateFee, setLateFee }) {
  const lateInfo = calculateLateCheckoutInfo(booking);

  return (
    <div style={panelStyle}>
      <h3 style={panelTitleStyle}>Kiểm tra check-out</h3>

      <div style={infoGridStyle}>
        <InfoBox label="Giờ trả phòng dự kiến" value={formatDateTime(booking.ngayTraPhong)} />
        <InfoBox label="Giờ thao tác hiện tại" value={formatDateTime(new Date())} />
        <InfoBox label="Tình trạng" value={lateInfo.isLate ? `Muộn ${lateInfo.lateHours} giờ` : 'Không muộn'} danger={lateInfo.isLate} />
        <InfoBox label="Check-out sớm" value={lateInfo.isLate ? 'Không' : 'Được phép'} highlight={!lateInfo.isLate} />
      </div>

      <div style={{ marginTop: '12px' }}>
        <label style={fieldLabelStyle}>Phụ thu check-out muộn</label>
        <input
          type="number"
          value={lateFee}
          onChange={(event) => setLateFee(event.target.value)}
          style={fieldInputStyle}
        />
      </div>
    </div>
  );
}

function NoticeBox({ children }) {
  return (
    <div style={noticeStyle}>
      {children}
    </div>
  );
}

function InfoBox({ label, value, highlight, danger, strong }) {
  return (
    <div style={infoBoxStyle}>
      <div style={infoLabelStyle}>{label}</div>
      <div
        style={{
          ...infoValueStyle,
          color: danger ? '#f87171' : highlight ? '#4ade80' : '#f9fafb',
          fontSize: strong ? '18px' : '15px',
          fontWeight: strong ? 900 : 700,
        }}
      >
        {value || '---'}
      </div>
    </div>
  );
}

const modalBackdropStyle = {
  position: 'fixed',
  inset: 0,
  zIndex: 9999,
  background: 'rgba(0,0,0,0.72)',
  backdropFilter: 'blur(4px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '24px',
};

const modalBoxStyle = {
  width: 'min(920px, 100%)',
  maxHeight: '90vh',
  overflowY: 'auto',
  background: '#0b1120',
  border: '1px solid #334155',
  borderRadius: '22px',
  boxShadow: '0 30px 90px rgba(0,0,0,0.45)',
  padding: '24px',
};

const modalHeaderStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: '16px',
  borderBottom: '1px solid #334155',
  paddingBottom: '16px',
  marginBottom: '18px',
};

const modalTitleStyle = {
  color: '#f9fafb',
  fontSize: '24px',
  fontWeight: 900,
  margin: 0,
};

const modalSubtitleStyle = {
  color: '#94a3b8',
  margin: '6px 0 0 0',
};

const modalCloseButtonStyle = {
  width: '38px',
  height: '38px',
  borderRadius: '12px',
  border: '1px solid #334155',
  background: '#111827',
  color: '#e5e7eb',
  cursor: 'pointer',
};

const modalActionStyle = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: '12px',
  paddingTop: '18px',
};

const modalCancelButtonStyle = {
  padding: '12px 18px',
  borderRadius: '12px',
  border: '1px solid #334155',
  background: '#111827',
  color: '#e5e7eb',
  cursor: 'pointer',
  fontWeight: 800,
};

const modalSubmitButtonStyle = {
  padding: '12px 18px',
  borderRadius: '12px',
  border: 'none',
  background: '#22c55e',
  color: '#ffffff',
  cursor: 'pointer',
  fontWeight: 900,
  boxShadow: '0 10px 28px rgba(34,197,94,0.35)',
};

const modalErrorStyle = {
  background: '#7f1d1d',
  color: '#fecaca',
  border: '1px solid #ef4444',
  borderRadius: '12px',
  padding: '12px',
  fontSize: '14px',
  fontWeight: 700,
  marginTop: '16px',
};

const panelStyle = {
  background: '#111827',
  border: '1px solid #334155',
  borderRadius: '14px',
  padding: '16px',
};

const panelTitleStyle = {
  color: '#f9fafb',
  fontWeight: 900,
  margin: '0 0 12px 0',
  fontSize: '17px',
};

const infoGridStyle = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '12px',
};

const infoBoxStyle = {
  background: '#0b1120',
  border: '1px solid #334155',
  borderRadius: '12px',
  padding: '12px',
  minHeight: '68px',
};

const infoLabelStyle = {
  color: '#94a3b8',
  fontSize: '12px',
  marginBottom: '6px',
  textTransform: 'uppercase',
  fontWeight: 800,
};

const infoValueStyle = {
  color: '#f9fafb',
  fontSize: '15px',
  fontWeight: 700,
  wordBreak: 'break-word',
};

const fieldLabelStyle = {
  display: 'block',
  color: '#cbd5e1',
  fontSize: '13px',
  fontWeight: 800,
  marginBottom: '7px',
  textTransform: 'uppercase',
};

const fieldInputStyle = {
  width: '100%',
  borderRadius: '12px',
  border: '1px solid #334155',
  background: '#0b1120',
  color: '#f9fafb',
  padding: '12px',
  outline: 'none',
};

const noticeStyle = {
  background: '#172554',
  border: '1px solid #2563eb',
  color: '#bfdbfe',
  borderRadius: '12px',
  padding: '13px',
  fontSize: '14px',
  lineHeight: 1.6,
};