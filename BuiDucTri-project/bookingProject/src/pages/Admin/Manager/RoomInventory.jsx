import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from '../../../components/Admin/Layout/AdminLayout';

const API_BASE_URL = 'http://localhost:8000/api';

function formatCurrency(value) {
  return Number(value || 0).toLocaleString('vi-VN') + ' đ';
}

function getImageList(room) {
  const images =
    room?.hinhAnh ||
    room?.images ||
    room?.loaiPhong?.hinhAnh ||
    room?.loaiPhong?.images ||
    [];

  if (Array.isArray(images)) return images.filter(Boolean);

  return [];
}

function getRoomType(room) {
  return (
    room?.loaiPhong?.tenLoai ||
    room?.loaiPhong?.tenLoaiPhong ||
    room?.loaiPhong?.ten ||
    room?.tenLoaiPhong ||
    room?.tenPhong ||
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

function getDescription(room) {
  return (
    room?.moTaChiTiet ||
    room?.loaiPhong?.moTaChiTiet ||
    room?.moTa ||
    room?.loaiPhong?.moTa ||
    'Chưa có mô tả chi tiết cho phòng này.'
  );
}

function getAmenities(room) {
  const amenities =
    room?.tienNghi ||
    room?.tienIch ||
    room?.loaiPhong?.tienNghi ||
    room?.loaiPhong?.tienIch ||
    [];

  if (Array.isArray(amenities)) return amenities.filter(Boolean);

  return [];
}

function mapStatusFromDb(status) {
  if (status === 'TRONG') return 'AVAILABLE';
  if (status === 'DANG_THUE') return 'OCCUPIED';
  if (status === 'DANG_DON_DEP') return 'CLEANING';
  if (status === 'DANG_SUA_CHUA' || status === 'BAO_TRI') return 'MAINTENANCE';

  return 'AVAILABLE';
}

function mapStatusToDb(status) {
  if (status === 'AVAILABLE') return 'TRONG';
  if (status === 'OCCUPIED') return 'DANG_THUE';
  if (status === 'CLEANING') return 'DANG_DON_DEP';
  if (status === 'MAINTENANCE') return 'BAO_TRI';

  return 'TRONG';
}

function getStatusInfo(status) {
  if (status === 'AVAILABLE') {
    return {
      text: 'AVAILABLE',
      label: 'Phòng trống',
      color: '#10b981',
      bg: 'rgba(16,185,129,0.14)',
      border: 'rgba(16,185,129,0.35)',
      icon: 'check_circle',
    };
  }

  if (status === 'OCCUPIED') {
    return {
      text: 'OCCUPIED',
      label: 'Đang thuê',
      color: '#3b82f6',
      bg: 'rgba(59,130,246,0.14)',
      border: 'rgba(59,130,246,0.35)',
      icon: 'hotel',
    };
  }

  if (status === 'CLEANING') {
    return {
      text: 'CLEANING',
      label: 'Đang dọn',
      color: '#f59e0b',
      bg: 'rgba(245,158,11,0.14)',
      border: 'rgba(245,158,11,0.35)',
      icon: 'cleaning_services',
    };
  }

  return {
    text: 'MAINTENANCE',
    label: 'Bảo trì',
    color: '#ef4444',
    bg: 'rgba(239,68,68,0.14)',
    border: 'rgba(239,68,68,0.35)',
    icon: 'construction',
  };
}

function buildTypeCode(roomType) {
  if (roomType.includes('Suite')) return 'LP-05';
  if (roomType.includes('Family')) return 'LP-04';
  if (roomType.includes('Premium')) return 'LP-03';
  if (roomType.includes('Deluxe')) return 'LP-02';
  if (roomType.includes('Superior')) return 'LP-01';

  return 'LP-00';
}

function normalizeRoom(room) {
  const roomType = getRoomType(room);
  const images = getImageList(room);
  const status = mapStatusFromDb(room?.trangThai);
  const floor = Number(room?.tang || String(room?.maPhong || '').charAt(1) || 1);

  return {
    raw: room,
    id: room?._id,
    roomNumber: room?.maPhong || 'N/A',
    roomName: room?.tenPhong || `${room?.maPhong || ''} - ${roomType}`,
    floor,
    roomType,
    typeCode: buildTypeCode(roomType),
    status,
    statusInfo: getStatusInfo(status),
    price: getRoomPrice(room),
    maxCapacity: getCapacity(room),
    currentOccupancy: status === 'OCCUPIED' ? getCapacity(room) : 0,
    area: getArea(room),
    bed: getBed(room),
    view: getView(room),
    description: getDescription(room),
    amenities: getAmenities(room),
    images,
  };
}

export default function RoomInventory() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [floorFilter, setFloorFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [rooms, setRooms] = useState([]);

  const [editingRoom, setEditingRoom] = useState(null);
  const [editRoomNumber, setEditRoomNumber] = useState('');
  const [editRoomType, setEditRoomType] = useState('');
  const [editStatus, setEditStatus] = useState('AVAILABLE');
  const [editMaxCapacity, setEditMaxCapacity] = useState(2);
  const [editPrice, setEditPrice] = useState(0);
  const [editArea, setEditArea] = useState(0);
  const [editBed, setEditBed] = useState('');
  const [editView, setEditView] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editImages, setEditImages] = useState([]);
  const [editAmenities, setEditAmenities] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  const fetchRooms = async () => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/rooms`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không tải được danh sách phòng');
      }

      const mappedRooms = (result.data || []).map(normalizeRoom);

      setRooms(mappedRooms);
    } catch (error) {
      console.error('Lỗi tải danh sách phòng:', error);
      alert(error.message || 'Lỗi kết nối Backend tải danh sách phòng!');
      setRooms([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const roomTypes = useMemo(() => {
    const uniqueTypes = Array.from(new Set(rooms.map((room) => room.roomType)));
    return uniqueTypes.sort();
  }, [rooms]);

  const floors = useMemo(() => {
    const uniqueFloors = Array.from(new Set(rooms.map((room) => room.floor)));
    return uniqueFloors.sort((a, b) => a - b);
  }, [rooms]);

  const filteredRooms = rooms.filter((room) => {
    const keyword = searchTerm.trim().toLowerCase();

    const matchSearch =
      !keyword ||
      room.roomNumber.toLowerCase().includes(keyword) ||
      room.roomType.toLowerCase().includes(keyword) ||
      room.typeCode.toLowerCase().includes(keyword) ||
      room.description.toLowerCase().includes(keyword) ||
      room.view.toLowerCase().includes(keyword) ||
      room.bed.toLowerCase().includes(keyword) ||
      room.amenities.join(' ').toLowerCase().includes(keyword);

    const matchStatus = statusFilter === 'ALL' || room.status === statusFilter;
    const matchFloor = floorFilter === 'ALL' || String(room.floor) === String(floorFilter);
    const matchType = typeFilter === 'ALL' || room.roomType === typeFilter;

    return matchSearch && matchStatus && matchFloor && matchType;
  });

  const stats = {
    total: rooms.length,
    available: rooms.filter((room) => room.status === 'AVAILABLE').length,
    occupied: rooms.filter((room) => room.status === 'OCCUPIED').length,
    cleaning: rooms.filter((room) => room.status === 'CLEANING').length,
    maintenance: rooms.filter((room) => room.status === 'MAINTENANCE').length,
  };

  const handleOpenEditModal = (room) => {
    setEditingRoom(room);
    setEditRoomNumber(room.roomNumber);
    setEditRoomType(room.roomType);
    setEditStatus(room.status);
    setEditMaxCapacity(room.maxCapacity);
    setEditPrice(room.price);
    setEditArea(room.area);
    setEditBed(room.bed);
    setEditView(room.view);
    setEditDescription(room.description);
    setEditImages(room.images);
    setEditAmenities(room.amenities);
    setEditImageUrl('');
  };

  const handleAmenityChange = (amenity) => {
    if (editAmenities.includes(amenity)) {
      setEditAmenities(editAmenities.filter((item) => item !== amenity));
      return;
    }

    setEditAmenities([...editAmenities, amenity]);
  };

  const handleAddImageUrl = () => {
    const url = editImageUrl.trim();

    if (!url) return;

    setEditImages([...editImages, url]);
    setEditImageUrl('');
  };

  const handleRemoveImage = (index) => {
    setEditImages(editImages.filter((_, imgIndex) => imgIndex !== index));
  };

  const handleSetCover = (index) => {
    if (index === 0) return;

    const targetImage = editImages[index];
    const remainingImages = editImages.filter((_, imgIndex) => imgIndex !== index);

    setEditImages([targetImage, ...remainingImages]);
  };

  const handleUpdateRoom = async (event) => {
    event.preventDefault();

    if (!editingRoom) return;

    if (editImages.length < 1) {
      alert('Phòng nên có ít nhất 1 ảnh.');
      return;
    }

    setIsSaving(true);

    try {
      const token = localStorage.getItem('token');
      const dbStatus = mapStatusToDb(editStatus);

      const payload = {
        maPhong: editRoomNumber,
        tenPhong: `${editRoomNumber} - ${editRoomType}`,
        trangThai: dbStatus,

        moTa: editDescription,
        moTaChiTiet: editDescription,
        dienTich: Number(editArea || 0),
        giuong: editBed,
        huongNhin: editView,

        tienNghi: editAmenities,
        tienIch: editAmenities,

        hinhAnh: editImages,
        images: editImages,
        image: editImages[0],
        hinhAnhChinh: editImages[0],

        loaiPhong: {
          tenLoai: editRoomType,
          tenLoaiPhong: editRoomType,
          gia: Number(editPrice || 0),
          giaPhong: Number(editPrice || 0),
          sucChua: Number(editMaxCapacity || 1),
          dienTich: Number(editArea || 0),
          giuong: editBed,
          huongNhin: editView,
          moTa: editDescription,
          moTaChiTiet: editDescription,
          tienNghi: editAmenities,
          hinhAnh: editImages,
          images: editImages,
          image: editImages[0],
          hinhAnhChinh: editImages[0],
        },
      };

      const response = await fetch(`${API_BASE_URL}/rooms/${editingRoom.roomNumber}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Lỗi cập nhật phòng!');
      }

      setEditingRoom(null);
      fetchRooms();
      alert('Cập nhật phòng thành công!');
    } catch (error) {
      console.error('Lỗi cập nhật phòng:', error);
      alert(error.message || 'Lỗi kết nối máy chủ Backend!');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminLayout activeItem="rooms">
      <div style={stylesPage.header}>
        <div>
          <div style={stylesPage.kicker}>HOTEL ROOM INVENTORY</div>
          <h1 style={stylesPage.title}>Room Inventory</h1>
          <p style={stylesPage.subtitle}>
            Quản lý 40 phòng, giá, ảnh, mô tả, tiện nghi và trạng thái vận hành theo từng tầng.
          </p>
        </div>

        <div style={stylesPage.headerActions}>
          <button type="button" style={stylesPage.secondaryButton} onClick={fetchRooms}>
            <span className="material-symbols-outlined">refresh</span>
            Làm mới
          </button>
        </div>
      </div>

      <div style={stylesPage.statsGrid}>
        <StatCard label="Tổng phòng" value={stats.total} icon="apartment" color="#d4af37" />
        <StatCard label="Phòng trống" value={stats.available} icon="check_circle" color="#10b981" />
        <StatCard label="Đang thuê" value={stats.occupied} icon="hotel" color="#3b82f6" />
        <StatCard label="Đang dọn / bảo trì" value={stats.cleaning + stats.maintenance} icon="construction" color="#f59e0b" />
      </div>

      <div style={stylesPage.toolbar}>
        <div style={stylesPage.searchBox}>
          <span className="material-symbols-outlined">search</span>
          <input
            type="text"
            placeholder="Tìm số phòng, loại phòng, tiện nghi, view..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            style={stylesPage.searchInput}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          style={stylesPage.filterSelect}
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="AVAILABLE">Phòng trống</option>
          <option value="OCCUPIED">Đang thuê</option>
          <option value="CLEANING">Đang dọn</option>
          <option value="MAINTENANCE">Bảo trì</option>
        </select>

        <select
          value={floorFilter}
          onChange={(event) => setFloorFilter(event.target.value)}
          style={stylesPage.filterSelect}
        >
          <option value="ALL">Tất cả tầng</option>
          {floors.map((floor) => (
            <option key={floor} value={floor}>
              Tầng {floor}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
          style={stylesPage.filterSelect}
        >
          <option value="ALL">Tất cả hạng phòng</option>
          {roomTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div style={stylesPage.loading}>
          Đang kết nối Database tải dữ liệu kho phòng...
        </div>
      ) : (
        <div style={stylesPage.roomGrid}>
          {filteredRooms.length === 0 ? (
            <div style={stylesPage.emptyState}>
              Không có phòng nào phù hợp bộ lọc hiện tại.
            </div>
          ) : (
            filteredRooms.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                onEdit={() => handleOpenEditModal(room)}
              />
            ))
          )}
        </div>
      )}

      {editingRoom && (
        <div style={stylesPage.modalOverlay}>
          <div style={stylesPage.modalCard}>
            <div style={stylesPage.modalHeader}>
              <div>
                <div style={stylesPage.modalKicker}>ROOM CONFIGURATION</div>
                <h2 style={stylesPage.modalTitle}>
                  Cập nhật phòng {editingRoom.roomNumber}
                </h2>
                <p style={stylesPage.modalSubtitle}>
                  Cấu hình thông tin hiển thị, giá, trạng thái và thư viện ảnh.
                </p>
              </div>

              <button
                type="button"
                style={stylesPage.closeButton}
                onClick={() => setEditingRoom(null)}
                disabled={isSaving}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUpdateRoom} style={stylesPage.modalBody}>
              <div style={stylesPage.modalGrid}>
                <div>
                  <div style={stylesPage.imageHero}>
                    {editImages[0] ? (
                      <img src={editImages[0]} alt="cover" style={stylesPage.imageHeroImg} />
                    ) : (
                      <div style={stylesPage.imageEmpty}>
                        <span className="material-symbols-outlined">image</span>
                        Chưa có ảnh cover
                      </div>
                    )}

                    <div style={stylesPage.imageHeroBadge}>
                      COVER IMAGE
                    </div>
                  </div>

                  <div style={stylesPage.galleryBox}>
                    <div style={stylesPage.galleryInputRow}>
                      <input
                        type="text"
                        placeholder="Dán link ảnh phòng..."
                        value={editImageUrl}
                        onChange={(event) => setEditImageUrl(event.target.value)}
                        style={stylesPage.input}
                      />

                      <button
                        type="button"
                        style={stylesPage.smallGoldButton}
                        onClick={handleAddImageUrl}
                      >
                        Thêm ảnh
                      </button>
                    </div>

                    <div style={stylesPage.thumbnailGrid}>
                      {editImages.map((url, index) => (
                        <div key={`${url}-${index}`} style={stylesPage.thumbItem}>
                          <img src={url} alt={`room-${index}`} style={stylesPage.thumbImg} />

                          {index === 0 && <span style={stylesPage.coverLabel}>COVER</span>}

                          <div style={stylesPage.thumbActions}>
                            {index !== 0 && (
                              <button
                                type="button"
                                style={stylesPage.thumbButton}
                                onClick={() => handleSetCover(index)}
                              >
                                Cover
                              </button>
                            )}

                            <button
                              type="button"
                              style={stylesPage.thumbButtonDanger}
                              onClick={() => handleRemoveImage(index)}
                            >
                              Xóa
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={stylesPage.formPanel}>
                  <SectionTitle title="1. Thông tin cơ bản" />

                  <div style={stylesPage.formGridTwo}>
                    <Field label="Số phòng">
                      <input
                        type="text"
                        value={editRoomNumber}
                        onChange={(event) => setEditRoomNumber(event.target.value)}
                        style={stylesPage.input}
                        required
                      />
                    </Field>

                    <Field label="Trạng thái">
                      <select
                        value={editStatus}
                        onChange={(event) => setEditStatus(event.target.value)}
                        style={stylesPage.input}
                      >
                        <option value="AVAILABLE">Phòng trống</option>
                        <option value="OCCUPIED">Đang thuê</option>
                        <option value="CLEANING">Đang dọn</option>
                        <option value="MAINTENANCE">Bảo trì</option>
                      </select>
                    </Field>
                  </div>

                  <Field label="Hạng phòng">
                    <select
                      value={editRoomType}
                      onChange={(event) => setEditRoomType(event.target.value)}
                      style={stylesPage.input}
                    >
                      <option value="Superior Queen">Superior Queen</option>
                      <option value="Deluxe King City View">Deluxe King City View</option>
                      <option value="Premium Twin">Premium Twin</option>
                      <option value="Family Double Queen">Family Double Queen</option>
                      <option value="Executive Suite">Executive Suite</option>
                    </select>
                  </Field>

                  <div style={stylesPage.formGridTwo}>
                    <Field label="Giá / đêm">
                      <input
                        type="number"
                        value={editPrice}
                        onChange={(event) => setEditPrice(event.target.value)}
                        style={stylesPage.input}
                        required
                      />
                    </Field>

                    <Field label="Sức chứa">
                      <input
                        type="number"
                        min="1"
                        value={editMaxCapacity}
                        onChange={(event) => setEditMaxCapacity(event.target.value)}
                        style={stylesPage.input}
                        required
                      />
                    </Field>
                  </div>

                  <div style={stylesPage.formGridThree}>
                    <Field label="Diện tích">
                      <input
                        type="number"
                        value={editArea}
                        onChange={(event) => setEditArea(event.target.value)}
                        style={stylesPage.input}
                      />
                    </Field>

                    <Field label="Loại giường">
                      <input
                        type="text"
                        value={editBed}
                        onChange={(event) => setEditBed(event.target.value)}
                        style={stylesPage.input}
                      />
                    </Field>

                    <Field label="View">
                      <input
                        type="text"
                        value={editView}
                        onChange={(event) => setEditView(event.target.value)}
                        style={stylesPage.input}
                      />
                    </Field>
                  </div>

                  <Field label="Mô tả phòng">
                    <textarea
                      value={editDescription}
                      onChange={(event) => setEditDescription(event.target.value)}
                      style={{ ...stylesPage.input, minHeight: '110px', resize: 'vertical' }}
                    />
                  </Field>

                  <SectionTitle title="2. Tiện nghi hiển thị" />

                  <div style={stylesPage.amenitiesGrid}>
                    {[
                      'Wifi tốc độ cao',
                      'TV thông minh',
                      'Minibar',
                      'Bàn làm việc',
                      'Bồn tắm',
                      'Phòng tắm đứng',
                      'Két an toàn',
                      'Máy sấy tóc',
                      'Bộ trà và cà phê',
                      'Khu vực sofa',
                      'Máy pha cà phê',
                      'Executive amenities',
                    ].map((amenity) => (
                      <label key={amenity} style={stylesPage.checkLabel}>
                        <input
                          type="checkbox"
                          checked={editAmenities.includes(amenity)}
                          onChange={() => handleAmenityChange(amenity)}
                        />
                        <span>{amenity}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div style={stylesPage.modalActions}>
                <button
                  type="button"
                  style={stylesPage.cancelButton}
                  onClick={() => setEditingRoom(null)}
                  disabled={isSaving}
                >
                  Hủy bỏ
                </button>

                <button
                  type="submit"
                  style={stylesPage.saveButton}
                  disabled={isSaving}
                >
                  <span className="material-symbols-outlined">save</span>
                  {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

function StatCard({ label, value, icon, color }) {
  return (
    <div style={stylesPage.statCard}>
      <div style={{ ...stylesPage.statIcon, color, background: `${color}1F` }}>
        <span className="material-symbols-outlined">{icon}</span>
      </div>

      <div>
        <div style={stylesPage.statLabel}>{label}</div>
        <div style={stylesPage.statValue}>{value}</div>
      </div>
    </div>
  );
}

function RoomCard({ room, onEdit }) {
  const coverImage = room.images[0];
  const statusInfo = room.statusInfo;

  return (
    <div style={stylesPage.roomCard} onClick={onEdit}>
      <div style={stylesPage.cardImageWrap}>
        {coverImage ? (
          <img src={coverImage} alt={room.roomNumber} style={stylesPage.cardImage} />
        ) : (
          <div style={stylesPage.imageEmpty}>
            <span className="material-symbols-outlined">no_photography</span>
          </div>
        )}

        <div style={stylesPage.cardGradient}></div>

        <div style={stylesPage.roomCodeBadge}>
          {room.roomNumber}
        </div>

        <div
          style={{
            ...stylesPage.statusPill,
            color: statusInfo.color,
            background: statusInfo.bg,
            borderColor: statusInfo.border,
          }}
        >
          <span className="material-symbols-outlined">{statusInfo.icon}</span>
          {statusInfo.text}
        </div>

        {room.images.length > 1 && (
          <div style={stylesPage.imageCountBadge}>
            +{room.images.length - 1} ảnh
          </div>
        )}
      </div>

      <div style={stylesPage.cardBody}>
        <div style={stylesPage.cardTopLine}>
          <div>
            <h3 style={stylesPage.roomTitle}>{room.roomType}</h3>
            <p style={stylesPage.roomSub}>
              {room.typeCode} • Tầng {room.floor} • {room.view}
            </p>
          </div>

          <div style={stylesPage.priceBlock}>
            <strong>{formatCurrency(room.price)}</strong>
            <span>/ đêm</span>
          </div>
        </div>

        <div style={stylesPage.roomMetaGrid}>
          <MetaItem icon="square_foot" text={`${room.area || '---'}m²`} />
          <MetaItem icon="bed" text={room.bed} />
          <MetaItem icon="groups" text={`${room.currentOccupancy}/${room.maxCapacity} khách`} />
        </div>

        <p style={stylesPage.description}>
          {room.description}
        </p>

        <div style={stylesPage.amenitiesWrap}>
          {room.amenities.slice(0, 4).map((amenity) => (
            <span key={amenity} style={stylesPage.amenityTag}>
              {amenity}
            </span>
          ))}

          {room.amenities.length > 4 && (
            <span style={stylesPage.amenityMore}>
              +{room.amenities.length - 4}
            </span>
          )}

          {room.amenities.length === 0 && (
            <span style={stylesPage.amenityEmpty}>
              Chưa có tiện nghi
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function MetaItem({ icon, text }) {
  return (
    <div style={stylesPage.metaItem}>
      <span className="material-symbols-outlined">{icon}</span>
      <span>{text}</span>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={stylesPage.field}>
      <label style={stylesPage.label}>{label}</label>
      {children}
    </div>
  );
}

function SectionTitle({ title }) {
  return (
    <h4 style={stylesPage.sectionTitle}>
      {title}
    </h4>
  );
}

const stylesPage = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: '24px',
    marginBottom: '22px',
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
    margin: 0,
    fontFamily: 'Georgia, serif',
  },

  subtitle: {
    color: '#9ca3af',
    margin: '8px 0 0',
    fontSize: '14px',
  },

  headerActions: {
    display: 'flex',
    gap: '12px',
  },

  secondaryButton: {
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

  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: '14px',
    marginBottom: '18px',
  },

  statCard: {
    background: '#111827',
    border: '1px solid #253044',
    borderRadius: '18px',
    padding: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    boxShadow: '0 12px 30px rgba(0,0,0,0.18)',
  },

  statIcon: {
    width: '44px',
    height: '44px',
    borderRadius: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },

  statLabel: {
    color: '#8b95a7',
    fontSize: '12px',
    textTransform: 'uppercase',
    fontWeight: 800,
  },

  statValue: {
    color: '#f9fafb',
    fontSize: '25px',
    fontWeight: 900,
    marginTop: '3px',
  },

  toolbar: {
    display: 'grid',
    gridTemplateColumns: '1fr 180px 150px 260px',
    gap: '12px',
    marginBottom: '20px',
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

  filterSelect: {
    height: '50px',
    background: '#111827',
    border: '1px solid #253044',
    borderRadius: '14px',
    color: '#e5e7eb',
    padding: '0 12px',
    outline: 'none',
    fontWeight: 700,
  },

  loading: {
    padding: '3rem',
    textAlign: 'center',
    color: '#9ca3af',
    background: '#111827',
    borderRadius: '18px',
    border: '1px solid #253044',
  },

  emptyState: {
    gridColumn: '1 / -1',
    padding: '3rem',
    textAlign: 'center',
    color: '#9ca3af',
    background: '#111827',
    borderRadius: '18px',
    border: '1px solid #253044',
  },

  roomGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '18px',
    paddingBottom: '40px',
  },

  roomCard: {
    background: '#111827',
    border: '1px solid #253044',
    borderRadius: '22px',
    overflow: 'hidden',
    cursor: 'pointer',
    boxShadow: '0 16px 36px rgba(0,0,0,0.22)',
    transition: 'transform 0.18s ease, border-color 0.18s ease',
  },

  cardImageWrap: {
    position: 'relative',
    height: '190px',
    background: '#0b1120',
    overflow: 'hidden',
  },

  cardImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },

  cardGradient: {
    position: 'absolute',
    inset: 0,
    background: 'linear-gradient(to bottom, rgba(0,0,0,0.05), rgba(0,0,0,0.72))',
  },

  roomCodeBadge: {
    position: 'absolute',
    left: '14px',
    top: '14px',
    background: '#d4af37',
    color: '#111827',
    borderRadius: '12px',
    padding: '8px 12px',
    fontWeight: 900,
    boxShadow: '0 10px 20px rgba(0,0,0,0.25)',
  },

  statusPill: {
    position: 'absolute',
    right: '14px',
    top: '14px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    border: '1px solid',
    borderRadius: '999px',
    padding: '7px 10px',
    fontSize: '11px',
    fontWeight: 900,
    backdropFilter: 'blur(6px)',
  },

  imageCountBadge: {
    position: 'absolute',
    left: '14px',
    bottom: '14px',
    color: '#f9fafb',
    background: 'rgba(15,23,42,0.72)',
    border: '1px solid rgba(255,255,255,0.14)',
    borderRadius: '999px',
    padding: '6px 10px',
    fontSize: '12px',
    fontWeight: 800,
  },

  cardBody: {
    padding: '18px',
  },

  cardTopLine: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '12px',
    alignItems: 'flex-start',
    marginBottom: '12px',
  },

  roomTitle: {
    color: '#f9fafb',
    fontSize: '18px',
    lineHeight: 1.25,
    margin: 0,
    fontWeight: 900,
  },

  roomSub: {
    color: '#8b95a7',
    margin: '6px 0 0',
    fontSize: '12px',
    fontWeight: 700,
  },

  priceBlock: {
    textAlign: 'right',
    whiteSpace: 'nowrap',
  },

  priceBlockStrong: {},

  roomMetaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '8px',
    marginBottom: '12px',
  },

  metaItem: {
    background: '#0b1120',
    border: '1px solid #253044',
    borderRadius: '12px',
    padding: '8px',
    color: '#cbd5e1',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    minHeight: '38px',
  },

  description: {
    color: '#9ca3af',
    fontSize: '13px',
    lineHeight: 1.55,
    height: '62px',
    overflow: 'hidden',
    margin: '0 0 14px',
  },

  amenitiesWrap: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },

  amenityTag: {
    background: '#172554',
    color: '#bfdbfe',
    border: '1px solid #2563eb',
    borderRadius: '999px',
    padding: '6px 9px',
    fontSize: '11px',
    fontWeight: 800,
  },

  amenityMore: {
    background: '#422006',
    color: '#fde68a',
    border: '1px solid #ca8a04',
    borderRadius: '999px',
    padding: '6px 9px',
    fontSize: '11px',
    fontWeight: 800,
  },

  amenityEmpty: {
    color: '#64748b',
    fontSize: '12px',
    fontStyle: 'italic',
  },

  imageEmpty: {
    width: '100%',
    height: '100%',
    minHeight: '120px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#64748b',
    background: '#0b1120',
    gap: '8px',
  },

  modalOverlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 9999,
    background: 'rgba(0,0,0,0.72)',
    backdropFilter: 'blur(5px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
  },

  modalCard: {
    width: 'min(1180px, 100%)',
    maxHeight: '92vh',
    overflowY: 'auto',
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '24px',
    boxShadow: '0 30px 90px rgba(0,0,0,0.5)',
  },

  modalHeader: {
    padding: '22px 24px',
    borderBottom: '1px solid #253044',
    display: 'flex',
    justifyContent: 'space-between',
    gap: '20px',
  },

  modalKicker: {
    color: '#d4af37',
    fontSize: '12px',
    fontWeight: 900,
    letterSpacing: '0.12em',
  },

  modalTitle: {
    margin: '6px 0 0',
    color: '#f9fafb',
    fontSize: '26px',
    fontWeight: 900,
  },

  modalSubtitle: {
    margin: '6px 0 0',
    color: '#9ca3af',
    fontSize: '13px',
  },

  closeButton: {
    width: '42px',
    height: '42px',
    borderRadius: '14px',
    border: '1px solid #334155',
    background: '#111827',
    color: '#e5e7eb',
    cursor: 'pointer',
    fontSize: '24px',
  },

  modalBody: {
    padding: '24px',
  },

  modalGrid: {
    display: 'grid',
    gridTemplateColumns: '410px 1fr',
    gap: '22px',
  },

  imageHero: {
    position: 'relative',
    height: '270px',
    borderRadius: '18px',
    overflow: 'hidden',
    background: '#0b1120',
    border: '1px solid #253044',
    marginBottom: '14px',
  },

  imageHeroImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },

  imageHeroBadge: {
    position: 'absolute',
    left: '14px',
    bottom: '14px',
    background: '#d4af37',
    color: '#111827',
    padding: '7px 10px',
    borderRadius: '999px',
    fontSize: '11px',
    fontWeight: 900,
  },

  galleryBox: {
    background: '#111827',
    border: '1px solid #253044',
    borderRadius: '18px',
    padding: '14px',
  },

  galleryInputRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 98px',
    gap: '10px',
    marginBottom: '12px',
  },

  thumbnailGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '10px',
  },

  thumbItem: {
    position: 'relative',
    height: '92px',
    borderRadius: '12px',
    overflow: 'hidden',
    border: '1px solid #334155',
    background: '#0b1120',
  },

  thumbImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },

  coverLabel: {
    position: 'absolute',
    left: '6px',
    top: '6px',
    background: '#d4af37',
    color: '#111827',
    borderRadius: '999px',
    padding: '3px 7px',
    fontSize: '10px',
    fontWeight: 900,
  },

  thumbActions: {
    position: 'absolute',
    insetInline: '6px',
    bottom: '6px',
    display: 'flex',
    gap: '5px',
  },

  thumbButton: {
    border: 'none',
    background: 'rgba(15,23,42,0.88)',
    color: '#e5e7eb',
    borderRadius: '7px',
    padding: '4px 6px',
    fontSize: '10px',
    cursor: 'pointer',
  },

  thumbButtonDanger: {
    border: 'none',
    background: 'rgba(127,29,29,0.9)',
    color: '#fecaca',
    borderRadius: '7px',
    padding: '4px 6px',
    fontSize: '10px',
    cursor: 'pointer',
  },

  formPanel: {
    background: '#111827',
    border: '1px solid #253044',
    borderRadius: '18px',
    padding: '18px',
  },

  sectionTitle: {
    color: '#d4af37',
    fontSize: '13px',
    fontWeight: 900,
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
    margin: '0 0 14px',
  },

  formGridTwo: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
  },

  formGridThree: {
    display: 'grid',
    gridTemplateColumns: '0.8fr 1.1fr 1.1fr',
    gap: '12px',
  },

  field: {
    marginBottom: '14px',
  },

  label: {
    display: 'block',
    color: '#94a3b8',
    fontSize: '12px',
    fontWeight: 900,
    textTransform: 'uppercase',
    marginBottom: '7px',
  },

  input: {
    width: '100%',
    minHeight: '44px',
    borderRadius: '12px',
    border: '1px solid #334155',
    background: '#0b1120',
    color: '#f9fafb',
    padding: '0 12px',
    outline: 'none',
    fontWeight: 700,
  },

  smallGoldButton: {
    border: 'none',
    borderRadius: '12px',
    background: '#d4af37',
    color: '#111827',
    fontWeight: 900,
    cursor: 'pointer',
  },

  amenitiesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '10px',
  },

  checkLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: '#cbd5e1',
    background: '#0b1120',
    border: '1px solid #253044',
    borderRadius: '12px',
    padding: '10px',
    fontSize: '12px',
    cursor: 'pointer',
  },

  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    borderTop: '1px solid #253044',
    marginTop: '22px',
    paddingTop: '18px',
  },

  cancelButton: {
    minWidth: '120px',
    height: '46px',
    borderRadius: '12px',
    border: '1px solid #334155',
    background: '#111827',
    color: '#e5e7eb',
    fontWeight: 900,
    cursor: 'pointer',
  },

  saveButton: {
    minWidth: '170px',
    height: '46px',
    borderRadius: '12px',
    border: 'none',
    background: '#d4af37',
    color: '#111827',
    fontWeight: 900,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
  },
};