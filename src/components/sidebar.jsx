import {
  LayoutDashboard, FolderKanban, Image, Palette, PanelsTopLeft,
  Settings, ExternalLink, Sparkles, Shapes,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  getProfileSettings,
  getProfilePhotoBlob,
  PROFILE_UPDATED_EVENT,
} from "../utils/profileStorage";

const navigation = [
  { name: "Overview", path: "/admin", icon: LayoutDashboard },
  { name: "My Projects", path: "/admin/projects", icon: FolderKanban },
  { name: "Media Gallery", path: "/admin/media", icon: Image },
  { name: "Playground Manager", path: "/admin/playground", icon: Shapes },
  { name: "Design & Appearance", path: "/admin/appearance", icon: Palette },
  { name: "Pages & Sections", path: "/admin/pages", icon: PanelsTopLeft },
  { name: "Artfolio AI", path: "/admin/ai", icon: Sparkles, comingSoon: true },
  { name: "Settings", path: "/admin/settings", icon: Settings },
];

function Sidebar() {
  const [profile, setProfile] = useState(getProfileSettings);
  const [photoUrl, setPhotoUrl] = useState("");

  useEffect(() => {
    let active = true;
    let currentUrl = "";

    const refreshProfile = async () => {
      setProfile(getProfileSettings());
      try {
        const blob = await getProfilePhotoBlob();
        if (!active) return;
        if (currentUrl) URL.revokeObjectURL(currentUrl);
        currentUrl = blob ? URL.createObjectURL(blob) : "";
        setPhotoUrl(currentUrl);
      } catch (error) {
        console.error("Could not load sidebar profile photo:", error);
      }
    };

    refreshProfile();
    window.addEventListener(PROFILE_UPDATED_EVENT, refreshProfile);
    window.addEventListener("storage", refreshProfile);
    return () => {
      active = false;
      window.removeEventListener(PROFILE_UPDATED_EVENT, refreshProfile);
      window.removeEventListener("storage", refreshProfile);
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, []);

  const initials = (profile.fullName || "S")
    .split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">A</div>
        <span>Artfolio</span>
        <span className="brand-version">V2</span>
      </div>

      <div className="sidebar-section-label">WORKSPACE</div>

      <nav className="sidebar-navigation">
        {navigation.map((item) => {
          const Icon = item.icon;
          if (item.comingSoon) {
            return (
              <div key={item.path} className="nav-item nav-item-coming-soon" aria-disabled="true">
                <Icon size={18} strokeWidth={1.8} />
                <span className="nav-item-copy">
                  <span>{item.name}</span>
                  <small>Coming Soon</small>
                </span>
              </div>
            );
          }

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <a href="/" target="_blank" rel="noreferrer">
          <ExternalLink size={16} />
          View Live Portfolio
        </a>

        <div className="sidebar-user">
          <div className="user-avatar">
            {photoUrl ? <img src={photoUrl} alt="" /> : initials}
          </div>
          <div className="user-information">
            <strong>{profile.fullName}</strong>
            <span>{profile.professionalTitle}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
