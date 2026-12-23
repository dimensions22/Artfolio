import { Eye, ChevronDown, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { useAuth } from "../auth/auth-context";
import {
  getProfileSettings,
  getProfilePhotoBlob,
  PROFILE_UPDATED_EVENT,
} from "../utils/profileStorage";

function Topbar() {
  const { signOut, user } = useAuth();
  const [profile, setProfile] = useState(getProfileSettings);
  const [photoUrl, setPhotoUrl] = useState("");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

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
        console.error("Could not load topbar profile photo:", error);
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
    <header className="topbar">
      <div className="topbar-breadcrumb">
        <span>Workspace</span>
        <span className="breadcrumb-divider">/</span>
        <strong>Overview</strong>
      </div>

      <div className="topbar-actions">
        <div className="portfolio-status">
          <span className="status-indicator"></span>
          Portfolio active
        </div>

        <Link to="/" className="topbar-button">
          <Eye size={16} />
          Preview Portfolio
        </Link>

        <div className="topbar-profile-wrap">
          <button
            className="topbar-profile"
            type="button"
            aria-label="Open profile menu"
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            onClick={() => setProfileMenuOpen((open) => !open)}
          >
            <div className="user-avatar">
              {photoUrl ? <img src={photoUrl} alt="" /> : initials}
            </div>
            <ChevronDown size={15} />
          </button>
          {profileMenuOpen && (
            <div className="topbar-profile-menu" role="menu">
              <div className="topbar-profile-menu-heading">
                <div className="topbar-profile-menu-avatar">
                  {photoUrl ? <img src={photoUrl} alt="" /> : initials}
                </div>
                <div className="topbar-profile-menu-identity">
                  <strong>{profile.fullName || "Your Profile"}</strong>
                  <span>{user?.email || "Workspace account"}</span>
                </div>
              </div>
              <Link to="/" role="menuitem" onClick={() => setProfileMenuOpen(false)}>
                <ExternalLink size={15} /> Live Portfolio
              </Link>
              <button type="button" className="topbar-profile-signout" role="menuitem" onClick={async () => { setProfileMenuOpen(false); await signOut(); }}>
                <LogOut size={15} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Topbar;
