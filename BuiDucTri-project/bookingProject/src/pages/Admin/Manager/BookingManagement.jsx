import React, { useState, useEffect } from 'react';
import AdminLayout from '../../../components/Admin/Layout/AdminLayout';
import styles from './BookingManagement.module.css';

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

function calculateNights(checkIn, checkOut) {
  const start = new Date(checkIn);
  const end = new Date(checkOut);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 1;
  }

  const diff = end.getTime() - start.getTime();

  if (diff <= 0) return 1;

  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function getRoomTypeName(room) {
  return (
    room?.loaiPhong?.tenLoai ||
    room?.loaiPhong?.tenLoaiPhong ||
    room?.loaiPhong?.ten ||
    room?.tenLoaiPhong ||
    'N/A'
  );
}

function getRoomPrice(room) {
  return (
    room?.loaiPhong?.gia ||
    room?.loaiPhong?.giaPhong ||
    room?.gia ||
    0
  );
}

function getCustomerName(booking) {
  return booking?.khachHangId?.hoTen || 'N/A';
}

function getCustomerPhone(booking) {
  return booking?.khachHangId?.sdt || 'N/A';
}

function getCustomerEmail(booking) {
  return booking?.khachHangId?.email || 'N/A';
}

function getCustomerCccd(booking) {
  return booking?.khachHangId?.cccd || 'N/A';
}

function getPayment(booking) {
  return booking?.thanhToan || {};
}

function getPaidAmount(booking) {
  const payment = getPayment(booking);
  const total = Number(payment?.tongTienPhaiTra || 0);

  if (Number(payment?.soTienDaThanhToan || 0) > 0) {
    return Number(payment.soTienDaThanhToan);
  }

  if (payment?.trangThaiThanhToan === 'DA_THANH_TOAN') {
    return total;
  }

  return 0;
}

function getRemainingAmount(booking) {
  const payment = getPayment(booking);

  if (payment?.soTienConLai !== undefined) {
    return Number(payment.soTienConLai || 0);
  }

  return Math.max(Number(payment?.tongTienPhaiTra || 0) - getPaidAmount(booking), 0);
}

function getPaymentPlanText(booking) {
  const plan = getPayment(booking)?.hinhThucThanhToan;

  if (plan === 'DAT_COC_60') return 'ĐẶT CỌC 60%';
  if (plan === 'THANH_TOAN_TOAN_BO') return 'THANH TOÁN TOÀN BỘ';

  return 'CHƯA RÕ HÌNH THỨC';
}

function getPaymentStatusText(booking) {
  const payment = getPayment(booking);
  const status = payment?.trangThaiThanhToan;
  const remaining = getRemainingAmount(booking);

  if (status === 'DA_THANH_TOAN' || remaining <= 0) {
    return 'ĐÃ THANH TOÁN';
  }

  if (status === 'THANH_TOAN_MOT_PHAN') {
    return `ĐÃ CỌC - CÒN ${formatCurrency(remaining)}`;
  }

  if (status === 'CHUA_THANH_TOAN') {
    return 'CHƯA THANH TOÁN';
  }

  return status || 'CHƯA RÕ THANH TOÁN';
}

function getPaymentStatusClass(booking) {
  const status = getPayment(booking)?.trangThaiThanhToan;
  const remaining = getRemainingAmount(booking);

  if (status === 'DA_THANH_TOAN' || remaining <= 0) {
    return styles.financeNoteGreen;
  }

  return styles.financeNoteOrange;
}

function getBookingStatusInfo(booking) {
  const status = booking?.trangThaiBooking;
  const cancelInfo = booking?.thongTinHuy || {};

  if (status === 'DA_XAC_NHAN') {
    return {
      text: 'ĐÃ XÁC NHẬN',
      className: styles.statusConfirmed,
      color: '#f59e0b'
    };
  }

  if (status === 'DANG_LUU_TRU') {
    return {
      text: 'ĐANG LƯU TRÚ',
      className: styles.statusInHouse,
      color: '#3b82f6'
    };
  }

  if (status === 'DA_TRA_PHONG') {
    return {
      text: 'HOÀN THÀNH',
      className: styles.statusCheckedOut,
      color: '#22c55e'
    };
  }

  if (status === 'CHO_XAC_NHAN_HUY') {
    return {
      text: 'CHỜ XỬ LÝ HỦY',
      className: styles.statusCanceled,
      color: '#f97316'
    };
  }

  if (status === 'DANG_XU_LY_HOAN_TIEN') {
    return {
      text: 'ĐANG HOÀN TIỀN',
      className: styles.statusCanceled,
      color: '#eab308'
    };
  }

  if (status === 'DA_HUY') {
    if (cancelInfo?.trangThaiHoanTien === 'DA_HOAN') {
      return {
        text: 'ĐÃ HỦY / ĐÃ HOÀN',
        className: styles.statusCanceled,
        color: '#22c55e'
      };
    }

    if (cancelInfo?.trangThaiHoanTien === 'KHONG_HOAN') {
      return {
        text: 'ĐÃ HỦY / KHÔNG HOÀN',
        className: styles.statusCanceled,
        color: '#ef4444'
      };
    }

    return {
      text: 'ĐÃ HỦY',
      className: styles.statusCanceled,
      color: '#ef4444'
    };
  }

  return {
    text: status || 'KHÔNG RÕ',
    className: styles.statusConfirmed,
    color: '#9ca3af'
  };
}

