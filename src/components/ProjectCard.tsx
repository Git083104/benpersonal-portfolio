import styles from "@/styles/ProjectCard.module.css";

export default function ProjectCard({ project }: any) {
  return (
    <div className={styles.card}>
      <img src={project.image} alt={project.title} />
      <h3>{project.title}</h3>
      <p>{project.description}</p>
      <a href={project.link} target="_blank">View Project</a>
    </div>
  );
}
