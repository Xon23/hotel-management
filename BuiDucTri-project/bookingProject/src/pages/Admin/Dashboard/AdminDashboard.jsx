import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import styles from './AdminDashboard.module.css';
import AdminLayout from "../../../components/Admin/Layout/AdminLayout";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    revenue: 0,
    occupancyRate: 0,
    pendingInvoices: 0,
    serviceRequests: 0
  });

  const [recentTransactions, setRecentTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // ================= LOAD DASHBOARD =================
  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      navigate('/admin');
      return;
    }

    const fetchDashboardData = async () => {
      try {
        const headers = {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        };

        const [bookingsRes, roomsRes] = await Promise.all([
          fetch('http://localhost:8000/api/bookings', { headers }),
          fetch('http://localhost:8000/api/rooms', { headers })
        ]);

        let totalRevenue = 0;
        let pendingCount = 0;
        let occRate = 0;
        let transactions = [];

        // ================= BOOKINGS =================
        if (bookingsRes.ok) {
          const bookingsData = await bookingsRes.json();
          const bookings = bookingsData.data || [];

          bookings.forEach((bk) => {
            const status = bk?.thanhToan?.trangThaiThanhToan;
            const amount = bk?.thanhToan?.tongTienPhaiTra || 0;

            if (status === 'DA_THANH_TOAN') {
              totalRevenue += amount;
            }
            if (status === 'CHUA_THANH_TOAN') {
              pendingCount += 1;
            }
          });

          transactions = bookings.slice(0, 3).map((bk) => ({
            id: bk?.maBooking || 'N/A',
            desc: bk?.khachHangId?.hoTen || 'Khách lẻ',
            amount: bk?.thanhToan?.tongTienPhaiTra || 0,
            status: bk?.thanhToan?.trangThaiThanhToan === 'DA_THANH_TOAN' ? 'PAID' : 'PENDING',
            isIncome: bk?.thanhToan?.trangThaiThanhToan === 'DA_THANH_TOAN'
          }));
        }

        // ================= ROOMS =================
        if (roomsRes.ok) {
          const roomsData = await roomsRes.json();
          const rooms = roomsData.data || [];
          const totalRooms = rooms.length;

          const rentedRooms = rooms.filter(
            (r) => r?.trangThai === 'DANG_THUE'
          ).length;

          occRate = totalRooms > 0 ? (rentedRooms / totalRooms) * 100 : 0;
        }

        setStats({
          revenue: totalRevenue,
          occupancyRate: occRate,
          pendingInvoices: pendingCount,
          serviceRequests: 0
        });
        setRecentTransactions(transactions);

      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, [navigate]);

  // ================= FORMAT MONEY =================
  const formatMoneyShort = (amount) => {
    if (amount >= 1000000000) {
      return (amount / 1000000000).toFixed(2) + 'B';
    }
    if (amount >= 1000000) {
      return (amount / 1000000).toFixed(1) + 'M';
    }
    return amount.toLocaleString('vi-VN');
  };

  return (
    <AdminLayout activeItem="dashboard">
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Executive Dashboard</h1>
          <p className={styles.pageSubtitle}>Quản lý tổng quan Hoạt động và Tài chính.</p>
        </div>
        <button className={styles.exportBtn}>XUẤT BÁO CÁO</button>
      </div>

      {isLoading ? (
        <div style={{ padding: '2rem', textAlign: 'center' }}>
          Đang tải dữ liệu...
        </div>
      ) : (
        <>
          <div className={styles.kpiGrid}>
            <div className={styles.kpiCard}>
              <p className={styles.kpiLabel}>TỔNG DOANH THU</p>
              <h3 className={styles.kpiValue}>{formatMoneyShort(stats.revenue)} VND</h3>
            </div>
            <div className={styles.kpiCard}>
              <p className={styles.kpiLabel}>CÔNG SUẤT PHÒNG</p>
              <h3 className={styles.kpiValue}>{stats.occupancyRate.toFixed(1)}%</h3>
            </div>
            <div className={styles.kpiCard}>
              <p className={styles.kpiLabel}>HÓA ĐƠN CHỜ</p>
              <h3 className={styles.kpiValue}>{stats.pendingInvoices}</h3>
            </div>
            <div className={styles.kpiCard}>
              <p className={styles.kpiLabel}>YÊU CẦU DỊCH VỤ</p>
              <h3 className={styles.kpiValue}>0</h3>
            </div>
          </div>

          <div className={styles.transactionCard}>
            <h3 className={styles.cardTitle}>GIAO DỊCH GẦN NHẤT</h3>
            <div className={styles.transactionList}>
              {recentTransactions.length === 0 ? (
                <p>Chưa có giao dịch</p>
              ) : (
                recentTransactions.map((tx, index) => (
                  <div className={styles.transactionItem} key={index}>
                    <div>
                      <p className={styles.txName}>{tx.id}</p>
                      <p className={styles.txDesc}>{tx.desc}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p className={styles.txAmount}>{formatMoneyShort(tx.amount)}</p>
                      <p className={styles.txStatus}>{tx.status}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  );
}