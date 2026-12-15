import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";

export default function AdminDashboard() {
  const { profile } = useAuth();

  const sections = [
    {
      title: "Shows",
      description:
        "Add upcoming performances, update venue details, and manage ticket links.",
      path: "/admin/shows",
      category: "EVENTS",
    },
    {
      title: "Site Content",
      description:
        "Update website text, headings, images, and audio references.",
      path: "/admin/content",
      category: "WEBSITE",
    },
    {
      title: "Media Library",
      description: "Upload and organize images and audio files.",
      path: "/admin/media",
      category: "ASSETS",
    },
  ];

  return (
    <div>
      <section className="admin-welcome">
        <h2>
          Welcome back{profile?.display_name ? `, ${profile.display_name}` : ""}
          .
        </h2>
        <p>Manage content and updates for Letters website.</p>
      </section>

      <section className="admin-card-grid">
        {sections.map((section) => (
          <Link
            key={section.path}
            to={section.path}
            className="admin-overview-card"
          >
            <span>{section.category}</span>
            <h3>{section.title}</h3>
            <p>{section.description}</p>
            <span className="admin-card-arrow">→</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
