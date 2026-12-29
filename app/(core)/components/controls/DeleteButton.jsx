// controls/DeleteButton.jsx
import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faTrash } from "@fortawesome/free-solid-svg-icons";
import useTranslation from "../../hooks/useTranslation.ts";
import useAuth from "../../hooks/useAuth.ts";
import { deleteCloudConfig } from "../../lib/community.ts";

export default function DeleteButton({ simulation, simId }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [deleted, setDeleted] = useState(false);

  const handleDelete = async () => {
    localStorage.removeItem(simulation);
    if (user && simId) await deleteCloudConfig(user.id, simId);
    setDeleted(true);
    setTimeout(() => setDeleted(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      className="ph-btn ph-btn--quiet ph-btn--danger"
    >
      <FontAwesomeIcon icon={deleted ? faCheck : faTrash} fixedWidth />
      <span aria-live="polite">
        {deleted ? t("Deleted") : t("Delete saved values")}
      </span>
    </button>
  );
}
