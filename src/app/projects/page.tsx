import { projects } from "../../data/projects";
import ProjectCard from "../../components/ProjectCard";
import styles from "@/styles/Projects.module.css";

export default function ProjectsPage() {
  return (
    <section className={styles.container}>
      <h2>Projects</h2>
      {projects.map((p, i) => (
        <ProjectCard key={i} project={p} />
      ))}
    </section>
  );
}
