import styles from './About.module.css';

export default function About() {
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.content}>
          <span className={styles.subtitle}>Khám phá di sản</span>
          <h2 className={styles.title}>Tuyệt tác kiến trúc giữa lòng Hà Nội cổ kính</h2>
          <p className={styles.description}>
            Được xây dựng từ đầu thế kỷ 20, The Imperial Hanoi không chỉ là một điểm dừng chân, mà còn là một chứng nhân lịch sử. Với lối kiến trúc Đông Dương pha lẫn nét cổ điển Pháp, chúng tôi mang đến cho quý khách một không gian nghỉ dưỡng sang trọng, ấm cúng và đậm đà bản sắc văn hóa thủ đô.
          </p>
          <button className={styles.readMoreBtn}>Tìm hiểu thêm</button>
        </div>
        <div className={styles.imageWrapper}>
          {/* Dùng tạm ảnh mẫu từ Unsplash, sau này bạn có thể thay bằng ảnh thật */}
          <img 
            src="https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg?auto=compress&cs=tinysrgb&w=1000" 
            alt="Lobby The Imperial Hanoi" 
            className={styles.image} 
          />
        </div>
      </div>
    </section>
  );
}