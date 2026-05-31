import React, { useState, useEffect } from 'react';
import AdminLayout from '../../../components/Admin/Layout/AdminLayout';
import styles from './PromoManagement.module.css';

export default function PromoManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // 1. STATE DỮ LIỆU REAL 100% TỪ MONGODB
  const [promotions, setPromotions] = useState([]);

  const fetchPromotions = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/promotions');
      const result = await response.json();
      
      if (result.success) {
        const now = new Date();
        const formattedPromos = result.data.map(p => {
          const startDate = new Date(p.ngayBatDau);
          const endDate = new Date(p.ngayKetThuc);
          
          // Logic tự động tính trạng thái theo thời gian thực
          let currentStatus = p.trangThai === 'DUNG' ? 'TẠM DỪNG' : 'ĐANG MỞ';
          if (p.trangThai === 'DANG_CHAY') {
             if (now < startDate) currentStatus = 'SẮP TỚI';
             if (now > endDate) currentStatus = 'ĐÃ KẾT THÚC';
          }

          // Format lại cho khớp CSS của bạn
          return {
            _id: p._id, // ID thực của MongoDB để Update
            id: p.maKhuyenMai,
            name: p.tenKhuyenMai,
            desc: `Đã dùng: ${p.soLuongDaDung}/${p.soLuongBanDau} lượt`,
            type: p.loaiGiamGia === 'PHAN_TRAM' ? 'GIẢM PHẦN TRĂM' : 'GIẢM TIỀN MẶT',
            typeIcon: p.loaiGiamGia === 'PHAN_TRAM' ? 'percent' : 'payments',
            condition: 'ĐK: Đặt phòng trực tiếp',
            discount: p.loaiGiamGia === 'PHAN_TRAM' ? `${p.giaTriGiam}%` : `${p.giaTriGiam.toLocaleString('vi-VN')} đ`,
            rawDiscount: p.giaTriGiam,
            rawType: p.loaiGiamGia,
            rawStart: startDate.toISOString().split('T')[0],
            rawEnd: endDate.toISOString().split('T')[0],
            startDate: startDate.toLocaleDateString('vi-VN'),
            endDate: endDate.toLocaleDateString('vi-VN'),
            status: currentStatus,
            isLifetime: false,
            targetRoom: 'Tất cả hạng phòng',
            targetCustomer: 'Tất cả khách hàng (Public)',
            rawQuantity: p.soLuongBanDau
          };
        });
        setPromotions(formattedPromos);
      }
    } catch (error) {
      alert("Lỗi kết nối Backend tải danh sách Khuyến mãi!");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchPromotions(); }, []);

  // 2. STATE CHO MODAL TẠO MỚI
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newPromo, setNewPromo] = useState({
    id: '', name: '', type: 'PHAN_TRAM', discount: '', quantity: '100',
    startDate: new Date().toISOString().split('T')[0], 
    endDate: new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0] // Mặc định 30 ngày
  });

  // 3. STATE CHO MODAL CHỈNH SỬA
  const [editingPromo, setEditingPromo] = useState(null);

  const generateRandomCode = (target) => {
    const randomCode = 'PRM' + Math.floor(1000 + Math.random() * 9000);
    if (target === 'create') setNewPromo({ ...newPromo, id: randomCode });
    if (target === 'edit') setEditingPromo({ ...editingPromo, id: randomCode });
  };

  // --- API: TẠO MỚI KHUYẾN MÃI ---
  const handleSaveCreate = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8000/api/promotions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          maKhuyenMai: newPromo.id,
          tenKhuyenMai: newPromo.name,
          loaiGiamGia: newPromo.type,
          giaTriGiam: Number(newPromo.discount),
          soLuongBanDau: Number(newPromo.quantity),
          ngayBatDau: newPromo.startDate,
          ngayKetThuc: newPromo.endDate,
          trangThai: 'DANG_CHAY'
        })
      });

      const data = await response.json();
      if (data.success) {
        alert('Tạo mã khuyến mãi thành công!');
        setIsCreateOpen(false);
        fetchPromotions(); // Tải lại DB
        setNewPromo({ id: '', name: '', type: 'PHAN_TRAM', discount: '', quantity: '100', startDate: '', endDate: '' });
      } else {
        alert(data.message || 'Lỗi tạo mã!');
      }
    } catch (error) {
      alert('Lỗi kết nối máy chủ!');
    }
  };

  // --- API: LƯU CẬP NHẬT ---
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8000/api/promotions/${editingPromo._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          tenKhuyenMai: editingPromo.name,
          giaTriGiam: Number(editingPromo.rawDiscount),
          ngayKetThuc: editingPromo.rawEnd,
          trangThai: editingPromo.sysStatus
        })
      });

      const data = await response.json();
      if (data.success) {
        alert('Cập nhật khuyến mãi thành công!');
        setEditingPromo(null);
        fetchPromotions();
      } else {
        alert(data.message || 'Lỗi cập nhật!');
      }
    } catch (error) {
      alert('Lỗi kết nối máy chủ!');
    }
  };

  // Bộ lọc
  const filteredPromos = promotions.filter(p =>
    p.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeCount = promotions.filter(p => p.status === 'ĐANG MỞ').length;
  const upcomingCount = promotions.filter(p => p.status === 'SẮP TỚI').length;

  const getTypeClass = (type) => {
    if (type.includes('PHẦN TRĂM')) return styles.typeMonth;
    if (type.includes('TIỀN')) return styles.typeEvent;
    return styles.typeFlash;
  };

  const getStatusClass = (status) => {
    if (status === 'ĐANG MỞ') return styles.statusOpen;
    if (status === 'SẮP TỚI') return styles.statusUpcoming;
    return styles.statusEnded;
  };

  return (
    <AdminLayout activeItem="promotions">
      
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Campaigns & Promotions</h1>
          <p className={styles.pageSubtitle}>Thiết lập chương trình giảm giá tháng và ưu đãi cho khách hàng.</p>
        </div>
        <div className={styles.headerRightActions}>
          <button type="button" className={styles.btnFilter}>
            <span className="material-symbols-outlined">filter_list</span> LỌC TRẠNG THÁI
          </button>
          <button type="button" className={styles.btnCreatePromo} onClick={() => setIsCreateOpen(true)}>
            <span className="material-symbols-outlined">add_circle</span> TẠO CTKM MỚI
          </button>
        </div>
      </div>

      <div className={styles.searchAndStatsRow}>
        <div className={styles.searchBar}>
          <span className="material-symbols-outlined">search</span>
          <input type="text" placeholder="Tìm mã khuyến mãi, tên chương trình..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        <div className={styles.quickStats}>
          <span className={styles.statActive}>ĐANG DIỄN RA: {activeCount}</span>
          <span className={styles.statUpcoming}>SẮP TỚI: {upcomingCount}</span>
        </div>
      </div>

      {isLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#6b7280' }}>Đang kết nối Database tải dữ liệu...</div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.promoTable}>
            <thead>
              <tr>
                <th style={{ width: '12%' }}>MÃ KM</th>
                <th style={{ width: '25%' }}>TÊN CHƯƠNG TRÌNH</th>
                <th style={{ width: '20%' }}>PHÂN LOẠI & ĐIỀU KIỆN</th>
                <th style={{ width: '12%', textAlign: 'center' }}>MỨC GIẢM</th>
                <th style={{ width: '18%', textAlign: 'center' }}>THỜI GIAN ÁP DỤNG</th>
                <th style={{ width: '13%', textAlign: 'center' }}>TRẠNG THÁI</th>
              </tr>
            </thead>
            <tbody>
              {filteredPromos.length === 0 ? (
                <tr><td colSpan="6" style={{textAlign: 'center', padding: '2rem'}}>Không có chương trình khuyến mãi nào!</td></tr>
              ) : filteredPromos.map(promo => (
                <tr key={promo.id} className={styles.tableRowHover} onClick={() => setEditingPromo({...promo, sysStatus: promo.status === 'TẠM DỪNG' ? 'DUNG' : 'DANG_CHAY'})}>
                  <td><span className={styles.promoCodeBadge}>{promo.id}</span></td>
                  <td>
                    <div className={styles.promoName}>{promo.name}</div>
                    <div className={styles.promoDesc}>{promo.desc}</div>
                  </td>
                  <td>
                    <span className={`${styles.typeBadge} ${getTypeClass(promo.type)}`}>
                      <span className="material-symbols-outlined">{promo.typeIcon}</span> {promo.type}
                    </span>
                    <div className={styles.promoCondition}>{promo.condition}</div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <strong className={styles.discountText}>{promo.discount}</strong>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div className={styles.dateText}>{promo.startDate}</div>
                    <div className={styles.dateDivider}>ĐẾN</div>
                    <div className={styles.dateText}>{promo.endDate}</div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`${styles.statusBadge} ${getStatusClass(promo.status)}`}>{promo.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ================= MODAL 1: TẠO KHUYẾN MÃI MỚI (REAL DB) ================= */}
      {isCreateOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCardLarge}>
            
            <div className={styles.modalHeader}>
              <div className={styles.headerTitleWrap}>
                <span className="material-symbols-outlined" style={{ color: '#d4af37' }}>add_circle</span>
                <div>
                  <h3>TẠO CHƯƠNG TRÌNH KHUYẾN MÃI MỚI</h3>
                  <p>THIẾT LẬP MÃ GIẢM GIÁ, SỐ LƯỢNG VÀ THỜI GIAN</p>
                </div>
              </div>
              <button type="button" className={styles.btnCloseModal} onClick={() => setIsCreateOpen(false)}>×</button>
            </div>

            <form className={styles.modalBodyForm} onSubmit={handleSaveCreate}>
              
              <h5 className={styles.sectionTitle}><span className="material-symbols-outlined">loyalty</span> 1. THÔNG TIN KHUYẾN MÃI</h5>
              <div className={styles.formGridTwoSpecial}>
                <div className={styles.formGroup}>
                  <label>TÊN CHƯƠNG TRÌNH (*)</label>
                  <input type="text" className={styles.inputControl} value={newPromo.name} onChange={e => setNewPromo({...newPromo, name: e.target.value})} required />
                </div>
                <div className={styles.formGroup}>
                  <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                    MÃ ÁP DỤNG (CODE) <span className={styles.btnAutoCode} onClick={() => generateRandomCode('create')}>⟳ tạo auto</span>
                  </label>
                  <input type="text" className={styles.inputControl} value={newPromo.id} onChange={e => setNewPromo({...newPromo, id: e.target.value.toUpperCase()})} required />
                </div>
              </div>

              <div className={styles.formGridThree}>
                <div className={styles.formGroup}>
                  <label>LOẠI GIẢM GIÁ</label>
                  <select className={styles.selectControl} value={newPromo.type} onChange={e => setNewPromo({...newPromo, type: e.target.value})}>
                    <option value="PHAN_TRAM">Giảm theo %</option>
                    <option value="TIEN_MAT">Trừ thẳng Tiền mặt (VND)</option>
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label>GIÁ TRỊ GIẢM (*)</label>
                  <div className={styles.inputWithSuffix}>
                    <input type="number" className={styles.inputControlClean} value={newPromo.discount} onChange={e => setNewPromo({...newPromo, discount: e.target.value})} required />
                    <span>{newPromo.type === 'PHAN_TRAM' ? '%' : 'VND'}</span>
                  </div>
                </div>
                <div className={styles.formGroup}>
                  <label>SỐ LƯỢNG MÃ PHÁT HÀNH</label>
                  <input type="number" min="1" className={styles.inputControl} value={newPromo.quantity} onChange={e => setNewPromo({...newPromo, quantity: e.target.value})} required />
                </div>
              </div>

              <h5 className={styles.sectionTitle} style={{ marginTop: '1.5rem' }}><span className="material-symbols-outlined">checklist</span> 2. THỜI GIAN ÁP DỤNG</h5>
              <div className={styles.formGridTwo}>
                <div className={styles.formGroup}>
                  <label>NGÀY BẮT ĐẦU</label>
                  <input type="date" className={styles.inputControl} value={newPromo.startDate} onChange={e => setNewPromo({...newPromo, startDate: e.target.value})} required />
                </div>
                <div className={styles.formGroup}>
                  <label>NGÀY KẾT THÚC</label>
                  <input type="date" className={styles.inputControl} value={newPromo.endDate} onChange={e => setNewPromo({...newPromo, endDate: e.target.value})} required />
                </div>
              </div>

              <div className={styles.modalActionsRow}>
                <button type="button" className={styles.btnCancel} onClick={() => setIsCreateOpen(false)}>HỦY BỎ</button>
                <button type="submit" className={styles.btnSaveCreate}><span className="material-symbols-outlined">add_circle</span> TẠO MÃ KHUYẾN MÃI</button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: CẬP NHẬT CHƯƠNG TRÌNH KHUYẾN MÃI (REAL DB) ================= */}
      {editingPromo && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCardLarge}>
            
            <div className={styles.modalHeader}>
              <div className={styles.headerTitleWrap}>
                <span className="material-symbols-outlined" style={{ color: '#d4af37' }}>edit_document</span>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <h3>CẬP NHẬT CHƯƠNG TRÌNH KHUYẾN MÃI</h3>
                    <span className={styles.idBadgeYellow}>{editingPromo.id}</span>
                  </div>
                  <p>CHỈNH SỬA TÊN, MỨC GIẢM HOẶC DỪNG KHUYẾN MÃI</p>
                </div>
              </div>
              <button type="button" className={styles.btnCloseModal} onClick={() => setEditingPromo(null)}>×</button>
            </div>

            <form className={styles.modalBodyForm} onSubmit={handleSaveEdit}>
              
              <h5 className={styles.sectionTitle}><span className="material-symbols-outlined">loyalty</span> 1. THÔNG TIN KHUYẾN MÃI</h5>
              <div className={styles.formGridTwoSpecial}>
                <div className={styles.formGroup}>
                  <label>TÊN CHƯƠNG TRÌNH (*)</label>
                  <input type="text" className={styles.inputControl} value={editingPromo.name} onChange={e => setEditingPromo({...editingPromo, name: e.target.value})} required />
                </div>
                <div className={styles.formGroup}>
                  <label>MÃ ÁP DỤNG (CODE KHÔNG ĐƯỢC ĐỔI)</label>
                  <input type="text" className={styles.inputControlDisabled} value={editingPromo.id} disabled />
                </div>
              </div>

              <div className={styles.formGridThree}>
                <div className={styles.formGroup}>
                  <label>LOẠI GIẢM GIÁ</label>
                  <input type="text" className={styles.inputControlDisabled} value={editingPromo.type} disabled />
                </div>
                <div className={styles.formGroup}>
                  <label>GIÁ TRỊ GIẢM</label>
                  <div className={styles.inputWithSuffix}>
                    <input type="number" className={styles.inputControlClean} value={editingPromo.rawDiscount} onChange={e => setEditingPromo({...editingPromo, rawDiscount: e.target.value})} required />
                    <span>{editingPromo.rawType === 'PHAN_TRAM' ? '%' : 'VND'}</span>
                  </div>
                </div>
                <div className={styles.formGroup}>
                  <label>TRẠNG THÁI HỆ THỐNG</label>
                  <select className={styles.selectControlGreen} value={editingPromo.sysStatus} onChange={e => setEditingPromo({...editingPromo, sysStatus: e.target.value})}>
                    <option value="DANG_CHAY">Cho phép Chạy</option>
                    <option value="DUNG">Dừng (Khóa mã)</option>
                  </select>
                </div>
              </div>

              <h5 className={styles.sectionTitle} style={{ marginTop: '1.5rem' }}><span className="material-symbols-outlined">checklist</span> 2. THỜI GIAN ÁP DỤNG</h5>
              <div className={styles.formGridTwo}>
                <div className={styles.formGroup}>
                  <label>NGÀY BẮT ĐẦU</label>
                  <input type="date" className={styles.inputControlDisabled} value={editingPromo.rawStart} disabled />
                </div>
                <div className={styles.formGroup}>
                  <label>NGÀY KẾT THÚC (GIA HẠN THÊM)</label>
                  <input type="date" min={editingPromo.rawStart} className={styles.inputControl} value={editingPromo.rawEnd} onChange={e => setEditingPromo({...editingPromo, rawEnd: e.target.value})} required />
                </div>
              </div>

              <div className={styles.modalActionsRowUpdate}>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="button" className={styles.btnPausePromo} onClick={() => setEditingPromo({...editingPromo, sysStatus: 'DUNG'})}><span className="material-symbols-outlined">pause_circle</span> NGỪNG ÁP DỤNG MÃ NÀY</button>
                </div>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '1rem' }}>
                  <button type="button" className={styles.btnCancel} onClick={() => setEditingPromo(null)}>HỦY BỎ</button>
                  <button type="submit" className={styles.btnSaveCreate}><span className="material-symbols-outlined">save</span> LƯU THAY ĐỔI</button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

    </AdminLayout>
  );
}