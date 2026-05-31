import React, { useState, useEffect } from 'react';
import AdminLayout from '../../../components/Admin/Layout/AdminLayout';
import styles from './AccountManagement.module.css';

const API_BASE_URL = 'http://localhost:8000/api';

function formatDate(value) {
  if (!value) return '---';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '---';

  return date.toLocaleDateString('vi-VN');
}

function buildDisplayId(id, prefix = 'TK') {
  const text = String(id || '');

  if (!text) return `${prefix}-N/A`;

  return `${prefix}-${text.substring(text.length - 5).toUpperCase()}`;
}

function getRoleText(role) {
  switch (role) {
    case 'ADMIN':
      return 'SYSTEM ADMIN';

    case 'QUAN_LY':
      return 'QUẢN LÝ';

    case 'LE_TAN':
      return 'LỄ TÂN';

    case 'KE_TOAN':
      return 'KẾ TOÁN';

    case 'KHACH_HANG':
      return 'CUSTOMER';

    default:
      return role || 'CHƯA RÕ';
  }
}

function getStatusText(status) {
  if (status === 'HOAT_DONG') return 'ACTIVE';
  if (status === 'KHOA') return 'LOCKED';

  return status || 'UNKNOWN';
}

function getCustomerByUserId(customers, userId) {
  return customers.find((customer) => {
    const taiKhoanId = customer?.taiKhoanId;

    if (!taiKhoanId) return false;

    if (typeof taiKhoanId === 'string') {
      return taiKhoanId === userId;
    }

    return String(taiKhoanId?._id || taiKhoanId) === String(userId);
  });
}

function normalizeUser(user, customers = []) {
  const userId = String(user?._id || '');
  const linkedCustomer = getCustomerByUserId(customers, userId);
  const isCustomer = user?.role === 'KHACH_HANG';

  return {
    id: userId,
    displayId: buildDisplayId(userId, isCustomer ? 'TK-KH' : 'TK'),

    username: user?.email || '',
    email: user?.email || '',
    owner: user?.hoTen || linkedCustomer?.hoTen || 'Chưa có tên',
    ownerId: linkedCustomer?._id ? buildDisplayId(linkedCustomer._id, 'KH') : '',
    phone: user?.sdt || linkedCustomer?.sdt || 'Chưa có SĐT',
    address: user?.diaChi || linkedCustomer?.diaChi || 'Chưa có địa chỉ',

    role: user?.role || 'KHACH_HANG',
    status: user?.trangThai || 'HOAT_DONG',

    isCustomer,
    customerId: linkedCustomer?._id || '',
    customerEmail: linkedCustomer?.email || '',
    createdAt: user?.createdAt,
    updatedAt: user?.updatedAt,
  };
}

