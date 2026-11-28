import { uploadUrl } from "../../services/api";

export default function Avatar({ name, image, size = "md" }) {
  const initial = name ? name.trim().charAt(0).toUpperCase() : "?";
  return (
    <span className={`avatar ${size === "lg" ? "avatar-lg" : ""}`} aria-hidden="true">
      {image ? <img src={uploadUrl(image)} alt="" /> : initial}
    </span>
  );
}
