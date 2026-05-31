import React, { useState, useEffect } from 'react';
import AdminLayout from '../../../components/Admin/Layout/AdminLayout';
import styles from './ServiceManagement.module.css';

export default function ServiceManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // 1. STATE DỮ LIỆU REAL TỪ DATABASE
  const [services, setServices] = useState([]);

  const fetchServices = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8000/api/services', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      
      if (result.success) {
        const formattedServices = result.data.map(s => ({
          _id: s._id,
          id: s.maDichVu,
          name: s.tenDichVu,
          desc: s.moTa || 'Chưa có mô tả',
          category: s.maDichVu.includes('AMTHUC') ? '1. ẨM THỰC' : s.maDichVu.includes('SPA') ? '2. SPA & RELAX' : '3. VẬN CHUYỂN',
          price: s.giaDichVu,
          unit: s.donViTinh,
          rating: 5.0, // Tạm fix cứng rating vì DB chưa có trường này
          status: 'Đang Phục Vụ (Active)',
          image: s.hinhAnh || ''
        }));
        setServices(formattedServices);
      }
    } catch (error) {
      alert("Lỗi kết nối Backend tải danh sách Dịch vụ!");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchServices(); }, []);

  // 2. STATE CHO MODAL THÊM DỊCH VỤ
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    id: '', name: '', category: '1. ẨM THỰC', price: '', unit: '', status: 'Bật Phục Vụ Ngay', desc: '', image: ''
  });

  // 3. STATE CHO MODAL CẬP NHẬT DỊCH VỤ
  const [editingService, setEditingService] = useState(null);

  // Hàm tự sinh mã Dịch vụ thông minh
  const generateServiceCode = (categoryStr) => {
    const randomNum = Math.floor(100 + Math.random() * 900);
    if (categoryStr.includes('ẨM THỰC')) return `AMTHUC-${randomNum}`;
    if (categoryStr.includes('SPA')) return `SPA-${randomNum}`;
    return `VANCHUYEN-${randomNum}`;
  };

  // Cập nhật mã tự động khi đổi Category ở form Thêm mới
  const handleCategoryChange = (e) => {
    const newCat = e.target.value;
    setAddForm({ ...addForm, category: newCat, id: generateServiceCode(newCat) });
  };

  // --- API: TẠO MỚI ---
  const handleSaveAdd = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const finalId = addForm.id || generateServiceCode(addForm.category);

      const response = await fetch('http://localhost:8000/api/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          maDichVu: finalId,
          tenDichVu: addForm.name,
          giaDichVu: Number(addForm.price),
          donViTinh: addForm.unit,
          moTa: addForm.desc,
          hinhAnh: addForm.image
        })
      });

      const data = await response.json();
      if (data.success) {
        alert('Thêm dịch vụ thành công!');
        setIsAddOpen(false);
        fetchServices(); // Load lại DB
        setAddForm({ id: '', name: '', category: '1. ẨM THỰC', price: '', unit: '', status: 'Bật Phục Vụ Ngay', desc: '', image: '' });
      } else {
        alert(data.message || 'Lỗi thêm dịch vụ!');
      }
    } catch (error) {
      alert('Lỗi kết nối máy chủ!');
    }
  };

  // --- THAO TÁC: MỞ MODAL SỬA ---
  const handleOpenEdit = (srv) => {
    setEditingService({ ...srv });
  };

  // --- API: LƯU CẬP NHẬT ---
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8000/api/services/${editingService._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          tenDichVu: editingService.name,
          giaDichVu: Number(editingService.price),
          donViTinh: editingService.unit,
          moTa: editingService.desc,
          hinhAnh: editingService.image
        })
      });

      const data = await response.json();
      if (data.success) {
        alert('Cập nhật dịch vụ thành công!');
        setEditingService(null);
        fetchServices();
      } else {
        alert(data.message || 'Lỗi cập nhật!');
      }
    } catch (error) {
      alert('Lỗi kết nối máy chủ!');
    }
  };

  // --- API: XÓA DỊCH VỤ ---
  const handleDelete = async (dbId, showCode) => {
    if(window.confirm(`Bạn có chắc chắn muốn xóa dịch vụ ${showCode} không?`)) {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://localhost:8000/api/services/${dbId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const data = await response.json();
        if (data.success) {
          fetchServices(); // Load lại bảng sau khi xóa
        } else {
          alert('Lỗi xóa dịch vụ!');
        }
      } catch (error) {
        alert('Lỗi kết nối máy chủ!');
      }
    }
  };

  const filteredServices = services.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getCatClass = (cat) => {
    if (cat.includes('ẨM THỰC')) return styles.catFood;
    if (cat.includes('VẬN CHUYỂN')) return styles.catTransport;
    if (cat.includes('SPA')) return styles.catSpa;
    return styles.catDefault;
  };

  return (
    <AdminLayout activeItem="services">
      
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Services & Amenities</h1>
          <p className={styles.pageSubtitle}>Quản lý danh mục Ẩm thực, Spa, Vận chuyển và các tiện ích nội khu.</p>
        </div>
        <button type="button" className={styles.btnAddService} onClick={() => {
          setIsAddOpen(true);
          if (!addForm.id) setAddForm({ ...addForm, id: generateServiceCode(addForm.category) });
        }}>
          <span className="material-symbols-outlined">add_circle</span> THÊM DỊCH VỤ
        </button>
      </div>

      <div className={styles.searchBar}>
        <span className="material-symbols-outlined">search</span>
        <input type="text" placeholder="Tìm tên dịch vụ, mô tả..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
      </div>

      {isLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#6b7280' }}>Đang kết nối Database tải dữ liệu...</div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.serviceTable}>
            <thead>
              <tr>
                <th style={{ width: '10%' }}>MÃ DV</th>
                <th style={{ width: '35%' }}>TÊN DỊCH VỤ & MÔ TẢ</th>
                <th style={{ width: '18%' }}>PHÂN LOẠI (LOẠI DỊCH VỤ)</th>
                <th style={{ width: '15%' }}>ĐƠN GIÁ (VND)</th>
                <th style={{ width: '12%' }}>ĐÁNH GIÁ</th>
                <th style={{ width: '10%', textAlign: 'center' }}>THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {filteredServices.length === 0 ? (
                <tr><td colSpan="6" style={{textAlign: 'center', padding: '2rem'}}>Không có dịch vụ nào!</td></tr>
              ) : filteredServices.map(srv => (
                <tr key={srv.id}>
                  <td className={styles.boldText}>{srv.id}</td>
                  <td>
                    <div className={styles.srvName}>{srv.name}</div>
                    <div className={styles.srvDesc}>{srv.desc}</div>
                  </td>
                  <td>
                    <span className={`${styles.catBadge} ${getCatClass(srv.category)}`}>
                      <span className="material-symbols-outlined">
                        {srv.category.includes('ẨM THỰC') ? 'restaurant' : srv.category.includes('VẬN CHUYỂN') ? 'directions_car' : 'spa'}
                      </span>
                      {srv.category.substring(3)}
                    </span>
                  </td>
                  <td className={styles.boldText}>{srv.price.toLocaleString('vi-VN')} đ</td>
                  <td>
                    <div className={styles.ratingBox}>
                      <span className="material-symbols-outlined">star</span> {srv.rating.toFixed(1)}
                    </div>
                  </td>
                  <td>
                    <div className={styles.actionsCell}>
                      <button type="button" className={styles.actionBtnRow} title="Chỉnh sửa" onClick={() => handleOpenEdit(srv)}>
                        <span className="material-symbols-outlined">edit_square</span>
                      </button>
                      <button type="button" className={styles.actionBtnRow} title="Xóa" onClick={() => handleDelete(srv._id, srv.id)}>
                        <span className="material-symbols-outlined">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ================= MODAL 1: THÊM DỊCH VỤ MỚI (REAL DB) ================= */}
      {isAddOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCardLarge}>
            <div className={styles.modalHeader}>
              <div className={styles.headerTitleWrap}>
                <span className="material-symbols-outlined" style={{ color: '#d4af37' }}>add_circle</span>
                <div>
                  <h3>THÊM DỊCH VỤ MỚI</h3>
                  <p>KHỞI TẠO DANH MỤC ẨM THỰC, SPA, VẬN CHUYỂN CHO KHÁCH SẠN</p>
                </div>
              </div>
              <button className={styles.btnCloseModal} onClick={() => setIsAddOpen(false)}>×</button>
            </div>

            <form className={styles.modalBodyForm} onSubmit={handleSaveAdd}>
              <h5 className={styles.sectionTitle}><span className="material-symbols-outlined">info</span> 1. THÔNG TIN CƠ BẢN</h5>
              <div className={styles.formGridTwo}>
                <div className={styles.formGroup}>
                  <label>TÊN DỊCH VỤ (*)</label>
                  <input type="text" className={styles.inputControl} value={addForm.name} onChange={e => setAddForm({...addForm, name: e.target.value})} required />
                </div>
                <div className={styles.formGroup}>
                  <label>PHÂN LOẠI DỊCH VỤ</label>
                  <select className={styles.selectControl} value={addForm.category} onChange={handleCategoryChange}>
                    <option value="1. ẨM THỰC">1. Ẩm Thực / Nhà Hàng</option>
                    <option value="2. SPA & RELAX">2. Spa & Relax</option>
                    <option value="3. VẬN CHUYỂN">3. Vận chuyển</option>
                  </select>
                </div>
              </div>

              <div className={styles.formGridThree}>
                <div className={styles.formGroup}>
                  <label>MÃ TỰ ĐỘNG SINH</label>
                  <input type="text" className={styles.inputControlDisabled} value={addForm.id} disabled />
                </div>
                <div className={styles.formGroup}>
                  <label>ĐƠN GIÁ (VND)</label>
                  <div className={styles.priceInputWrap}>
                    <span className="material-symbols-outlined">payments</span>
                    <input type="number" className={styles.inputPrice} value={addForm.price} onChange={e => setAddForm({...addForm, price: e.target.value})} required />
                  </div>
                </div>
                <div className={styles.formGroup}>
                  <label>ĐƠN VỊ TÍNH (*)</label>
                  <input type="text" placeholder="VD: Chai, Lượt, Gói..." className={styles.inputControl} value={addForm.unit} onChange={e => setAddForm({...addForm, unit: e.target.value})} required />
                </div>
              </div>

              <h5 className={styles.sectionTitle} style={{ marginTop: '1.5rem' }}><span className="material-symbols-outlined">image</span> 2. MÔ TẢ & HÌNH ẢNH HIỂN THỊ</h5>
              <div className={styles.formGridTwo}>
                <div className={styles.formGroup}>
                  <label>MÔ TẢ DỊCH VỤ</label>
                  <textarea className={styles.textAreaControl} rows="5" value={addForm.desc} onChange={e => setAddForm({...addForm, desc: e.target.value})}></textarea>
                </div>
                <div className={styles.imageUploadCard}>
                  <label style={{ fontSize: '10px', color: '#6b7280', fontWeight: 'bold', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>link</span> THÊM LINK ẢNH ĐẠI DIỆN
                  </label>
                  <div className={styles.imgInputRow}>
                    <input type="text" placeholder="Dán URL hình ảnh..." className={styles.inputControl} value={addForm.image} onChange={e => setAddForm({...addForm, image: e.target.value})} />
                  </div>
                  <div className={styles.imgPreviewBox}>
                    {addForm.image ? (
                      <img src={addForm.image} alt="preview" style={{width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px'}} />
                    ) : (
                      <>
                        <div className={styles.imgPreviewPlaceholder}><span className="material-symbols-outlined">add_photo_alternate</span></div>
                        <div className={styles.imgPreviewText}><p>Chưa có hình ảnh nào.</p></div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.modalActionsRow}>
                <button type="button" className={styles.btnCancel} onClick={() => setIsAddOpen(false)}>HỦY BỎ</button>
                <button type="submit" className={styles.btnSaveAdd}><span className="material-symbols-outlined">add_circle</span> LƯU DỊCH VỤ MỚI</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: CẬP NHẬT THÔNG TIN DỊCH VỤ (REAL DB) ================= */}
      {editingService && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCardLarge}>
            
            <div className={styles.modalHeader}>
              <div className={styles.headerTitleWrap}>
                <span className="material-symbols-outlined" style={{ color: '#d4af37' }}>edit_square</span>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <h3>CẬP NHẬT THÔNG TIN DỊCH VỤ</h3>
                    <span className={styles.idBadgeYellow}>{editingService.id}</span>
                  </div>
                  <p>CHỈNH SỬA THÔNG SỐ, GIÁ CẢ VÀ HÌNH ẢNH HIỂN THỊ</p>
                </div>
              </div>
              <button className={styles.btnCloseModal} onClick={() => setEditingService(null)}>×</button>
            </div>

            <form className={styles.modalBodyForm} onSubmit={handleSaveEdit}>
              <h5 className={styles.sectionTitle}><span className="material-symbols-outlined">info</span> 1. THÔNG TIN CƠ BẢN</h5>
              <div className={styles.formGridTwo}>
                <div className={styles.formGroup}>
                  <label>TÊN DỊCH VỤ (*)</label>
                  <input type="text" className={styles.inputControl} value={editingService.name} onChange={e => setEditingService({...editingService, name: e.target.value})} required />
                </div>
                <div className={styles.formGroup}>
                  <label>PHÂN LOẠI (KHÔNG ĐỔI ĐƯỢC)</label>
                  <input type="text" className={styles.inputControlDisabled} value={editingService.category} disabled />
                </div>
              </div>

              <div className={styles.formGridThree}>
                <div className={styles.formGroup}>
                  <label>ĐƠN GIÁ (VND)</label>
                  <div className={styles.priceInputWrap}>
                    <span className="material-symbols-outlined">payments</span>
                    <input type="number" className={styles.inputPrice} value={editingService.price} onChange={e => setEditingService({...editingService, price: e.target.value})} required />
                  </div>
                </div>
                <div className={styles.formGroup}>
                  <label>ĐƠN VỊ TÍNH</label>
                  <input type="text" className={styles.inputControl} value={editingService.unit} onChange={e => setEditingService({...editingService, unit: e.target.value})} required />
                </div>
                <div className={styles.formGroup}>
                  <label>TRẠNG THÁI PHỤC VỤ</label>
                  <select className={styles.selectControlGreen} value={editingService.status} onChange={e => setEditingService({...editingService, status: e.target.value})}>
                    <option>Đang Phục Vụ (Active)</option>
                    <option>Tạm Dừng Phục Vụ</option>
                  </select>
                </div>
              </div>

              <h5 className={styles.sectionTitle} style={{ marginTop: '1.5rem' }}><span className="material-symbols-outlined">image</span> 2. MÔ TẢ & HÌNH ẢNH HIỂN THỊ</h5>
              <div className={styles.formGridTwo}>
                <div className={styles.formGroup}>
                  <label>MÔ TẢ DỊCH VỤ</label>
                  <textarea className={styles.textAreaControl} rows="5" value={editingService.desc} onChange={e => setEditingService({...editingService, desc: e.target.value})}></textarea>
                </div>
                <div className={styles.imageUploadCard}>
                  <label style={{ fontSize: '10px', color: '#6b7280', fontWeight: 'bold', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>link</span> CẬP NHẬT LINK ẢNH ĐẠI DIỆN
                  </label>
                  <div className={styles.imgInputRow}>
                    <input type="text" className={styles.inputControl} value={editingService.image} onChange={e => setEditingService({...editingService, image: e.target.value})} />
                  </div>
                  <div className={styles.imgPreviewBox}>
                     {editingService.image ? (
                        <img src={editingService.image} alt="preview" style={{width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px'}} />
                      ) : (
                        <div className={styles.imgPreviewPlaceholder}><span className="material-symbols-outlined">no_photography</span></div>
                      )}
                  </div>
                </div>
              </div>

              <div className={styles.modalActionsRowUpdate}>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '1rem' }}>
                  <button type="button" className={styles.btnCancel} onClick={() => setEditingService(null)}>HỦY BỎ</button>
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