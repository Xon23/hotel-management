import styles from './Hero.module.css';

export default function Hero() {
  return (
    <section className={styles.heroContainer}>
      <img 
        alt="The Imperial Hanoi Hotel" 
        className={styles.heroImage} 
        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDwU9nZqMcks8Ea2RMYiXeIcuG6Byc_lUn_O5nDJAmSo3P2a4bbey4sAujMynDerMKz3acKAEAxSWb2MB6dRePcs7emLEkLIWJuGtw0kzWjnMIATP4P4iHmNQMq8wfx-trJIRZ_CUGKsSxrUbCvpJ9XIPiGFsdAXyDYSMTDTG3p1lGEm0WHBJIjcY5up2NDssNZtJYVWkRpFEfC3LD4PHgwLsJo09kYwjUr2PFOVd1B8qsf2QZRyG3E_j2cYm2i43QwLn-UgArBiN0"
      />
      <div className={styles.overlay}>
        <h1 className={styles.title}>THE IMPERIAL HANOI HOTEL</h1>
        <p className={styles.subtitle}>Số 45 Hàng Bạc, Hoàn Kiếm, Hà Nội</p>
      </div>
    </section>
  );
}