import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '../../../components/Admin/Layout/AdminLayout';

const API_BASE_URL = 'http://localhost:8000/api';

function toDateKey(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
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

function formatCurrency(value) {
  return Number(value || 0).toLocaleString('vi-VN') + ' đ';
}

function getRoomType(room) {
  return (
    room?.loaiPhong?.tenLoai ||
    room?.loaiPhong?.tenLoaiPhong ||
    room?.loaiPhong?.ten ||
    room?.tenLoaiPhong ||
    'Chưa rõ loại phòng'
  );
}

function getRoomPrice(room) {
  return (
    room?.loaiPhong?.gia ||
    room?.loaiPhong?.giaPhong ||
    room?.giaPhong ||
    room?.gia ||
    0
  );
}

function getCapacity(room) {
  return (
    room?.loaiPhong?.sucChua ||
    room?.sucChua ||
    2
  );
}

function getArea(room) {
  return (
    room?.loaiPhong?.dienTich ||
    room?.dienTich ||
    0
  );
}

function getBed(room) {
  return (
    room?.loaiPhong?.giuong ||
    room?.giuong ||
    'Chưa cập nhật'
  );
}

function getView(room) {
  return (
    room?.loaiPhong?.huongNhin ||
    room?.huongNhin ||
    'Chưa cập nhật'
  );
}

function getBookingRoomId(booking) {
  if (!booking?.phongId) return '';

  if (typeof booking.phongId === 'string') {
    return booking.phongId;
  }

  return String(booking.phongId?._id || '');
}

function getCustomerName(booking) {
  return booking?.khachHangId?.hoTen || 'Khách vãng lai';
}

function getCustomerPhone(booking) {
  return booking?.khachHangId?.sdt || 'Chưa có SĐT';
}

function getRemainingAmount(booking) {
  const payment = booking?.thanhToan || {};

  if (payment.soTienConLai !== undefined) {
    return Number(payment.soTienConLai || 0);
  }

  const total = Number(payment.tongTienPhaiTra || 0);
  const paid = Number(payment.soTienDaThanhToan || 0);

  return Math.max(total - paid, 0);
}

function getPaymentLabel(booking) {
  const payment = booking?.thanhToan || {};
  const remaining = getRemainingAmount(booking);

  if (payment.trangThaiThanhToan === 'DA_THANH_TOAN' || remaining <= 0) {
    return 'Đã thanh toán đủ';
  }

  if (payment.trangThaiThanhToan === 'THANH_TOAN_MOT_PHAN') {
    return `Đã cọc, còn ${formatCurrency(remaining)}`;
  }

  return 'Chưa thanh toán';
}

function getPlanLabel(booking) {
  const plan = booking?.thanhToan?.hinhThucThanhToan;

  if (plan === 'DAT_COC_60') return 'Đặt cọc 60%';
  if (plan === 'THANH_TOAN_TOAN_BO') return 'Thanh toán 100%';

  return 'Chưa rõ hình thức';
}

function getStatusInfo(status) {
  if (status === 'AVAILABLE') {
    return {
      text: 'AVAILABLE',
      label: 'Phòng trống',
      color: '#10b981',
      bg: 'rgba(16,185,129,0.14)',
      border: 'rgba(16,185,129,0.4)',
      icon: 'check_circle',
    };
  }

  if (status === 'OCCUPIED') {
    return {
      text: 'OCCUPIED',
      label: 'Đang có khách',
      color: '#3b82f6',
      bg: 'rgba(59,130,246,0.14)',
      border: 'rgba(59,130,246,0.4)',
      icon: 'hotel',
    };
  }

  if (status === 'BOOKED') {
    return {
      text: 'ARRIVAL',
      label: 'Khách đến hôm nay',
      color: '#d4af37',
      bg: 'rgba(212,175,55,0.15)',
      border: 'rgba(212,175,55,0.45)',
      icon: 'login',
    };
  }

  if (status === 'CLEANING') {
    return {
      text: 'CLEANING',
      label: 'Đang dọn phòng',
      color: '#f59e0b',
      bg: 'rgba(245,158,11,0.14)',
      border: 'rgba(245,158,11,0.4)',
      icon: 'cleaning_services',
    };
  }

  return {
    text: 'REPAIR',
    label: 'Bảo trì',
    color: '#ef4444',
    bg: 'rgba(239,68,68,0.14)',
    border: 'rgba(239,68,68,0.4)',
    icon: 'construction',
  };
}

function normalizeRoom(room, bookings, todayKey) {
  const roomId = String(room?._id || '');
  const roomBookings = bookings
    .filter((booking) => {
      if (['DA_TRA_PHONG', 'DA_HUY'].includes(booking?.trangThaiBooking)) {
        return false;
      }

      return getBookingRoomId(booking) === roomId;
    })
    .sort((a, b) => new Date(a.ngayNhanPhong) - new Date(b.ngayNhanPhong));

  const inHouseBooking = roomBookings.find((booking) => {
    return booking.trangThaiBooking === 'DANG_LUU_TRU';
  });

  const todayArrival = roomBookings.find((booking) => {
    return (
      booking.trangThaiBooking === 'DA_XAC_NHAN' &&
      toDateKey(booking.ngayNhanPhong) === todayKey
    );
  });

  const nextBooking = roomBookings.find((booking) => {
    return (
      booking.trangThaiBooking === 'DA_XAC_NHAN' &&
      toDateKey(booking.ngayNhanPhong) >= todayKey
    );
  });

  let status = 'AVAILABLE';
  let mainBooking = null;

  if (room?.trangThai === 'DANG_THUE' || inHouseBooking) {
    status = 'OCCUPIED';
    mainBooking = inHouseBooking;
  } else if (room?.trangThai === 'DANG_SUA_CHUA' || room?.trangThai === 'BAO_TRI') {
    status = 'REPAIR';
  } else if (room?.trangThai === 'DANG_DON_DEP') {
    status = 'CLEANING';
    mainBooking = todayArrival || nextBooking;
  } else if (todayArrival) {
    status = 'BOOKED';
    mainBooking = todayArrival;
  }

  const floor = Number(room?.tang || String(room?.maPhong || '').charAt(1) || 1);
  const statusInfo = getStatusInfo(status);

  return {
    id: roomId,
    number: room?.maPhong || 'N/A',
    floor,
    type: getRoomType(room),
    price: getRoomPrice(room),
    capacity: getCapacity(room),
    area: getArea(room),
    bed: getBed(room),
    view: getView(room),
    dbStatus: room?.trangThai || 'TRONG',

    status,
    statusInfo,

    mainBooking,
    nextBooking,

    guestName: mainBooking ? getCustomerName(mainBooking) : '',
    guestPhone: mainBooking ? getCustomerPhone(mainBooking) : '',
    bookingRef: mainBooking?.maBooking || '',
    guestsCount: mainBooking?.soKhach || 0,
    checkIn: mainBooking?.ngayNhanPhong,
    checkOut: mainBooking?.ngayTraPhong,
    paymentLabel: mainBooking ? getPaymentLabel(mainBooking) : '',
    planLabel: mainBooking ? getPlanLabel(mainBooking) : '',
    remainingAmount: mainBooking ? getRemainingAmount(mainBooking) : 0,
  };
}

export default function RoomStatus() {
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [floorFilter, setFloorFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [roomsData, setRoomsData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const todayKey = toDateKey(new Date());

  const fetchRoomsAndStatus = async () => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem('token');

      if (!token) {
        setRoomsData([]);
        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      const [roomsRes, bookingsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/rooms`, { headers }),
        fetch(`${API_BASE_URL}/bookings`, { headers }),
      ]);

      const roomsJson = await roomsRes.json();
      const bookingsJson = await bookingsRes.json();

      if (!roomsRes.ok || !roomsJson.success) {
        throw new Error(roomsJson.message || 'Không tải được danh sách phòng');
      }

      if (!bookingsRes.ok || !bookingsJson.success) {
        throw new Error(bookingsJson.message || 'Không tải được danh sách booking');
      }

      const allRooms = roomsJson.data || [];
      const allBookings = bookingsJson.data || [];

      const processedRooms = allRooms
        .map((room) => normalizeRoom(room, allBookings, todayKey))
        .sort((a, b) => a.number.localeCompare(b.number));

      setRoomsData(processedRooms);
    } catch (error) {
      console.error('Lỗi tải sơ đồ phòng:', error);
      alert(error.message || 'Lỗi tải sơ đồ phòng');
      setRoomsData([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRoomsAndStatus();
  }, []);

  const counts = useMemo(() => {
    return {
      ALL: roomsData.length,
      AVAILABLE: roomsData.filter((room) => room.status === 'AVAILABLE').length,
      BOOKED: roomsData.filter((room) => room.status === 'BOOKED').length,
      OCCUPIED: roomsData.filter((room) => room.status === 'OCCUPIED').length,
      CLEANING: roomsData.filter((room) => room.status === 'CLEANING').length,
      REPAIR: roomsData.filter((room) => room.status === 'REPAIR').length,
    };
  }, [roomsData]);

  const floors = useMemo(() => {
    return Array.from(new Set(roomsData.map((room) => room.floor))).sort((a, b) => a - b);
  }, [roomsData]);

  const filters = [
    { key: 'ALL', label: `Tất cả (${counts.ALL})`, color: '#64748b' },
    { key: 'AVAILABLE', label: `Trống (${counts.AVAILABLE})`, color: '#10b981' },
    { key: 'BOOKED', label: `Khách đến (${counts.BOOKED})`, color: '#d4af37' },
    { key: 'OCCUPIED', label: `Đang ở (${counts.OCCUPIED})`, color: '#3b82f6' },
    { key: 'CLEANING', label: `Đang dọn (${counts.CLEANING})`, color: '#f59e0b' },
    { key: 'REPAIR', label: `Bảo trì (${counts.REPAIR})`, color: '#ef4444' },
  ];

  const filteredRooms = roomsData.filter((room) => {
    const keyword = searchTerm.trim().toLowerCase();

    const matchSearch =
      !keyword ||
      room.number.toLowerCase().includes(keyword) ||
      room.type.toLowerCase().includes(keyword) ||
      room.statusInfo.label.toLowerCase().includes(keyword) ||
      room.guestName.toLowerCase().includes(keyword) ||
      room.guestPhone.toLowerCase().includes(keyword) ||
      room.bookingRef.toLowerCase().includes(keyword);

    const matchStatus = activeFilter === 'ALL' || room.status === activeFilter;
    const matchFloor = floorFilter === 'ALL' || String(room.floor) === String(floorFilter);

    return matchSearch && matchStatus && matchFloor;
  });

  const groupedRooms = filteredRooms.reduce((groups, room) => {
    const floorKey = room.floor || 1;

    if (!groups[floorKey]) {
      groups[floorKey] = [];
    }

    groups[floorKey].push(room);

    return groups;
  }, {});

  const groupedFloorKeys = Object.keys(groupedRooms).sort((a, b) => Number(a) - Number(b));

  return (
    <AdminLayout activeItem="roomstatus">
      <div style={pageStyles.header}>
        <div>
          <div style={pageStyles.kicker}>FRONT DESK ROOM BOARD</div>

          <h1 style={pageStyles.title}>Live Room Status</h1>

          <p style={pageStyles.subtitle}>
            Bảng theo dõi phòng cho lễ tân: phòng trống, khách đang ở, khách đến hôm nay, phòng đang dọn và phòng bảo trì.
          </p>
        </div>

        <button type="button" style={pageStyles.refreshButton} onClick={fetchRoomsAndStatus}>
          <span className="material-symbols-outlined">refresh</span>
          Làm mới
        </button>
      </div>

      <div style={pageStyles.summaryGrid}>
        <SummaryCard label="Phòng trống" value={counts.AVAILABLE} color="#10b981" icon="check_circle" />
        <SummaryCard label="Khách đến hôm nay" value={counts.BOOKED} color="#d4af37" icon="login" />
        <SummaryCard label="Đang có khách" value={counts.OCCUPIED} color="#3b82f6" icon="hotel" />
        <SummaryCard label="Cần xử lý" value={counts.CLEANING + counts.REPAIR} color="#f59e0b" icon="engineering" />
      </div>

      <div style={pageStyles.toolbar}>
        <div style={pageStyles.searchBox}>
          <span className="material-symbols-outlined">search</span>

          <input
            type="text"
            placeholder="Tìm số phòng, tên khách, SĐT, mã booking..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            style={pageStyles.searchInput}
          />
        </div>

        <select
          value={floorFilter}
          onChange={(event) => setFloorFilter(event.target.value)}
          style={pageStyles.select}
        >
          <option value="ALL">Tất cả tầng</option>
          {floors.map((floor) => (
            <option key={floor} value={floor}>
              Tầng {floor}
            </option>
          ))}
        </select>
      </div>

      <div style={pageStyles.filterBar}>
        {filters.map((filter) => (
          <button
            key={filter.key}
            type="button"
            onClick={() => setActiveFilter(filter.key)}
            style={{
              ...pageStyles.filterButton,
              borderColor: activeFilter === filter.key ? filter.color : '#253044',
              color: activeFilter === filter.key ? filter.color : '#94a3b8',
              background: activeFilter === filter.key ? `${filter.color}1A` : '#111827',
            }}
          >
            <span style={{ ...pageStyles.filterDot, background: filter.color }}></span>
            {filter.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div style={pageStyles.loadingBox}>
          Đang tải dữ liệu sơ đồ phòng...
        </div>
      ) : filteredRooms.length === 0 ? (
        <div style={pageStyles.emptyBox}>
          Không có phòng nào phù hợp bộ lọc hiện tại.
        </div>
      ) : (
        <div style={pageStyles.floorStack}>
          {groupedFloorKeys.map((floorKey) => (
            <div key={floorKey} style={pageStyles.floorBlock}>
              <div style={pageStyles.floorHeader}>
                <h2 style={pageStyles.floorTitle}>Tầng {floorKey}</h2>

                <span style={pageStyles.floorCount}>
                  {groupedRooms[floorKey].length} phòng
                </span>
              </div>

              <div style={pageStyles.roomsGrid}>
                {groupedRooms[floorKey].map((room) => (
                  <RoomStatusCard key={room.id} room={room} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}

function SummaryCard({ label, value, color, icon }) {
  return (
    <div style={pageStyles.summaryCard}>
      <div style={{ ...pageStyles.summaryIcon, color, background: `${color}22` }}>
        <span className="material-symbols-outlined">{icon}</span>
      </div>

      <div>
        <div style={pageStyles.summaryLabel}>{label}</div>
        <div style={pageStyles.summaryValue}>{value}</div>
      </div>
    </div>
  );
}

function RoomStatusCard({ room }) {
  const status = room.statusInfo;
  const nextBooking = room.nextBooking;

  return (
    <div
      style={{
        ...pageStyles.roomCard,
        borderColor: status.border,
      }}
    >
      <div style={pageStyles.cardTop}>
        <div>
          <div style={pageStyles.roomNumber}>{room.number}</div>
          <div style={pageStyles.roomType}>{room.type}</div>
        </div>

        <div
          style={{
            ...pageStyles.statusPill,
            color: status.color,
            background: status.bg,
            borderColor: status.border,
          }}
        >
          <span className="material-symbols-outlined">{status.icon}</span>
          {status.text}
        </div>
      </div>

      <div style={pageStyles.metaGrid}>
        <MetaItem icon="groups" label="Sức chứa" value={`${room.capacity} khách`} />
        <MetaItem icon="payments" label="Giá đêm" value={formatCurrency(room.price)} />
        <MetaItem icon="bed" label="Giường" value={room.bed} />
        <MetaItem icon="location_on" label="View" value={room.view} />
      </div>

      <div style={pageStyles.statusBody}>
        {room.status === 'AVAILABLE' && (
          <AvailableContent room={room} nextBooking={nextBooking} />
        )}

        {room.status === 'BOOKED' && (
          <BookingContent room={room} mode="arrival" />
        )}

        {room.status === 'OCCUPIED' && (
          <BookingContent room={room} mode="occupied" />
        )}

        {room.status === 'CLEANING' && (
          <CleaningContent room={room} />
        )}

        {room.status === 'REPAIR' && (
          <RepairContent />
        )}
      </div>
    </div>
  );
}

function MetaItem({ icon, label, value }) {
  return (
    <div style={pageStyles.metaItem}>
      <span className="material-symbols-outlined">{icon}</span>

      <div>
        <div style={pageStyles.metaLabel}>{label}</div>
        <div style={pageStyles.metaValue}>{value}</div>
      </div>
    </div>
  );
}

function AvailableContent({ room, nextBooking }) {
  return (
    <div style={pageStyles.availableBox}>
      <div style={pageStyles.goodLine}>
        <span className="material-symbols-outlined">done_all</span>
        Phòng sẵn sàng nhận khách walk-in
      </div>

      {nextBooking ? (
        <div style={pageStyles.nextBox}>
          <div style={pageStyles.nextTitle}>Booking kế tiếp</div>
          <div style={pageStyles.nextLine}>
            {nextBooking.maBooking} • {getCustomerName(nextBooking)}
          </div>
          <div style={pageStyles.nextSub}>
            Nhận phòng: {formatDate(nextBooking.ngayNhanPhong)} lúc {formatTime(nextBooking.ngayNhanPhong)}
          </div>
        </div>
      ) : (
        <div style={pageStyles.nextBox}>
          <div style={pageStyles.nextTitle}>Lịch kế tiếp</div>
          <div style={pageStyles.nextSub}>Chưa có booking sắp tới trong dữ liệu hiện tại.</div>
        </div>
      )}

      <div style={pageStyles.smallNote}>
        Diện tích: {room.area || '---'}m²
      </div>
    </div>
  );
}

function BookingContent({ room, mode }) {
  return (
    <div style={pageStyles.bookingBox}>
      <div style={pageStyles.guestLine}>
        <span className="material-symbols-outlined">person</span>
        <strong>{room.guestName}</strong>
      </div>

      <div style={pageStyles.infoLine}>
        <span>Mã booking</span>
        <strong>{room.bookingRef || '---'}</strong>
      </div>

      <div style={pageStyles.infoLine}>
        <span>Số điện thoại</span>
        <strong>{room.guestPhone}</strong>
      </div>

      <div style={pageStyles.infoLine}>
        <span>Số khách</span>
        <strong>{room.guestsCount} / {room.capacity}</strong>
      </div>

      <div style={pageStyles.infoLine}>
        <span>{mode === 'occupied' ? 'Trả phòng' : 'Nhận phòng'}</span>
        <strong>
          {mode === 'occupied'
            ? `${formatDate(room.checkOut)} ${formatTime(room.checkOut)}`
            : `${formatDate(room.checkIn)} ${formatTime(room.checkIn)}`}
        </strong>
      </div>

      <div style={pageStyles.paymentBox}>
        <span>{room.planLabel}</span>
        <strong style={{ color: room.remainingAmount > 0 ? '#f59e0b' : '#10b981' }}>
          {room.paymentLabel}
        </strong>
      </div>
    </div>
  );
}

function CleaningContent({ room }) {
  return (
    <div style={pageStyles.cleaningBox}>
      <div style={pageStyles.warningLine}>
        <span className="material-symbols-outlined">cleaning_services</span>
        Phòng đang dọn, chưa nên giao chìa khóa
      </div>

      <div style={pageStyles.progressBg}>
        <div style={pageStyles.progressFill}></div>
      </div>

      <div style={pageStyles.smallNote}>
        Housekeeping cần cập nhật về “TRỐNG” sau khi dọn xong.
      </div>

      {room.mainBooking && (
        <div style={pageStyles.nextBox}>
          <div style={pageStyles.nextTitle}>Khách liên quan</div>
          <div style={pageStyles.nextLine}>
            {room.mainBooking.maBooking} • {getCustomerName(room.mainBooking)}
          </div>
        </div>
      )}
    </div>
  );
}

function RepairContent() {
  return (
    <div style={pageStyles.repairBox}>
      <div style={pageStyles.dangerLine}>
        <span className="material-symbols-outlined">construction</span>
        Phòng đang bảo trì, không bán / không check-in
      </div>

      <div style={pageStyles.smallNote}>
        Chỉ mở bán lại sau khi bộ phận vận hành cập nhật trạng thái phòng.
      </div>
    </div>
  );
}

const pageStyles = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: '20px',
    marginBottom: '20px',
  },

  kicker: {
    color: '#d4af37',
    fontSize: '12px',
    fontWeight: 900,
    letterSpacing: '0.12em',
    marginBottom: '8px',
  },

  title: {
    color: '#f9fafb',
    fontSize: '34px',
    fontWeight: 900,
    fontFamily: 'Georgia, serif',
    margin: 0,
  },

  subtitle: {
    color: '#9ca3af',
    fontSize: '14px',
    marginTop: '8px',
  },

  refreshButton: {
    height: '46px',
    padding: '0 18px',
    borderRadius: '12px',
    border: '1px solid #334155',
    background: '#111827',
    color: '#e5e7eb',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    cursor: 'pointer',
    fontWeight: 800,
  },

  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: '14px',
    marginBottom: '16px',
  },

  summaryCard: {
    background: '#111827',
    border: '1px solid #253044',
    borderRadius: '18px',
    padding: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
  },

  summaryIcon: {
    width: '44px',
    height: '44px',
    borderRadius: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryLabel: {
    color: '#8b95a7',
    fontSize: '12px',
    textTransform: 'uppercase',
    fontWeight: 800,
  },

  summaryValue: {
    color: '#f9fafb',
    fontSize: '26px',
    fontWeight: 900,
    marginTop: '2px',
  },

  toolbar: {
    display: 'grid',
    gridTemplateColumns: '1fr 180px',
    gap: '12px',
    marginBottom: '14px',
  },

  searchBox: {
    height: '50px',
    background: '#111827',
    border: '1px solid #253044',
    borderRadius: '14px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '0 14px',
    color: '#64748b',
  },

  searchInput: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: '#f9fafb',
    fontSize: '14px',
  },

  select: {
    height: '50px',
    background: '#111827',
    border: '1px solid #253044',
    borderRadius: '14px',
    color: '#e5e7eb',
    padding: '0 12px',
    outline: 'none',
    fontWeight: 700,
  },

  filterBar: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
    marginBottom: '20px',
  },

  filterButton: {
    minHeight: '38px',
    padding: '0 13px',
    borderRadius: '999px',
    border: '1px solid #253044',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    cursor: 'pointer',
    fontWeight: 800,
    fontSize: '13px',
  },

  filterDot: {
    width: '9px',
    height: '9px',
    borderRadius: '50%',
  },

  loadingBox: {
    padding: '3rem',
    textAlign: 'center',
    color: '#9ca3af',
    background: '#111827',
    borderRadius: '18px',
    border: '1px solid #253044',
  },

  emptyBox: {
    padding: '3rem',
    textAlign: 'center',
    color: '#9ca3af',
    background: '#111827',
    borderRadius: '18px',
    border: '1px solid #253044',
  },

  floorStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '22px',
    paddingBottom: '40px',
  },

  floorBlock: {
    background: '#0b1120',
    border: '1px solid #1e293b',
    borderRadius: '22px',
    padding: '18px',
  },

  floorHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '14px',
  },

  floorTitle: {
    color: '#f9fafb',
    fontSize: '22px',
    fontWeight: 900,
    margin: 0,
  },

  floorCount: {
    color: '#94a3b8',
    fontSize: '13px',
    fontWeight: 800,
  },

  roomsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: '14px',
  },

  roomCard: {
    background: '#111827',
    border: '1px solid #253044',
    borderRadius: '18px',
    padding: '15px',
    boxShadow: '0 14px 30px rgba(0,0,0,0.2)',
  },

  cardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '10px',
    borderBottom: '1px solid #253044',
    paddingBottom: '12px',
    marginBottom: '12px',
  },

  roomNumber: {
    color: '#f9fafb',
    fontSize: '26px',
    fontWeight: 950,
    lineHeight: 1,
  },

  roomType: {
    color: '#94a3b8',
    fontSize: '12px',
    fontWeight: 800,
    marginTop: '7px',
    textTransform: 'uppercase',
  },

  statusPill: {
    border: '1px solid',
    borderRadius: '999px',
    padding: '7px 9px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    fontSize: '11px',
    fontWeight: 950,
    whiteSpace: 'nowrap',
  },

  metaGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '8px',
    marginBottom: '12px',
  },

  metaItem: {
    background: '#0b1120',
    border: '1px solid #253044',
    borderRadius: '12px',
    padding: '9px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: '#cbd5e1',
    minHeight: '52px',
  },

  metaLabel: {
    color: '#64748b',
    fontSize: '10px',
    textTransform: 'uppercase',
    fontWeight: 900,
  },

  metaValue: {
    color: '#e5e7eb',
    fontSize: '12px',
    fontWeight: 800,
    marginTop: '2px',
  },

  statusBody: {
    minHeight: '172px',
  },

  availableBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },

  goodLine: {
    color: '#86efac',
    background: 'rgba(16,185,129,0.12)',
    border: '1px solid rgba(16,185,129,0.35)',
    borderRadius: '12px',
    padding: '10px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    fontWeight: 800,
  },

  nextBox: {
    background: '#0b1120',
    border: '1px solid #253044',
    borderRadius: '12px',
    padding: '10px',
  },

  nextTitle: {
    color: '#64748b',
    fontSize: '11px',
    textTransform: 'uppercase',
    fontWeight: 900,
    marginBottom: '5px',
  },

  nextLine: {
    color: '#f9fafb',
    fontSize: '13px',
    fontWeight: 850,
  },

  nextSub: {
    color: '#94a3b8',
    fontSize: '12px',
    marginTop: '4px',
  },

  smallNote: {
    color: '#94a3b8',
    fontSize: '12px',
    lineHeight: 1.55,
  },

  bookingBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },

  guestLine: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: '#f9fafb',
    fontSize: '15px',
  },

  infoLine: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '10px',
    color: '#94a3b8',
    fontSize: '12px',
    borderBottom: '1px dashed #253044',
    paddingBottom: '7px',
  },

  paymentBox: {
    background: '#0b1120',
    border: '1px solid #253044',
    borderRadius: '12px',
    padding: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
    color: '#94a3b8',
    fontSize: '12px',
  },

  cleaningBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },

  warningLine: {
    color: '#fde68a',
    background: 'rgba(245,158,11,0.12)',
    border: '1px solid rgba(245,158,11,0.35)',
    borderRadius: '12px',
    padding: '10px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    fontWeight: 850,
  },

  progressBg: {
    height: '9px',
    borderRadius: '999px',
    background: '#1e293b',
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    width: '45%',
    borderRadius: '999px',
    background: '#f59e0b',
  },

  repairBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },

  dangerLine: {
    color: '#fecaca',
    background: 'rgba(239,68,68,0.12)',
    border: '1px solid rgba(239,68,68,0.35)',
    borderRadius: '12px',
    padding: '10px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    fontWeight: 850,
  },
};