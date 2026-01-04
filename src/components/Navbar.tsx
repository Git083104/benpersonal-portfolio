import Link from "next/link";
import styles from "@/styles/Navbar.module.css";

export default function Navbar() {
  return (
    <nav className={styles.nav}>
      <h1>Your Name</h1>
      <div>
        <Link href="/">Home</Link>
        <Link href="/projects">Projects</Link>
        <a href="/resume.pdf" target="_blank">Resume</a>
      </div>
    </nav>
  );
}
