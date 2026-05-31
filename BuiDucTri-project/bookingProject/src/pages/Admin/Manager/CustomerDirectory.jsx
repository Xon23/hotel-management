import React, { useState, useEffect } from 'react';
import AdminLayout from '../../../components/Admin/Layout/AdminLayout';
import styles from './CustomerDirectory.module.css';

const API_BASE_URL = 'http://localhost:8000/api';

function formatCurrency(value) {
  return Number(value || 0).toLocaleString('vi-VN') + ' đ';
}

function formatMillion(value) {
  const numberValue = Number(value || 0);

  if (numberValue <= 0) return '0 VND';

  return `${(numberValue / 1000000).toFixed(1)}M`;
}

function formatDate(value) {
  if (!value) return '---';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '---';

  return date.toLocaleDateString('vi-VN');
}

function getPayment(booking) {
  return booking?.thanhToan || {};
}

function getCancelInfo(booking) {
  return booking?.thongTinHuy || {};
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

function getNetSpentAmount(booking) {
  const paid = getPaidAmount(booking);
  const cancelInfo = getCancelInfo(booking);
  const refund = Number(cancelInfo?.soTienHoan || 0);

  if (booking?.trangThaiBooking === 'DA_HUY') {
    return Math.max(paid - refund, 0);
  }

  return paid;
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

function getPaymentNote(booking) {
  const payment = getPayment(booking);
  const cancelInfo = getCancelInfo(booking);
  const remaining = getRemainingAmount(booking);

  if (booking?.trangThaiBooking === 'DA_HUY' && cancelInfo?.trangThaiHoanTien === 'DA_HOAN') {
    return {
      text: `ĐÃ HOÀN ${formatCurrency(cancelInfo?.soTienHoan)}`,
      type: 'cancel',
    };
  }

  if (booking?.trangThaiBooking === 'DA_HUY') {
    return {
      text: 'ĐÃ HỦY',
      type: 'cancel',
    };
  }

  if (payment?.trangThaiThanhToan === 'DA_THANH_TOAN' || remaining <= 0) {
    return {
      text: 'ĐÃ THANH TOÁN',
      type: 'paid',
    };
  }

  if (payment?.trangThaiThanhToan === 'THANH_TOAN_MOT_PHAN') {
    return {
      text: `ĐÃ CỌC - CÒN ${formatCurrency(remaining)}`,
      type: 'partial',
    };
  }

  return {
    text: 'CHƯA THANH TOÁN',
    type: 'unpaid',
  };
}

function getBookingStatus(booking) {
  switch (booking?.trangThaiBooking) {
    case 'DA_XAC_NHAN':
      return {
        text: 'ĐÃ XÁC NHẬN',
        className: styles.statusPending,
      };

    case 'DANG_LUU_TRU':
      return {
        text: 'ĐANG LƯU TRÚ',
        className: styles.statusPending,
      };

    case 'DA_TRA_PHONG':
      return {
        text: 'HOÀN THÀNH',
        className: styles.statusSuccess,
      };

    case 'CHO_XAC_NHAN_HUY':
      return {
        text: 'CHỜ XỬ LÝ HỦY',
        className: styles.statusPending,
      };

    case 'DANG_XU_LY_HOAN_TIEN':
      return {
        text: 'ĐANG HOÀN TIỀN',
        className: styles.statusPending,
      };

    case 'DA_HUY': {
      const cancelInfo = getCancelInfo(booking);

      if (cancelInfo?.trangThaiHoanTien === 'DA_HOAN') {
        return {
          text: 'ĐÃ HỦY / ĐÃ HOÀN',
          className: styles.statusCancel,
        };
      }

      return {
        text: 'ĐÃ HỦY',
        className: styles.statusCancel,
      };
    }

    default:
      return {
        text: booking?.trangThaiBooking || 'KHÔNG RÕ',
        className: styles.statusPending,
      };
  }
}

function getPaymentPlanText(booking) {
  const plan = getPayment(booking)?.hinhThucThanhToan;

  if (plan === 'DAT_COC_60') return 'Đặt cọc 60%';
  if (plan === 'THANH_TOAN_TOAN_BO') return 'Thanh toán 100%';

  return 'Chưa rõ';
}

function getRankBySpent(totalSpentNum) {
  if (totalSpentNum >= 100000000) {
    return {
      rank: 'DIAMOND',
      label: 'DIAMOND',
    };
  }

  if (totalSpentNum >= 50000000) {
    return {
      rank: 'GOLD',
      label: 'GOLD',
    };
  }

  if (totalSpentNum >= 15000000) {
    return {
      rank: 'SILVER',
      label: 'SILVER',
    };
  }

  return {
    rank: 'STANDARD',
    label: 'STANDARD',
  };
}

function getBookingCustomerId(booking) {
  if (!booking?.khachHangId) return '';

  if (typeof booking.khachHangId === 'string') {
    return booking.khachHangId;
  }

  return String(booking.khachHangId?._id || '');
}

function buildDisplayId(customerId) {
  const idText = String(customerId || '');

  if (!idText) return 'KH-N/A';

  return `KH-${idText.substring(idText.length - 5).toUpperCase()}`;
}

export default function CustomerDirectory() {
  const [searchTerm, setSearchTerm] = useState('');
  const [historySearchTerm, setHistorySearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const [customers, setCustomers] = useState([]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addName, setAddName] = useState('');
  const [addCccd, setAddCccd] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addAddress, setAddAddress] = useState('');

  const [editingCustomer, setEditingCustomer] = useState(null);
  const [editName, setEditName] = useState('');
  const [editCccd, setEditCccd] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAddress, setEditAddress] = useState('');

  const [historyCustomer, setHistoryCustomer] = useState(null);

  const fetchAllData = async () => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem('token');

      const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      const [resCust, resBookings] = await Promise.all([
        fetch(`${API_BASE_URL}/customers`, { headers }),
        fetch(`${API_BASE_URL}/bookings`, { headers }),
      ]);

      const dataCust = await resCust.json();
      const dataBookings = await resBookings.json();

      if (!resCust.ok || !dataCust.success) {
        throw new Error(dataCust.message || 'Không tải được danh sách khách hàng');
      }

      if (!resBookings.ok || !dataBookings.success) {
        throw new Error(dataBookings.message || 'Không tải được lịch sử đặt phòng');
      }

      const allBookings = dataBookings.data || [];

      const formattedCustomers = (dataCust.data || []).map((customer) => {
        const customerId = String(customer._id || '');

        const custBookings = allBookings.filter((booking) => {
          return getBookingCustomerId(booking) === customerId;
        });

        const completedBookings = custBookings.filter((booking) => {
          return booking.trangThaiBooking !== 'DA_HUY';
        });

        const totalSpentNum = custBookings.reduce((sum, booking) => {
          return sum + getNetSpentAmount(booking);
        }, 0);

        const totalOriginalRevenue = custBookings.reduce((sum, booking) => {
          if (booking.trangThaiBooking === 'DA_HUY') return sum;

          return sum + Number(booking.thanhToan?.tongTienPhaiTra || 0);
        }, 0);

        const totalDebt = custBookings.reduce((sum, booking) => {
          if (booking.trangThaiBooking === 'DA_HUY') return sum;

          return sum + getRemainingAmount(booking);
        }, 0);

        const totalRefund = custBookings.reduce((sum, booking) => {
          return sum + Number(booking.thongTinHuy?.soTienHoan || 0);
        }, 0);

        const rankInfo = getRankBySpent(totalSpentNum);

        const formattedHistory = custBookings.map((booking) => {
          const paymentNote = getPaymentNote(booking);
          const statusInfo = getBookingStatus(booking);

          return {
            id: booking.maBooking,
            room: booking.phongId?.maPhong || 'N/A',
            roomType: getRoomTypeName(booking.phongId),
            checkIn: formatDate(booking.ngayNhanPhong),
            checkOut: formatDate(booking.ngayTraPhong),
            duration: `${booking.soKhach || 1} KHÁCH • ${getPaymentPlanText(booking)}`,
            total: Number(booking.thanhToan?.tongTienPhaiTra || 0),
            paid: getPaidAmount(booking),
            debt: getRemainingAmount(booking),
            refund: Number(booking.thongTinHuy?.soTienHoan || 0),
            status: statusInfo.text,
            statusClass: statusInfo.className,
            note: paymentNote.text,
            noteType: paymentNote.type,
          };
        });

        return {
          id: customerId,
          displayId: buildDisplayId(customerId),

          name: customer.hoTen || 'Chưa có tên',
          joinDate: formatDate(customer.createdAt),
          phone: customer.sdt || 'Chưa có SĐT',
          email: customer.email || 'Chưa cập nhật',
          identityLabel: 'CCCD/Pass',
          identityVal: customer.cccd || 'Chưa cập nhật',
          address: customer.diaChi || 'Chưa cập nhật địa chỉ',

          rank: rankInfo.rank,

          stats: {
            totalBookings: custBookings.length,
            completedBookings: completedBookings.length,
            totalSpent: formatMillion(totalSpentNum),
            totalSpentNum,
            totalOriginalRevenue,
            totalDebt,
            totalRefund,
            rankLabel: rankInfo.label,
          },

          bookingHistory: formattedHistory,
        };
      });

      setCustomers(formattedCustomers);
    } catch (error) {
      console.error('Lỗi tải dữ liệu khách hàng:', error);
      alert(error.message || 'Lỗi kết nối Backend tải dữ liệu Khách hàng!');
      setCustomers([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleSaveNewCustomer = async (event) => {
    event.preventDefault();

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/customers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          hoTen: addName,
          sdt: addPhone,
          cccd: addCccd,
          email: addEmail,
          diaChi: addAddress,
        }),
      });

      const data = await response.json();

      if (data.success) {
        alert('Tạo hồ sơ khách hàng thành công!');

        setIsAddModalOpen(false);

        setAddName('');
        setAddCccd('');
        setAddPhone('');
        setAddEmail('');
        setAddAddress('');

        fetchAllData();
      } else {
        alert(data.message || 'Lỗi tạo hồ sơ!');
      }
    } catch (error) {
      console.error('Lỗi tạo khách hàng:', error);
      alert('Lỗi kết nối máy chủ!');
    }
  };

  const handleOpenEditModal = (customer) => {
    setEditingCustomer(customer);
    setEditName(customer.name);
    setEditCccd(customer.identityVal === 'Chưa cập nhật' ? '' : customer.identityVal);
    setEditPhone(customer.phone === 'Chưa có SĐT' ? '' : customer.phone);
    setEditEmail(customer.email === 'Chưa cập nhật' ? '' : customer.email);
    setEditAddress(customer.address === 'Chưa cập nhật địa chỉ' ? '' : customer.address);
  };

  const handleUpdateCustomer = async (event) => {
    event.preventDefault();

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/customers/${editingCustomer.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          hoTen: editName,
          sdt: editPhone,
          cccd: editCccd,
          email: editEmail,
          diaChi: editAddress,
        }),
      });

      const data = await response.json();

      if (data.success) {
        alert('Cập nhật hồ sơ thành công!');

        setEditingCustomer(null);
        fetchAllData();
      } else {
        alert(data.message || 'Lỗi cập nhật hồ sơ!');
      }
    } catch (error) {
      console.error('Lỗi cập nhật khách hàng:', error);
      alert('Lỗi kết nối máy chủ!');
    }
  };

  const filteredCustomers = customers.filter((customer) => {
    const keyword = searchTerm.trim().toLowerCase();

    if (!keyword) return true;

    return (
      (customer.name || '').toLowerCase().includes(keyword) ||
      (customer.phone || '').toLowerCase().includes(keyword) ||
      (customer.email || '').toLowerCase().includes(keyword) ||
      (customer.identityVal || '').toLowerCase().includes(keyword) ||
      (customer.address || '').toLowerCase().includes(keyword) ||
      (customer.displayId || '').toLowerCase().includes(keyword) ||
      (customer.rank || '').toLowerCase().includes(keyword)
    );
  });

  const filteredHistory = historyCustomer?.bookingHistory.filter((item) => {
    const keyword = historySearchTerm.trim().toLowerCase();

    if (!keyword) return true;

    return (
      item.id.toLowerCase().includes(keyword) ||
      item.room.toLowerCase().includes(keyword) ||
      item.roomType.toLowerCase().includes(keyword) ||
      item.status.toLowerCase().includes(keyword) ||
      item.note.toLowerCase().includes(keyword)
    );
  }) || [];

  const getRankClass = (rank) => {
    switch (rank) {
      case 'DIAMOND':
        return styles.rankDiamond;

      case 'GOLD':
        return styles.rankGold;

      default:
        return styles.rankStandard;
    }
  };

  const getNoteClass = (noteType) => {
    if (noteType === 'paid') return styles.noteGreen;
    if (noteType === 'partial') return styles.noteOrange;
    if (noteType === 'cancel') return styles.noteOrange;

    return styles.noteOrange;
  };

  return (
    <AdminLayout activeItem="customers">
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Customer Directory</h1>

          <p className={styles.pageSubtitle}>
            Danh sách hồ sơ, hạng thành viên, tổng đã chi, công nợ và lịch sử đặt phòng của khách hàng.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            type="button"
            className={styles.btnAddCustomer}
            onClick={fetchAllData}
          >
            <span className="material-symbols-outlined">refresh</span>
            LÀM MỚI
          </button>

          <button
            type="button"
            className={styles.btnAddCustomer}
            onClick={() => setIsAddModalOpen(true)}
          >
            <span className="material-symbols-outlined">add</span>
            THÊM KHÁCH HÀNG
          </button>
        </div>
      </div>

      <div className={styles.searchBar}>
        <span className="material-symbols-outlined">search</span>

        <input
          type="text"
          placeholder="Tìm theo Tên KH, SĐT, email, CCCD, địa chỉ, hạng..."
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
          <table className={styles.customerTable}>
            <thead>
              <tr>
                <th style={{ width: '12%' }}>MÃ KH</th>
                <th style={{ width: '22%' }}>KHÁCH HÀNG</th>
                <th style={{ width: '20%' }}>LIÊN HỆ</th>
                <th style={{ width: '22%' }}>ĐỊNH DANH & ĐỊA CHỈ</th>
                <th style={{ width: '14%' }}>HẠNG / CHI TIÊU</th>
                <th style={{ width: '10%', textAlign: 'center' }}>THAO TÁC</th>
              </tr>
            </thead>

            <tbody>
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>
                    Không có hồ sơ khách hàng nào!
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td className={styles.customerId}>
                      {customer.displayId}
                    </td>

                    <td>
                      <div className={styles.customerName}>
                        {customer.name}
                      </div>

                      <div className={styles.subText}>
                        Gia nhập: {customer.joinDate}
                      </div>

                      <div className={styles.subText}>
                        {customer.stats.totalBookings} đơn đặt phòng
                      </div>
                    </td>

                    <td>
                      <div className={styles.contactPhone}>
                        {customer.phone}
                      </div>

                      <div className={styles.subText}>
                        {customer.email}
                      </div>
                    </td>

                    <td>
                      <div className={styles.identityRow}>
                        <span className={styles.idLabel}>
                          {customer.identityLabel}:
                        </span>

                        <span className={styles.idVal}>
                          {customer.identityVal}
                        </span>
                      </div>

                      <div className={styles.subText} style={{ marginTop: '0.2rem' }}>
                        {customer.address}
                      </div>
                    </td>

                    <td>
                      <span className={`${styles.rankBadge} ${getRankClass(customer.rank)}`}>
                        {customer.rank}
                      </span>

                      <div className={styles.subText} style={{ marginTop: '0.35rem', color: '#d4af37', fontWeight: 800 }}>
                        Đã chi: {formatCurrency(customer.stats.totalSpentNum)}
                      </div>

                      {customer.stats.totalDebt > 0 && (
                        <div className={styles.subText} style={{ color: '#f59e0b' }}>
                          Công nợ: {formatCurrency(customer.stats.totalDebt)}
                        </div>
                      )}

                      {customer.stats.totalRefund > 0 && (
                        <div className={styles.subText} style={{ color: '#ef4444' }}>
                          Đã hoàn: {formatCurrency(customer.stats.totalRefund)}
                        </div>
                      )}
                    </td>

                    <td>
                      <div className={styles.actionsCell}>
                        <button
                          type="button"
                          className={styles.actionBtn}
                          title="Lịch sử đặt phòng"
                          onClick={() => setHistoryCustomer(customer)}
                        >
                          <span className="material-symbols-outlined">history</span>
                        </button>

                        <button
                          type="button"
                          className={styles.actionBtn}
                          title="Chỉnh sửa hồ sơ"
                          onClick={() => handleOpenEditModal(customer)}
                        >
                          <span className="material-symbols-outlined">edit</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {isAddModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div className={styles.headerLeftWrap}>
                <div className={styles.headerTitleRow}>
                  <span
                    className="material-symbols-outlined"
                    style={{ color: '#d4af37', fontSize: '20px' }}
                  >
                    person_add
                  </span>

                  <h3>THÊM KHÁCH HÀNG MỚI</h3>
                </div>

                <p className={styles.headerSub}>
                  Tạo hồ sơ khách hàng. Hạng thành viên được cập nhật theo số tiền thực tế đã chi.
                </p>
              </div>

              <button
                type="button"
                className={styles.btnCloseModal}
                onClick={() => setIsAddModalOpen(false)}
              >
                ×
              </button>
            </div>

            <form className={styles.modalForm} onSubmit={handleSaveNewCustomer}>
              <h5 className={styles.sectionTitle}>
                <span className="material-symbols-outlined">badge</span>
                THÔNG TIN LIÊN HỆ & ĐỊNH DANH
              </h5>

              <div className={styles.formGridRow}>
                <div className={styles.formGroup}>
                  <label>HỌ VÀ TÊN (*)</label>

                  <input
                    type="text"
                    className={styles.inputControl}
                    value={addName}
                    onChange={(event) => setAddName(event.target.value)}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>SỐ CCCD / PASSPORT (*)</label>

                  <input
                    type="text"
                    className={styles.inputControl}
                    value={addCccd}
                    onChange={(event) => setAddCccd(event.target.value)}
                    required
                  />
                </div>
              </div>

              <div className={styles.formGridRow}>
                <div className={styles.formGroup}>
                  <label>SỐ ĐIỆN THOẠI (*)</label>

                  <input
                    type="text"
                    className={styles.inputControl}
                    value={addPhone}
                    onChange={(event) => setAddPhone(event.target.value)}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>ĐỊA CHỈ EMAIL</label>

                  <input
                    type="email"
                    className={styles.inputControl}
                    value={addEmail}
                    onChange={(event) => setAddEmail(event.target.value)}
                  />
                </div>
              </div>

              <div className={styles.formGroup} style={{ marginBottom: '1.5rem' }}>
                <label>ĐỊA CHỈ THƯỜNG TRÚ</label>

                <input
                  type="text"
                  className={styles.inputControl}
                  value={addAddress}
                  onChange={(event) => setAddAddress(event.target.value)}
                />
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.btnCancel}
                  onClick={() => setIsAddModalOpen(false)}
                >
                  HỦY BỎ
                </button>

                <button type="submit" className={styles.btnSave}>
                  <span className="material-symbols-outlined">save</span>
                  LƯU HỒ SƠ MỚI
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingCustomer && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div className={styles.headerLeftWrap}>
                <div className={styles.headerTitleRow}>
                  <span
                    className="material-symbols-outlined"
                    style={{ color: '#d4af37', fontSize: '20px' }}
                  >
                    edit_note
                  </span>

                  <h3>CẬP NHẬT HỒ SƠ KHÁCH HÀNG</h3>

                  <span className={styles.idBadgeBlue}>
                    {editingCustomer.displayId}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className={styles.btnCloseModal}
                onClick={() => setEditingCustomer(null)}
              >
                ×
              </button>
            </div>

            <form className={styles.modalForm} onSubmit={handleUpdateCustomer}>
              <h5 className={styles.sectionTitle}>
                <span className="material-symbols-outlined">badge</span>
                THÔNG TIN LIÊN HỆ & ĐỊNH DANH
              </h5>

              <div className={styles.formGridRow}>
                <div className={styles.formGroup}>
                  <label>HỌ VÀ TÊN (*)</label>

                  <input
                    type="text"
                    className={styles.inputControl}
                    value={editName}
                    onChange={(event) => setEditName(event.target.value)}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>SỐ CCCD / PASSPORT (*)</label>

                  <input
                    type="text"
                    className={styles.inputControl}
                    value={editCccd}
                    onChange={(event) => setEditCccd(event.target.value)}
                    required
                  />
                </div>
              </div>

              <div className={styles.formGridRow}>
                <div className={styles.formGroup}>
                  <label>SỐ ĐIỆN THOẠI (*)</label>

                  <input
                    type="text"
                    className={styles.inputControl}
                    value={editPhone}
                    onChange={(event) => setEditPhone(event.target.value)}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>ĐỊA CHỈ EMAIL</label>

                  <input
                    type="email"
                    className={styles.inputControl}
                    value={editEmail}
                    onChange={(event) => setEditEmail(event.target.value)}
                  />
                </div>
              </div>

              <div className={styles.formGroup} style={{ marginBottom: '1.25rem' }}>
                <label>ĐỊA CHỈ THƯỜNG TRÚ</label>

                <input
                  type="text"
                  className={styles.inputControl}
                  value={editAddress}
                  onChange={(event) => setEditAddress(event.target.value)}
                />
              </div>

              <div className={styles.modalFooterRow}>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '1rem' }}>
                  <button
                    type="button"
                    className={styles.btnCancel}
                    onClick={() => setEditingCustomer(null)}
                  >
                    HỦY BỎ
                  </button>

                  <button type="submit" className={styles.btnSave}>
                    <span className="material-symbols-outlined">save</span>
                    LƯU CẬP NHẬT
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {historyCustomer && (
        <div className={styles.modalOverlay}>
          <div className={styles.historyModalCard}>
            <div className={styles.modalHeader}>
              <div className={styles.headerLeftWrap}>
                <div className={styles.headerTitleRow}>
                  <span
                    className="material-symbols-outlined"
                    style={{ color: '#d4af37', fontSize: '20px' }}
                  >
                    history_toggle_off
                  </span>

                  <h3>LỊCH SỬ ĐẶT PHÒNG & GIAO DỊCH</h3>
                </div>
              </div>

              <button
                type="button"
                className={styles.btnCloseModal}
                onClick={() => {
                  setHistoryCustomer(null);
                  setHistorySearchTerm('');
                }}
              >
                ×
              </button>
            </div>

            <div className={styles.historyContainer}>
              <div className={styles.historyWidgetsGrid}>
                <div className={styles.widgetUserCard}>
                  <div className={styles.widgetAvatar}>
                    {historyCustomer.name.charAt(0)}
                  </div>

                  <div>
                    <h4>{historyCustomer.name}</h4>
                    <p>MÃ: {historyCustomer.displayId}</p>
                  </div>
                </div>

                <div className={styles.widgetStatBox}>
                  <p>TỔNG ĐẶT PHÒNG</p>

                  <div className={styles.widgetStatFlex}>
                    <h3>
                      {historyCustomer.stats.totalBookings} <span>Lần</span>
                    </h3>

                    <span className="material-symbols-outlined">luggage</span>
                  </div>
                </div>

                <div className={styles.widgetStatBox} style={{ borderLeft: '3px solid #d4af37' }}>
                  <p style={{ color: '#d4af37' }}>THỰC CHI</p>

                  <div className={styles.widgetStatFlex}>
                    <h3 style={{ color: '#d4af37' }}>
                      {historyCustomer.stats.totalSpent}
                    </h3>

                    <span
                      className="material-symbols-outlined"
                      style={{ color: '#d4af37' }}
                    >
                      payments
                    </span>
                  </div>
                </div>

                <div className={styles.widgetStatBox}>
                  <p>HẠNG THÀNH VIÊN</p>

                  <div className={styles.widgetStatFlex}>
                    <h3
                      className={
                        historyCustomer.rank === 'DIAMOND' || historyCustomer.rank === 'GOLD'
                          ? styles.goldText
                          : ''
                      }
                    >
                      {historyCustomer.stats.rankLabel}
                    </h3>
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr',
                  gap: '12px',
                  marginBottom: '16px',
                }}
              >
                <SmallStatBox
                  label="Tổng doanh thu gốc"
                  value={formatCurrency(historyCustomer.stats.totalOriginalRevenue)}
                />

                <SmallStatBox
                  label="Công nợ còn lại"
                  value={formatCurrency(historyCustomer.stats.totalDebt)}
                  color={historyCustomer.stats.totalDebt > 0 ? '#f59e0b' : '#10b981'}
                />

                <SmallStatBox
                  label="Đã hoàn tiền"
                  value={formatCurrency(historyCustomer.stats.totalRefund)}
                  color={historyCustomer.stats.totalRefund > 0 ? '#ef4444' : '#10b981'}
                />
              </div>

              <div className={styles.historyTableSection}>
                <div className={styles.historySectionHeader}>
                  <h4>DANH SÁCH ĐƠN ĐẶT PHÒNG</h4>

                  <div className={styles.historySearchBox}>
                    <input
                      type="text"
                      placeholder="Tìm mã BK, phòng, trạng thái..."
                      value={historySearchTerm}
                      onChange={(event) => setHistorySearchTerm(event.target.value)}
                    />

                    <span className="material-symbols-outlined">search</span>
                  </div>
                </div>

                <div className={styles.historyTableWrapper}>
                  {filteredHistory.length === 0 ? (
                    <p className={styles.emptyText}>
                      Khách hàng chưa có lịch sử giao dịch tương ứng.
                    </p>
                  ) : (
                    <table className={styles.historyTable}>
                      <thead>
                        <tr>
                          <th>MÃ ĐẶT PHÒNG</th>
                          <th>PHÒNG</th>
                          <th>THỜI GIAN LƯU TRÚ</th>
                          <th>TỔNG TIỀN / ĐÃ THU</th>
                          <th style={{ textAlign: 'center' }}>TRẠNG THÁI</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredHistory.map((item, index) => (
                          <tr key={`${item.id}-${index}`}>
                            <td className={styles.boldText}>
                              {item.id}
                            </td>

                            <td>
                              <div className={styles.roomNumLabel}>
                                {item.room}
                              </div>

                              <div className={styles.roomTypeSub}>
                                {item.roomType}
                              </div>
                            </td>

                            <td>
                              <div className={styles.durationRow}>
                                <span>{item.checkIn}</span>

                                <span
                                  className="material-symbols-outlined"
                                  style={{ fontSize: '12px', color: '#4b5563' }}
                                >
                                  east
                                </span>

                                <span>{item.checkOut}</span>
                              </div>

                              <div className={styles.roomTypeSub}>
                                {item.duration}
                              </div>
                            </td>

                            <td>
                              <div className={styles.boldText}>
                                Tổng: {formatCurrency(item.total)}
                              </div>

                              <div className={styles.noteGreen}>
                                Đã thu: {formatCurrency(item.paid)}
                              </div>

                              {item.debt > 0 && item.noteType !== 'cancel' && (
                                <div className={styles.noteOrange}>
                                  Còn lại: {formatCurrency(item.debt)}
                                </div>
                              )}

                              {item.refund > 0 && (
                                <div className={styles.noteOrange}>
                                  Đã hoàn: {formatCurrency(item.refund)}
                                </div>
                              )}

                              <div className={getNoteClass(item.noteType)}>
                                {item.note}
                              </div>
                            </td>

                            <td style={{ textAlign: 'center' }}>
                              <span className={`${styles.statusBadgeBase} ${item.statusClass}`}>
                                {item.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              <div className={styles.historyModalFooter}>
                <button
                  type="button"
                  className={styles.btnHistoryClose}
                  onClick={() => {
                    setHistoryCustomer(null);
                    setHistorySearchTerm('');
                  }}
                >
                  ĐÓNG CỬA SỔ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

function SmallStatBox({ label, value, color = '#d4af37' }) {
  return (
    <div
      style={{
        background: '#0b1120',
        border: '1px solid #253044',
        borderRadius: '10px',
        padding: '12px 14px',
      }}
    >
      <div
        style={{
          color: '#7b8496',
          fontSize: '11px',
          fontWeight: 800,
          textTransform: 'uppercase',
          marginBottom: '6px',
        }}
      >
        {label}
      </div>

      <div
        style={{
          color,
          fontSize: '16px',
          fontWeight: 900,
        }}
      >
        {value}
      </div>
    </div>
  );
}