function normalizeBooking(booking) {
  const payment = getPayment(booking);
  const checkIn = new Date(booking.ngayNhanPhong);
  const checkOut = new Date(booking.ngayTraPhong);
  const nights = calculateNights(booking.ngayNhanPhong, booking.ngayTraPhong);
  const statusInfo = getBookingStatusInfo(booking);

  const total = Number(payment?.tongTienPhaiTra || booking?.tongTien || 0);
  const paid = getPaidAmount(booking);
  const balance = getRemainingAmount(booking);
  const cancelInfo = booking?.thongTinHuy || {};

  return {
    raw: booking,

    id: booking.maBooking || booking._id,
    mongoId: booking._id,
    date: formatDate(booking.createdAt),

    name: getCustomerName(booking),
    phone: getCustomerPhone(booking),
    cccd: getCustomerCccd(booking),
    email: getCustomerEmail(booking),

    room: booking?.phongId?.maPhong || 'N/A',
    roomType: getRoomTypeName(booking?.phongId),

    checkIn: formatDate(checkIn),
    checkOut: formatDate(checkOut),
    nights,
    guests: booking.soKhach || 1,

    subTotal: Number(payment?.tongTienPhong || 0),
    serviceTotal: Number(payment?.tongTienDichVu || 0),
    beforeDiscount: Number(payment?.tongTienTruocGiam || 0),
    discount: Number(booking.tienGiamGia || 0),
    extraFee: Number(payment?.tongPhuThu || 0),

    total,
    paid,
    balance,

    paymentPlan: payment?.hinhThucThanhToan || '',
    paymentRate: payment?.tyLeThanhToanTruoc || '',
    paymentMethod: payment?.phuongThuc || '',
    paymentStatus: payment?.trangThaiThanhToan || '',

    paymentPlanText: getPaymentPlanText(booking),
    financeNote: getPaymentStatusText(booking),
    financeNoteClass: getPaymentStatusClass(booking),

    status: statusInfo.text,
    statusClass: statusInfo.className,
    statusColor: statusInfo.color,
    rawStatus: booking.trangThaiBooking,

    cancelInfo,
    refundAmount: Number(cancelInfo?.soTienHoan || 0),
    cancelFee: Number(cancelInfo?.phiHuy || 0),
    refundStatus: cancelInfo?.trangThaiHoanTien || '',
    cancelRequestStatus: cancelInfo?.trangThaiYeuCau || '',

    rawServices: booking.dichVuSuDung || [],
    deskPaymentHistory: payment?.lichSuThuTaiQuay || []
  };
}