export default function AccountManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const [accounts, setAccounts] = useState([]);
  const [customers, setCustomers] = useState([]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addName, setAddName] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addAddress, setAddAddress] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [addStatus, setAddStatus] = useState('HOAT_DONG');
  const [addRole, setAddRole] = useState('KHACH_HANG');
  const [addError, setAddError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [editingAccount, setEditingAccount] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editStatus, setEditStatus] = useState('HOAT_DONG');
  const [editRole, setEditRole] = useState('');
  const [editError, setEditError] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const getHeaders = () => {
    const token = localStorage.getItem('token');

    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  };

  const fetchAllData = async () => {
    setIsLoading(true);

    try {
      const [userResponse, customerResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/users`, {
          method: 'GET',
          headers: getHeaders(),
        }),
        fetch(`${API_BASE_URL}/customers`, {
          method: 'GET',
          headers: getHeaders(),
        }),
      ]);

      const userResult = await userResponse.json();
      const customerResult = await customerResponse.json();

      if (!userResponse.ok || !userResult.success) {
        throw new Error(userResult.message || 'Không tải được danh sách tài khoản');
      }

      if (!customerResponse.ok || !customerResult.success) {
        throw new Error(customerResult.message || 'Không tải được danh sách khách hàng');
      }

      const customerList = customerResult.data || [];
      const accountList = (userResult.data || []).map((user) => {
        return normalizeUser(user, customerList);
      });

      setCustomers(customerList);
      setAccounts(accountList);
    } catch (error) {
      console.error('Lỗi tải danh sách tài khoản:', error);
      alert(error.message || 'Lỗi kết nối Backend khi tải danh sách tài khoản');
      setAccounts([]);
      setCustomers([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const resetAddForm = () => {
    setAddName('');
    setAddEmail('');
    setAddPhone('');
    setAddAddress('');
    setAddPassword('');
    setAddStatus('HOAT_DONG');
    setAddRole('KHACH_HANG');
    setAddError('');
  };

  const generateRandomPassword = (target) => {
    const randomPass = 'Imp_' + Math.random().toString(36).slice(-8).toUpperCase();

    if (target === 'add') {
      setAddPassword(randomPass);
    }

    if (target === 'edit') {
      setEditPassword(randomPass);
    }
  };

  const handleSaveNewAccount = async (event) => {
    event.preventDefault();

    if (!addName.trim()) {
      setAddError('Vui lòng nhập họ tên chủ tài khoản.');
      return;
    }

    if (!addEmail.trim()) {
      setAddError('Vui lòng nhập email đăng nhập.');
      return;
    }

    if (!addPassword.trim()) {
      setAddError('Vui lòng nhập mật khẩu.');
      return;
    }

    if (!addRole) {
      setAddError('Vui lòng chọn nhóm quyền.');
      return;
    }

    setIsCreating(true);
    setAddError('');

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getHeaders(),
        },
        body: JSON.stringify({
          email: addEmail.trim(),
          matKhau: addPassword,
          hoTen: addName.trim(),
          sdt: addPhone.trim(),
          diaChi: addAddress.trim(),
          role: addRole,
          trangThai: addStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Không thể tạo tài khoản');
      }

      setIsAddModalOpen(false);
      resetAddForm();
      fetchAllData();
      alert('Tạo tài khoản thành công!');
    } catch (error) {
      console.error('Lỗi tạo tài khoản:', error);
      setAddError(error.message || 'Lỗi kết nối Backend khi tạo tài khoản');
    } finally {
      setIsCreating(false);
    }
  };

  const handleOpenEditModal = (account) => {
    setEditingAccount(account);
    setEditName(account.owner || '');
    setEditPhone(account.phone === 'Chưa có SĐT' ? '' : account.phone);
    setEditAddress(account.address === 'Chưa có địa chỉ' ? '' : account.address);
    setEditStatus(account.status || 'HOAT_DONG');
    setEditRole(account.role || 'KHACH_HANG');
    setEditPassword('');
    setEditError('');
  };

  const handleUpdateAccount = async (event) => {
    event.preventDefault();

    if (!editingAccount) return;

    if (!editRole) {
      setEditError('Vui lòng chọn nhóm quyền.');
      return;
    }

    setIsUpdating(true);
    setEditError('');

    try {
      const bodyPayload = {
        hoTen: editName.trim(),
        sdt: editPhone.trim(),
        diaChi: editAddress.trim(),
        role: editRole,
        trangThai: editStatus,
      };

      if (editPassword.trim()) {
        bodyPayload.matKhauMoi = editPassword.trim();
      }

      const response = await fetch(`${API_BASE_URL}/users/${editingAccount.id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(bodyPayload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Không thể cập nhật tài khoản');
      }

      setEditingAccount(null);
      fetchAllData();
      alert('Cập nhật tài khoản thành công!');
    } catch (error) {
      console.error('Lỗi cập nhật tài khoản:', error);
      setEditError(error.message || 'Lỗi kết nối Backend khi cập nhật tài khoản');
    } finally {
      setIsUpdating(false);
    }
  };

  const filteredAccounts = accounts.filter((account) => {
    const keyword = searchTerm.trim().toLowerCase();

    if (!keyword) return true;

    return (
      account.displayId.toLowerCase().includes(keyword) ||
      account.username.toLowerCase().includes(keyword) ||
      account.email.toLowerCase().includes(keyword) ||
      account.owner.toLowerCase().includes(keyword) ||
      account.phone.toLowerCase().includes(keyword) ||
      account.address.toLowerCase().includes(keyword) ||
      account.role.toLowerCase().includes(keyword) ||
      getRoleText(account.role).toLowerCase().includes(keyword) ||
      getStatusText(account.status).toLowerCase().includes(keyword)
    );
  });

  const systemAccounts = filteredAccounts.filter((account) => !account.isCustomer);
  const customerAccounts = filteredAccounts.filter((account) => account.isCustomer);

  const getRoleClass = (role) => {
    if (role === 'ADMIN') return styles.roleAdmin;
    if (role === 'QUAN_LY') return styles.roleAdmin;
    if (role === 'LE_TAN') return styles.roleFd;
    if (role === 'KE_TOAN') return styles.roleFd;

    return styles.roleCustomer;
  };

  return (
    <AdminLayout activeItem="accounts">
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Account Management</h1>

          <p className={styles.pageSubtitle}>
            Quản lý tài khoản đăng nhập, phân quyền Admin, Quản lý, Lễ tân, Kế toán và Khách hàng.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            type="button"
            className={styles.btnCreateAccount}
            onClick={fetchAllData}
          >
            <span className="material-symbols-outlined">refresh</span>
            LÀM MỚI
          </button>

          <button
            type="button"
            className={styles.btnCreateAccount}
            onClick={() => {
              resetAddForm();
              setIsAddModalOpen(true);
            }}
          >
            <span className="material-symbols-outlined">person_add</span>
            TẠO TÀI KHOẢN
          </button>
        </div>
      </div>

      <div className={styles.searchBar}>
        <span className="material-symbols-outlined">search</span>

        <input
          type="text"
          placeholder="Tìm tài khoản, email, tên, SĐT, địa chỉ, role, trạng thái..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
      </div>

      {isLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#6b7280' }}>
          Đang tải danh sách tài khoản...
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.accountTable}>
            <thead>
              <tr>
                <th style={{ width: '12%' }}>MÃ TK</th>
                <th style={{ width: '24%' }}>ĐĂNG NHẬP & EMAIL</th>
                <th style={{ width: '25%' }}>SỞ HỮU</th>
                <th style={{ width: '15%' }}>PHÂN QUYỀN</th>
                <th style={{ width: '14%' }}>TRẠNG THÁI</th>
                <th style={{ width: '10%', textAlign: 'center' }}>THAO TÁC</th>
              </tr>
            </thead>

            <tbody>
              {systemAccounts.length === 0 && customerAccounts.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>
                    Không có tài khoản nào.
                  </td>
                </tr>
              ) : (
                <>
                  {systemAccounts.map((account) => (
                    <tr key={account.id}>
                      <td className={styles.accountIdCell}>
                        {account.displayId}

                        <div className={styles.emailSubText}>
                          Tạo: {formatDate(account.createdAt)}
                        </div>
                      </td>

                      <td>
                        <div className={styles.usernameText}>
                          {account.username}
                        </div>

                        <div className={styles.emailSubText}>
                          {account.email}
                        </div>
                      </td>

                      <td className={styles.ownerText}>
                        {account.owner}

                        <div className={styles.emailSubText}>
                          SĐT: {account.phone}
                        </div>

                        <div className={styles.emailSubText}>
                          {account.address}
                        </div>
                      </td>

                      <td>
                        <span className={`${styles.roleBadge} ${getRoleClass(account.role)}`}>
                          {getRoleText(account.role)}
                        </span>
                      </td>

                      <td>
                        <span className={account.status === 'HOAT_DONG' ? styles.statusActive : styles.statusLocked}>
                          {getStatusText(account.status)}
                        </span>
                      </td>

                      <td>
                        <div className={styles.actionsGroup}>
                          <button
                            type="button"
                            className={styles.btnActionRow}
                            title="Cấu hình tài khoản"
                            onClick={() => handleOpenEditModal(account)}
                          >
                            <span className="material-symbols-outlined">key</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {customerAccounts.length > 0 && (
                    <tr className={styles.dividerRow}>
                      <td colSpan="6" className={styles.dividerCell}>
                        TÀI KHOẢN KHÁCH HÀNG (CUSTOMER ACCOUNTS)
                      </td>
                    </tr>
                  )}

                  {customerAccounts.map((account) => (
                    <tr key={account.id}>
                      <td className={styles.accountIdCell}>
                        {account.displayId}

                        {account.ownerId && (
                          <div className={styles.emailSubText}>
                            {account.ownerId}
                          </div>
                        )}
                      </td>

                      <td>
                        <div className={styles.usernameText}>
                          {account.username}
                        </div>

                        <div className={styles.emailSubText}>
                          {account.email}
                        </div>
                      </td>

                      <td className={styles.ownerText}>
                        {account.owner}

                        <div className={styles.emailSubText}>
                          SĐT: {account.phone}
                        </div>

                        <div className={styles.emailSubText}>
                          {account.address}
                        </div>
                      </td>

                      <td>
                        <span className={`${styles.roleBadge} ${styles.roleCustomer}`}>
                          CUSTOMER
                        </span>
                      </td>

                      <td>
                        <span className={account.status === 'HOAT_DONG' ? styles.statusActive : styles.statusLocked}>
                          {getStatusText(account.status)}
                        </span>
                      </td>

                      <td>
                        <div className={styles.actionsGroup}>
                          <button
                            type="button"
                            className={styles.btnActionRow}
                            title="Cấu hình tài khoản"
                            onClick={() => handleOpenEditModal(account)}
                          >
                            <span className="material-symbols-outlined">key</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>
      )}

      {isAddModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div className={styles.headerTitleArea}>
                <div className={styles.headerTitleRow}>
                  <span
                    className="material-symbols-outlined"
                    style={{ color: '#d4af37' }}
                  >
                    person_add
                  </span>

                  <h3>CẤP MỚI TÀI KHOẢN</h3>
                </div>

                <p className={styles.emailSubText}>
                  Dùng chung bảng users. Khách hàng dùng role KHACH_HANG, nhân sự dùng role nghiệp vụ.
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

            <form className={styles.modalForm} onSubmit={handleSaveNewAccount}>
              <div className={styles.formRowThree}>
                <div className={styles.formGroup}>
                  <label>HỌ TÊN CHỦ TÀI KHOẢN (*)</label>

                  <input
                    type="text"
                    className={styles.inputControl}
                    value={addName}
                    onChange={(event) => setAddName(event.target.value)}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>EMAIL ĐĂNG NHẬP (*)</label>

                  <input
                    type="email"
                    className={styles.inputControl}
                    value={addEmail}
                    onChange={(event) => setAddEmail(event.target.value)}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>TRẠNG THÁI</label>

                  <select
                    className={styles.selectControlGreen}
                    value={addStatus}
                    onChange={(event) => setAddStatus(event.target.value)}
                  >
                    <option value="HOAT_DONG">Hoạt động</option>
                    <option value="KHOA">Khóa</option>
                  </select>
                </div>
              </div>

              <div className={styles.formRowThree}>
                <div className={styles.formGroup}>
                  <label>MẬT KHẨU (*)</label>

                  <div className={styles.passwordInputWrap}>
                    <input
                      type="text"
                      className={styles.inputControlWithBtn}
                      value={addPassword}
                      onChange={(event) => setAddPassword(event.target.value)}
                      required
                    />

                    <button
                      type="button"
                      className={styles.btnInlineGen}
                      onClick={() => generateRandomPassword('add')}
                    >
                      Ngẫu nhiên
                    </button>
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>SỐ ĐIỆN THOẠI</label>

                  <input
                    type="text"
                    className={styles.inputControl}
                    value={addPhone}
                    onChange={(event) => setAddPhone(event.target.value)}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>NHÓM QUYỀN (*)</label>

                  <select
                    className={styles.selectControl}
                    value={addRole}
                    onChange={(event) => setAddRole(event.target.value)}
                    required
                  >
                    <option value="ADMIN">SYSTEM ADMIN</option>
                    <option value="QUAN_LY">QUẢN LÝ</option>
                    <option value="LE_TAN">LỄ TÂN</option>
                    <option value="KE_TOAN">KẾ TOÁN</option>
                    <option value="KHACH_HANG">CUSTOMER</option>
                  </select>
                </div>
              </div>

              <div className={styles.formGroup} style={{ marginBottom: '1rem' }}>
                <label>ĐỊA CHỈ / GHI CHÚ CHỦ TÀI KHOẢN</label>

                <input
                  type="text"
                  className={styles.inputControl}
                  value={addAddress}
                  onChange={(event) => setAddAddress(event.target.value)}
                />
              </div>

              {addRole === 'KHACH_HANG' && (
                <div
                  style={{
                    marginBottom: '1rem',
                    padding: '12px',
                    borderRadius: '10px',
                    background: '#111827',
                    border: '1px solid #334155',
                    color: '#cbd5e1',
                    fontSize: '13px',
                    lineHeight: 1.6,
                  }}
                >
                  Lưu ý: tạo tài khoản khách hàng ở đây chỉ tạo tài khoản đăng nhập.
                  Hồ sơ khách hàng đầy đủ như CCCD, địa chỉ, hạng thành viên nên quản lý ở trang Quản lý khách hàng.
                </div>
              )}

              {addError && (
                <div
                  style={{
                    marginBottom: '1rem',
                    color: '#fecaca',
                    background: '#7f1d1d',
                    border: '1px solid #ef4444',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    fontWeight: 700,
                  }}
                >
                  {addError}
                </div>
              )}

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.btnCancel}
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={isCreating}
                >
                  HỦY
                </button>

                <button
                  type="submit"
                  className={styles.btnSave}
                  disabled={isCreating}
                >
                  {isCreating ? 'ĐANG TẠO...' : 'TẠO TÀI KHOẢN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingAccount && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div className={styles.headerTitleArea}>
                <div className={styles.headerTitleRow}>
                  <span
                    className="material-symbols-outlined"
                    style={{ color: '#d4af37' }}
                  >
                    manage_accounts
                  </span>

                  <h3>CẬP NHẬT TÀI KHOẢN</h3>
                </div>

                <p className={styles.emailSubText}>
                  {editingAccount.displayId} • {editingAccount.email}
                </p>
              </div>

              <button
                type="button"
                className={styles.btnCloseModal}
                onClick={() => setEditingAccount(null)}
              >
                ×
              </button>
            </div>

            <form className={styles.modalForm} onSubmit={handleUpdateAccount}>
              <div className={styles.formRowThree}>
                <div className={styles.formGroup}>
                  <label>EMAIL</label>

                  <input
                    type="text"
                    className={styles.inputControlDisabled}
                    value={editingAccount.username}
                    disabled
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>HỌ TÊN</label>

                  <input
                    type="text"
                    className={styles.inputControl}
                    value={editName}
                    onChange={(event) => setEditName(event.target.value)}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>TRẠNG THÁI</label>

                  <select
                    className={styles.selectControlGreen}
                    value={editStatus}
                    onChange={(event) => setEditStatus(event.target.value)}
                  >
                    <option value="HOAT_DONG">Hoạt động</option>
                    <option value="KHOA">Khóa</option>
                  </select>
                </div>
              </div>

              <div className={styles.formRowThree}>
                <div className={styles.formGroup}>
                  <label>ĐỔI MẬT KHẨU</label>

                  <div className={styles.passwordInputWrap}>
                    <input
                      type="text"
                      placeholder="Bỏ trống nếu giữ nguyên"
                      className={styles.inputControlWithBtn}
                      value={editPassword}
                      onChange={(event) => setEditPassword(event.target.value)}
                    />

                    <button
                      type="button"
                      className={styles.btnInlineGen}
                      onClick={() => generateRandomPassword('edit')}
                    >
                      Ngẫu nhiên
                    </button>
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>SỐ ĐIỆN THOẠI</label>

                  <input
                    type="text"
                    className={styles.inputControl}
                    value={editPhone}
                    onChange={(event) => setEditPhone(event.target.value)}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>PHÂN QUYỀN</label>

                  <select
                    className={styles.selectControl}
                    value={editRole}
                    onChange={(event) => setEditRole(event.target.value)}
                  >
                    <option value="ADMIN">SYSTEM ADMIN</option>
                    <option value="QUAN_LY">QUẢN LÝ</option>
                    <option value="LE_TAN">LỄ TÂN</option>
                    <option value="KE_TOAN">KẾ TOÁN</option>
                    <option value="KHACH_HANG">CUSTOMER</option>
                  </select>
                </div>
              </div>

              <div className={styles.formGroup} style={{ marginBottom: '1rem' }}>
                <label>ĐỊA CHỈ / GHI CHÚ</label>

                <input
                  type="text"
                  className={styles.inputControl}
                  value={editAddress}
                  onChange={(event) => setEditAddress(event.target.value)}
                />
              </div>

              {editError && (
                <div
                  style={{
                    marginBottom: '1rem',
                    color: '#fecaca',
                    background: '#7f1d1d',
                    border: '1px solid #ef4444',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    fontWeight: 700,
                  }}
                >
                  {editError}
                </div>
              )}

              <div className={styles.modalFooterRowEdit}>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '1rem' }}>
                  <button
                    type="button"
                    className={styles.btnCancel}
                    onClick={() => setEditingAccount(null)}
                    disabled={isUpdating}
                  >
                    HỦY
                  </button>

                  <button
                    type="submit"
                    className={styles.btnSave}
                    disabled={isUpdating}
                  >
                    {isUpdating ? 'ĐANG LƯU...' : 'LƯU THAY ĐỔI'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}