export default function BookingManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCccd, setNewCccd] = useState('');
  const [newEmail, setNewEmail] = useState('');

  const todayISO = new Date().toISOString().split('T')[0];
  const tmrISO = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const [newCheckIn, setNewCheckIn] = useState(todayISO);
  const [newCheckOut, setNewCheckOut] = useState(tmrISO);
  const [newRoomNum, setNewRoomNum] = useState('');
  const [newGuests, setNewGuests] = useState(2);
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPaymentPlan, setNewPaymentPlan] = useState('THANH_TOAN_TOAN_BO');
  const [newPaymentMethod, setNewPaymentMethod] = useState('TIEN_MAT');

  const [editingBooking, setEditingBooking] = useState(null);
  const [editStatus, setEditStatus] = useState('');
  const [editRoomNum, setEditRoomNum] = useState('');

  const [detailBooking, setDetailBooking] = useState(null);

  const selectedRoomObj = rooms.find((room) => room.maPhong === newRoomNum);
  const calcNights = calculateNights(newCheckIn, newCheckOut);
  const previewSubTotal = getRoomPrice(selectedRoomObj) * calcNights;
  const previewPaymentRate = newPaymentPlan === 'DAT_COC_60' ? 60 : 100;
  const previewPaidToday = Math.round((previewSubTotal * previewPaymentRate) / 100);
  const previewRemain = Math.max(previewSubTotal - previewPaidToday, 0);

  const fetchAllData = async () => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem('token');

      const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      const [resBookings, resRooms] = await Promise.all([
        fetch(`${API_BASE_URL}/bookings`, { headers }),
        fetch(`${API_BASE_URL}/rooms`, { headers })
      ]);

      const dataBookings = await resBookings.json();
      const dataRooms = await resRooms.json();

      if (!resBookings.ok || !dataBookings.success) {
        throw new Error(dataBookings.message || 'Không tải được danh sách đặt phòng');
      }

      if (!resRooms.ok || !dataRooms.success) {
        throw new Error(dataRooms.message || 'Không tải được danh sách phòng');
      }

      const formattedBookings = (dataBookings.data || []).map(normalizeBooking);

      setBookings(formattedBookings);
      setRooms(dataRooms.data || []);
    } catch (error) {
      console.error('Lỗi tải dữ liệu booking:', error);
      alert(error.message || 'Lỗi kết nối CSDL khi tải danh sách Đơn đặt phòng!');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleCreateBooking = async (event) => {
    event.preventDefault();

    if (!newRoomNum) {
      alert('Vui lòng chọn phòng!');
      return;
    }

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          hoTen: newName,
          sdt: newPhone,
          cccd: newCccd,
          email: newEmail,

          maPhong: newRoomNum,
          ngayNhanPhong: newCheckIn,
          ngayTraPhong: newCheckOut,
          soKhach: Number(newGuests || 1),

          maGiamGiaDaDung: newPromoCode || null,
          maKhuyenMaiApDung: newPromoCode || null,

          hinhThucThanhToan: newPaymentPlan,
          tyLeThanhToanTruoc: newPaymentPlan === 'DAT_COC_60' ? 60 : 100,
          phuongThucThanhToan: newPaymentMethod
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(data.message || 'Lỗi tạo đơn!');
        return;
      }

      alert('Tạo đơn đặt phòng thành công!');
      setIsCreateOpen(false);

      setNewName('');
      setNewPhone('');
      setNewCccd('');
      setNewEmail('');
      setNewPromoCode('');
      setNewRoomNum('');
      setNewPaymentPlan('THANH_TOAN_TOAN_BO');
      setNewPaymentMethod('TIEN_MAT');

      fetchAllData();
    } catch (error) {
      console.error('Lỗi tạo booking:', error);
      alert('Lỗi kết nối máy chủ!');
    }
  };

  const handleUpdateBooking = async (event) => {
    event.preventDefault();

    if (!editingBooking) return;

    if (['CHO_XAC_NHAN_HUY', 'DANG_XU_LY_HOAN_TIEN', 'DA_HUY'].includes(editStatus)) {
      alert('Không cập nhật trạng thái hủy tại màn này. Vui lòng dùng trang Yêu cầu hủy / hoàn tiền.');
      return;
    }

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/bookings/${editingBooking.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          trangThaiBooking: editStatus,
          maPhongMoi: editRoomNum
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(data.message || 'Lỗi cập nhật!');
        return;
      }

      alert('Cập nhật Đơn đặt phòng thành công!');
      setEditingBooking(null);
      fetchAllData();
    } catch (error) {
      console.error('Lỗi cập nhật booking:', error);
      alert('Lỗi kết nối máy chủ!');
    }
  };

  const filteredBookings = bookings.filter((booking) => {
    const keyword = searchTerm.trim().toLowerCase();

    if (!keyword) return true;

    return (
      booking.name.toLowerCase().includes(keyword) ||
      booking.id.toLowerCase().includes(keyword) ||
      booking.phone.toLowerCase().includes(keyword) ||
      booking.email.toLowerCase().includes(keyword) ||
      booking.cccd.toLowerCase().includes(keyword) ||
      booking.room.toLowerCase().includes(keyword) ||
      booking.status.toLowerCase().includes(keyword) ||
      booking.financeNote.toLowerCase().includes(keyword)
    );
  });

  return (
    <AdminLayout activeItem="bookings">
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Booking Management</h1>
          <p className={styles.pageSubtitle}>
            Theo dõi đơn đặt phòng, thanh toán 60%, hủy hoàn tiền và trạng thái lưu trú.
          </p>
        </div>

        <div className={styles.headerRightActions}>
          <button
            type="button"
            className={styles.btnTodayLoad}
            onClick={fetchAllData}
          >
            <span className="material-symbols-outlined">refresh</span>
            LÀM MỚI
          </button>

          <button
            type="button"
            className={styles.btnCreateBooking}
            onClick={() => setIsCreateOpen(true)}
          >
            <span className="material-symbols-outlined">add_circle</span>
            TẠO ĐƠN MỚI
          </button>
        </div>
      </div>

      <div className={styles.searchBar}>
        <span className="material-symbols-outlined">search</span>
        <input
          type="text"
          placeholder="Tìm mã booking, tên KH, SĐT, email, CCCD, phòng, trạng thái..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
      </div>

      {isLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#6b7280' }}>
          Đang kết nối Database tải dữ liệu...
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.bookingTable}>
            <thead>
              <tr>
                <th style={{ width: '13%' }}>MÃ ĐƠN</th>
                <th style={{ width: '20%' }}>KHÁCH HÀNG</th>
                <th style={{ width: '9%', textAlign: 'center' }}>PHÒNG</th>
                <th style={{ width: '18%' }}>LỊCH TRÌNH</th>
                <th style={{ width: '20%' }}>THANH TOÁN</th>
                <th style={{ width: '12%', textAlign: 'center' }}>TRẠNG THÁI</th>
                <th style={{ width: '8%', textAlign: 'center' }}>THAO TÁC</th>
              </tr>
            </thead>

            <tbody>
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>
                    Không có đơn đặt phòng nào!
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>
                      <div className={styles.orderIdBold}>{booking.id}</div>
                      <div className={styles.dateSubText}>{booking.date}</div>
                    </td>

                    <td>
                      <div className={styles.customerNameMain}>{booking.name}</div>
                      <div className={styles.phoneSubText}>{booking.phone}</div>
                      <div className={styles.dateSubText}>{booking.email}</div>
                    </td>

                    <td style={{ textAlign: 'center' }}>
                      <span className={booking.room.startsWith('4') || booking.room.startsWith('5') ? styles.roomLabelGold : styles.roomLabelYellow}>
                        {booking.room}
                      </span>
                    </td>

                    <td>
                      <div className={styles.scheduleRow}>
                        <span>In:</span> <strong>{booking.checkIn}</strong>
                      </div>

                      <div className={styles.scheduleRow}>
                        <span>Out:</span> <strong>{booking.checkOut}</strong>
                      </div>

                      <div className={styles.dateSubText}>
                        {booking.nights} ĐÊM • {booking.guests} KHÁCH
                      </div>
                    </td>

                    <td>
                      <div className={styles.totalPriceBold}>{formatCurrency(booking.total)}</div>

                      <div className={booking.financeNoteClass}>
                        {booking.financeNote}
                      </div>

                      <div className={styles.dateSubText}>
                        Hình thức: {booking.paymentPlanText}
                      </div>

                      <div className={styles.dateSubText}>
                        Đã thu: {formatCurrency(booking.paid)}
                      </div>

                      <div
                        className={styles.dateSubText}
                        style={{ color: booking.balance > 0 ? '#f59e0b' : '#10b981' }}
                      >
                        Còn lại: {formatCurrency(booking.balance)}
                      </div>

                      {booking.rawStatus === 'DA_HUY' && (
                        <div className={styles.dateSubText} style={{ color: '#22c55e' }}>
                          Đã hoàn: {formatCurrency(booking.refundAmount)}
                        </div>
                      )}
                    </td>

                    <td style={{ textAlign: 'center' }}>
                      <span
                        className={`${styles.badgeStatusBase} ${booking.statusClass}`}
                        style={{
                          borderColor: booking.statusColor,
                          color: booking.statusColor
                        }}
                      >
                        {booking.status}
                      </span>

                      {booking.rawStatus === 'DA_HUY' && (
                        <div className={styles.dateSubText} style={{ marginTop: '6px' }}>
                          {booking.refundStatus === 'DA_HOAN'
                            ? 'Hoàn tiền: Đã hoàn'
                            : booking.refundStatus === 'KHONG_HOAN'
                              ? 'Hoàn tiền: Không hoàn'
                              : 'Hoàn tiền: Chưa rõ'}
                        </div>
                      )}

                      {booking.rawStatus === 'CHO_XAC_NHAN_HUY' && (
                        <div className={styles.dateSubText} style={{ marginTop: '6px' }}>
                          Chờ kế toán xử lý
                        </div>
                      )}
                    </td>

                    <td>
                      <div className={styles.actionsCell}>
                        <button
                          type="button"
                          className={styles.actionBtnRow}
                          title="Xem hồ sơ chi tiết"
                          onClick={() => setDetailBooking(booking)}
                        >
                          <span className="material-symbols-outlined">visibility</span>
                        </button>

                        {!['CHO_XAC_NHAN_HUY', 'DANG_XU_LY_HOAN_TIEN', 'DA_HUY'].includes(booking.rawStatus) && (
                          <button
                            type="button"
                            className={styles.actionBtnRow}
                            title="Cập nhật đơn phòng"
                            onClick={() => {
                              setEditingBooking(booking);
                              setEditStatus(booking.rawStatus || 'DA_XAC_NHAN');
                              setEditRoomNum(booking.room);
                            }}
                          >
                            <span className="material-symbols-outlined">edit_square</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {isCreateOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCardLarge}>
            <div className={styles.modalHeader}>
              <div className={styles.headerTitleWrap}>
                <span className="material-symbols-outlined" style={{ color: '#d4af37' }}>note_add</span>
                <div>
                  <h3>KHỞI TẠO ĐƠN ĐẶT PHÒNG MỚI</h3>
                  <p>NHẬP HỒ SƠ, CHỌN PHÒNG, HÌNH THỨC THANH TOÁN</p>
                </div>
              </div>

              <button
                type="button"
                className={styles.btnCloseModal}
                onClick={() => setIsCreateOpen(false)}
              >
                ×
              </button>
            </div>

            <form className={styles.modalBodyForm} onSubmit={handleCreateBooking}>
              <div className={styles.modalMainGrid}>
                <div className={styles.formLeftColumn}>
                  <h5 className={styles.blockSectionTitle}>👤 1. HỒ SƠ KHÁCH HÀNG</h5>

                  <div className={styles.formGridTwo}>
                    <div className={styles.formGroup}>
                      <label>HỌ VÀ TÊN (*)</label>
                      <input
                        type="text"
                        className={styles.inputControl}
                        value={newName}
                        onChange={(event) => setNewName(event.target.value)}
                        required
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label>SỐ ĐIỆN THOẠI (*)</label>
                      <input
                        type="text"
                        className={styles.inputControl}
                        value={newPhone}
                        onChange={(event) => setNewPhone(event.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className={styles.formGridTwo}>
                    <div className={styles.formGroup}>
                      <label>CCCD / PASSPORT (*)</label>
                      <input
                        type="text"
                        className={styles.inputControl}
                        value={newCccd}
                        onChange={(event) => setNewCccd(event.target.value)}
                        required
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label>EMAIL</label>
                      <input
                        type="email"
                        className={styles.inputControl}
                        value={newEmail}
                        onChange={(event) => setNewEmail(event.target.value)}
                      />
                    </div>
                  </div>

                  <h5 className={styles.blockSectionTitle} style={{ marginTop: '1.25rem' }}>
                    📅 2. LỊCH TRÌNH LƯU TRÚ
                  </h5>

                  <div className={styles.formGridThree}>
                    <div className={styles.formGroup}>
                      <label>NGÀY ĐẾN</label>
                      <input
                        type="date"
                        min={todayISO}
                        className={styles.inputControl}
                        value={newCheckIn}
                        onChange={(event) => setNewCheckIn(event.target.value)}
                        required
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label>NGÀY ĐI</label>
                      <input
                        type="date"
                        min={newCheckIn}
                        className={styles.inputControl}
                        value={newCheckOut}
                        onChange={(event) => setNewCheckOut(event.target.value)}
                        required
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label>SỐ ĐÊM</label>
                      <input
                        type="text"
                        className={styles.inputControlDisabled}
                        value={`${calcNights} Đêm`}
                        disabled
                      />
                    </div>
                  </div>

                  <div className={styles.formGridTwo}>
                    <div className={styles.formGroup}>
                      <label>CHỌN PHÒNG TRỐNG (*)</label>
                      <select
                        className={styles.selectControl}
                        value={newRoomNum}
                        onChange={(event) => setNewRoomNum(event.target.value)}
                        required
                      >
                        <option value="">-- Chọn phòng trống --</option>
                        {rooms.filter((room) => room.trangThai === 'TRONG').map((room) => (
                          <option key={room._id} value={room.maPhong}>
                            {room.maPhong} - {getRoomTypeName(room)} ({formatCurrency(getRoomPrice(room))}/đêm)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.formGroup}>
                      <label>SỐ LƯỢNG KHÁCH</label>
                      <input
                        type="number"
                        min="1"
                        max="6"
                        value={newGuests}
                        onChange={(event) => setNewGuests(event.target.value)}
                        className={styles.inputControl}
                      />
                    </div>
                  </div>

                  <h5 className={styles.blockSectionTitle} style={{ marginTop: '1.25rem' }}>
                    💳 3. THANH TOÁN
                  </h5>

                  <div className={styles.formGridTwo}>
                    <div className={styles.formGroup}>
                      <label>HÌNH THỨC THANH TOÁN</label>
                      <select
                        className={styles.selectControl}
                        value={newPaymentPlan}
                        onChange={(event) => setNewPaymentPlan(event.target.value)}
                      >
                        <option value="THANH_TOAN_TOAN_BO">Thanh toán toàn bộ 100%</option>
                        <option value="DAT_COC_60">Thanh toán trước 60%</option>
                      </select>
                    </div>

                    <div className={styles.formGroup}>
                      <label>PHƯƠNG THỨC THANH TOÁN</label>
                      <select
                        className={styles.selectControl}
                        value={newPaymentMethod}
                        onChange={(event) => setNewPaymentMethod(event.target.value)}
                      >
                        <option value="TIEN_MAT">Tiền mặt</option>
                        <option value="CHUYEN_KHOAN">Chuyển khoản</option>
                        <option value="THE">Thẻ</option>
                      </select>
                    </div>
                  </div>

                  <h5 className={styles.blockSectionTitle} style={{ marginTop: '1.25rem' }}>
                    🏷️ 4. MÃ KHUYẾN MÃI
                  </h5>

                  <div className={styles.promoInputRow}>
                    <input
                      type="text"
                      placeholder="Nhập mã nếu có"
                      className={styles.inputControl}
                      value={newPromoCode}
                      onChange={(event) => setNewPromoCode(event.target.value.toUpperCase())}
                    />
                  </div>
                </div>

                <div className={styles.financeRightCardColumn}>
                  <h5 className={styles.financeCardTitle}>🧾 TẠM TÍNH</h5>

                  <div className={styles.financeBillRow}>
                    <span>Giá phòng / đêm</span>
                    <strong>{formatCurrency(getRoomPrice(selectedRoomObj))}</strong>
                  </div>

                  <div
                    className={styles.financeBillRow}
                    style={{ borderBottom: '1px dashed #2d3748', paddingBottom: '0.5rem' }}
                  >
                    <span>Số đêm lưu trú</span>
                    <strong>x {calcNights} Đêm</strong>
                  </div>

                  <div className={styles.financeBillRow} style={{ marginTop: '0.5rem' }}>
                    <span>Tạm tính</span>
                    <strong>{formatCurrency(previewSubTotal)}</strong>
                  </div>

                  <div className={styles.financeBillRow}>
                    <span>Tỷ lệ thanh toán trước</span>
                    <strong>{previewPaymentRate}%</strong>
                  </div>

                  <div className={styles.financeBillRow} style={{ color: '#10b981' }}>
                    <span>Thu trước</span>
                    <strong>{formatCurrency(previewPaidToday)}</strong>
                  </div>

                  <div className={styles.financeBillRow} style={{ color: previewRemain > 0 ? '#ef4444' : '#10b981' }}>
                    <span>Còn lại tại quầy</span>
                    <strong>{formatCurrency(previewRemain)}</strong>
                  </div>

                  <div className={styles.totalPayHighlightBox}>
                    <span>TỔNG DỰ KIẾN</span>
                    <h2>{formatCurrency(previewSubTotal)}</h2>
                  </div>

                  <p style={{ fontSize: '12px', color: '#9ca3af', textAlign: 'center', marginTop: '0.5rem' }}>
                    Khuyến mãi thực tế sẽ được backend kiểm tra và trừ khi xác nhận.
                  </p>
                </div>
              </div>

              <div className={styles.modalActionsRow}>
                <button
                  type="button"
                  className={styles.btnCancel}
                  onClick={() => setIsCreateOpen(false)}
                >
                  HỦY BỎ
                </button>

                <button type="submit" className={styles.btnConfirmOrder}>
                  ✓ XÁC NHẬN ĐẶT PHÒNG
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingBooking && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCardLarge}>
            <div className={styles.modalHeader}>
              <div className={styles.headerTitleWrap}>
                <span className="material-symbols-outlined" style={{ color: '#d4af37' }}>edit_document</span>
                <div>
                  <h3>CẬP NHẬT ĐƠN ĐẶT PHÒNG</h3>
                  <span className={styles.idBadgeMini}>{editingBooking.id}</span>
                </div>
              </div>

              <button
                type="button"
                className={styles.btnCloseModal}
                onClick={() => setEditingBooking(null)}
              >
                ×
              </button>
            </div>

            <form className={styles.modalBodyForm} onSubmit={handleUpdateBooking}>
              <div className={styles.modalMainGrid}>
                <div className={styles.formLeftColumn}>
                  <h5 className={styles.blockSectionTitle}>👤 1. HỒ SƠ KHÁCH HÀNG</h5>

                  <div className={styles.formGridTwo}>
                    <div className={styles.formGroup}>
                      <label>HỌ VÀ TÊN</label>
                      <input type="text" className={styles.inputControlDisabled} value={editingBooking.name} disabled />
                    </div>

                    <div className={styles.formGroup}>
                      <label>SỐ ĐIỆN THOẠI</label>
                      <input type="text" className={styles.inputControlDisabled} value={editingBooking.phone} disabled />
                    </div>
                  </div>

                  <h5 className={styles.blockSectionTitle} style={{ marginTop: '1.25rem' }}>
                    📅 2. LỊCH TRÌNH VÀ PHÒNG
                  </h5>

                  <div className={styles.formGridThree}>
                    <div className={styles.formGroup}>
                      <label>NGÀY ĐẾN</label>
                      <input type="text" className={styles.inputControlDisabled} value={editingBooking.checkIn} disabled />
                    </div>

                    <div className={styles.formGroup}>
                      <label>NGÀY ĐI</label>
                      <input type="text" className={styles.inputControlDisabled} value={editingBooking.checkOut} disabled />
                    </div>

                    <div className={styles.formGroup}>
                      <label>SỐ ĐÊM</label>
                      <input type="text" className={styles.inputControlDisabled} value={`${editingBooking.nights} Đêm`} disabled />
                    </div>
                  </div>

                  <div className={styles.formGridTwo}>
                    <div className={styles.formGroup}>
                      <label>HẠNG PHÒNG HIỆN TẠI</label>
                      <input type="text" className={styles.inputControlDisabled} value={editingBooking.roomType} disabled />
                    </div>

                    <div className={styles.formGroup}>
                      <label>ĐỔI PHÒNG KHÁC</label>
                      <select
                        className={styles.selectControl}
                        value={editRoomNum}
                        onChange={(event) => setEditRoomNum(event.target.value)}
                      >
                        <option value={editingBooking.room}>Giữ nguyên {editingBooking.room}</option>
                        {rooms.filter((room) => room.trangThai === 'TRONG').map((room) => (
                          <option key={room._id} value={room.maPhong}>
                            Đổi sang {room.maPhong} ({getRoomTypeName(room)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className={styles.financeRightCardColumn}>
                  <div className={styles.formGroup}>
                    <label style={{ color: '#d4af37' }}>TRẠNG THÁI BOOKING</label>
                    <select
                      className={styles.selectControlHighlight}
                      value={editStatus}
                      onChange={(event) => setEditStatus(event.target.value)}
                    >
                      <option value="DA_XAC_NHAN">ĐÃ XÁC NHẬN</option>
                      <option value="DANG_LUU_TRU">ĐANG LƯU TRÚ</option>
                      <option value="DA_TRA_PHONG">HOÀN THÀNH</option>
                    </select>
                  </div>

                  <h5 className={styles.financeCardTitle} style={{ marginTop: '1.5rem' }}>
                    🧾 CHI TIẾT THANH TOÁN
                  </h5>

                  <div className={styles.financeBillRow}>
                    <span>Tổng đơn sau giảm</span>
                    <strong>{formatCurrency(editingBooking.total)}</strong>
                  </div>

                  <div className={styles.financeBillRow} style={{ color: '#10b981' }}>
                    <span>Đã thu</span>
                    <strong>{formatCurrency(editingBooking.paid)}</strong>
                  </div>

                  <div className={styles.financeBillRow} style={{ color: editingBooking.balance > 0 ? '#ef4444' : '#10b981', fontWeight: 'bold' }}>
                    <span>Còn lại</span>
                    <strong>{formatCurrency(editingBooking.balance)}</strong>
                  </div>

                  <div className={styles.totalPayHighlightBox}>
                    <span>HÌNH THỨC</span>
                    <h2 style={{ fontSize: '20px' }}>{editingBooking.paymentPlanText}</h2>
                  </div>

                  <p style={{ color: '#9ca3af', fontSize: '12px', lineHeight: 1.6 }}>
                    Không xử lý hủy hoặc hoàn tiền tại màn này. Các đơn hủy phải đi qua trang “Yêu cầu hủy / hoàn tiền”.
                  </p>
                </div>
              </div>

              <div className={styles.modalActionsRowEdit}>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '1rem' }}>
                  <button
                    type="button"
                    className={styles.btnCancel}
                    onClick={() => setEditingBooking(null)}
                  >
                    ĐÓNG
                  </button>

                  <button type="submit" className={styles.btnSaveUpdate}>
                    💾 LƯU CẬP NHẬT
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {detailBooking && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCardLarge} style={{ background: '#111827' }}>
            <div className={styles.modalHeader}>
              <div className={styles.headerTitleWrap}>
                <span className="material-symbols-outlined" style={{ color: '#d4af37' }}>receipt_long</span>
                <div>
                  <h3>HỒ SƠ CHI TIẾT ĐƠN ĐẶT PHÒNG</h3>
                  <span className={styles.idBadgeGreenMain}>{detailBooking.id}</span>
                </div>
              </div>

              <button
                type="button"
                className={styles.btnCloseModal}
                onClick={() => setDetailBooking(null)}
              >
                ×
              </button>
            </div>

            <div className={styles.detailModalBody}>
              <div className={styles.modalMainGrid}>
                <div className={styles.detailLeftGridWrap}>
                  <div className={styles.formGridTwo}>
                    <div className={styles.infoBlockDetail}>
                      <h6>🛄 KHÁCH HÀNG ĐẠI DIỆN</h6>
                      <p><span>Họ và tên:</span> <strong>{detailBooking.name}</strong></p>
                      <p><span>Số ĐT:</span> <strong>{detailBooking.phone}</strong></p>
                      <p><span>CCCD/Pass:</span> <strong>{detailBooking.cccd}</strong></p>
                      <p><span>Email:</span> <strong>{detailBooking.email}</strong></p>
                    </div>

                    <div className={styles.infoBlockDetail}>
                      <h6>🔑 CHI TIẾT LƯU TRÚ</h6>

                      <div className={styles.roomBadgePreviewBox}>
                        <div className={styles.roomMiniNum}>{detailBooking.room}</div>
                        <div>
                          <strong>{detailBooking.roomType}</strong>
                          <p style={{ margin: 0, fontSize: '11px', color: '#6b7280' }}>
                            {detailBooking.guests} Khách
                          </p>
                        </div>
                      </div>

                      <p style={{ marginTop: '0.75rem' }}><span>Check-in:</span> <strong>{detailBooking.checkIn}</strong></p>
                      <p><span>Check-out:</span> <strong>{detailBooking.checkOut}</strong></p>
                      <p><span>Trạng thái:</span> <strong>{detailBooking.status}</strong></p>
                    </div>
                  </div>

                  <div className={styles.servicesAttachedSection}>
                    <h6>🛎️ DỊCH VỤ ĐÃ GỌI KÈM TRONG PHÒNG</h6>

                    <table className={styles.serviceTableSub}>
                      <thead>
                        <tr>
                          <th>Tên Dịch Vụ</th>
                          <th>Số lượng</th>
                          <th>Thành tiền</th>
                        </tr>
                      </thead>

                      <tbody>
                        {detailBooking.rawServices && detailBooking.rawServices.length > 0 ? (
                          detailBooking.rawServices.map((service, index) => (
                            <tr key={index}>
                              <td>
                                {service.tenDichVuSnapshot || service.dichVuId?.tenDichVu || 'Dịch vụ'}
                                <div style={{ fontSize: '10px', color: '#4b5563' }}>
                                  MÃ: {service.dichVuId?.maDichVu || service.maDichVu || 'N/A'}
                                </div>
                              </td>
                              <td>{service.soLuong}</td>
                              <td style={{ fontWeight: 'bold', color: '#fff' }}>
                                {formatCurrency(service.thanhTien)}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="3" style={{ textAlign: 'center', fontStyle: 'italic', color: '#9ca3af' }}>
                              Phòng chưa gọi thêm dịch vụ nào.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {detailBooking.rawStatus === 'DA_HUY' && (
                    <div className={styles.servicesAttachedSection} style={{ marginTop: '1rem' }}>
                      <h6>↩️ THÔNG TIN HỦY / HOÀN TIỀN</h6>
                      <p><span>Lý do hủy:</span> <strong>{detailBooking.cancelInfo?.lyDo || 'Không có'}</strong></p>
                      <p><span>Trạng thái yêu cầu:</span> <strong>{detailBooking.cancelRequestStatus || '---'}</strong></p>
                      <p><span>Trạng thái hoàn tiền:</span> <strong>{detailBooking.refundStatus || '---'}</strong></p>
                      <p><span>Số tiền hoàn:</span> <strong>{formatCurrency(detailBooking.refundAmount)}</strong></p>
                      <p><span>Phí hủy:</span> <strong>{formatCurrency(detailBooking.cancelFee)}</strong></p>
                      <p><span>Mã giao dịch:</span> <strong>{detailBooking.cancelInfo?.maGiaoDichHoanTien || 'Không có'}</strong></p>
                    </div>
                  )}
                </div>

                <div className={styles.detailRightFinanceWrap}>
                  <div className={styles.financeRightCardColumn} style={{ margin: 0, height: 'auto' }}>
                    <h5 className={styles.financeCardTitle}>📊 TỔNG KẾT CHI PHÍ</h5>

                    <div className={styles.financeBillRow}>
                      <span>Tiền phòng</span>
                      <strong>{formatCurrency(detailBooking.subTotal)}</strong>
                    </div>

                    <div className={styles.financeBillRow}>
                      <span>Dịch vụ thêm</span>
                      <strong>{formatCurrency(detailBooking.serviceTotal)}</strong>
                    </div>

                    <div className={styles.financeBillRow}>
                      <span>Tổng trước giảm</span>
                      <strong>{formatCurrency(detailBooking.beforeDiscount)}</strong>
                    </div>

                    {detailBooking.discount > 0 && (
                      <div className={styles.financeBillRow} style={{ color: '#10b981' }}>
                        <span>Khuyến mãi</span>
                        <strong>- {formatCurrency(detailBooking.discount)}</strong>
                      </div>
                    )}

                    {detailBooking.extraFee > 0 && (
                      <div className={styles.financeBillRow} style={{ color: '#ef4444' }}>
                        <span>Phụ thu</span>
                        <strong>{formatCurrency(detailBooking.extraFee)}</strong>
                      </div>
                    )}

                    <div className={styles.totalPayHighlightBox} style={{ background: '#0b0f19' }}>
                      <span>TỔNG ĐƠN SAU GIẢM</span>
                      <h2 style={{ color: '#d4af37' }}>{formatCurrency(detailBooking.total)}</h2>
                    </div>

                    <div className={styles.financeBillRow} style={{ marginTop: '0.75rem', color: '#10b981' }}>
                      <span>ĐÃ THU</span>
                      <strong>{formatCurrency(detailBooking.paid)}</strong>
                    </div>

                    <div className={styles.financeBillRow} style={{ color: detailBooking.balance > 0 ? '#ef4444' : '#10b981', fontWeight: 'bold' }}>
                      <span>CÒN LẠI PHẢI THU</span>
                      <strong>{formatCurrency(detailBooking.balance)}</strong>
                    </div>

                    <div className={styles.financeBillRow}>
                      <span>Hình thức</span>
                      <strong>{detailBooking.paymentPlanText}</strong>
                    </div>

                    <div className={styles.financeBillRow}>
                      <span>Trạng thái thanh toán</span>
                      <strong>{detailBooking.financeNote}</strong>
                    </div>

                    {detailBooking.deskPaymentHistory.length > 0 && (
                      <div style={{ marginTop: '1rem' }}>
                        <h6 style={{ color: '#d4af37', marginBottom: '0.5rem' }}>
                          LỊCH SỬ THU TẠI QUẦY
                        </h6>

                        {detailBooking.deskPaymentHistory.map((item, index) => (
                          <div key={index} className={styles.dateSubText} style={{ marginBottom: '0.35rem' }}>
                            {formatCurrency(item.soTien)} • {item.phuongThuc} • {item.loaiThu}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.detailFooterRow}>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '1rem' }}>
                  <button
                    type="button"
                    className={styles.btnHistoryClose}
                    onClick={() => setDetailBooking(null)}
                  >
                    ĐÓNG
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}