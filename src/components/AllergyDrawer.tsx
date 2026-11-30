import { useState } from "react";
import { isAllergyRequirement, type Requirement } from "../types";
import { AllergyPicker, Modal } from "./shared";

export default function AllergyDrawer({
  applied,
  onApply,
  onClose,
}: {
  applied: Requirement[];
  onApply: (allergies: Requirement[]) => void;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState(() =>
    applied.filter(isAllergyRequirement),
  );

  return (
    <Modal
      title="Allergy filters"
      onClose={onClose}
      footer={
        <>
          <button
            className="text-button"
            disabled={!selected.length}
            onClick={() => setSelected([])}
          >
            Clear allergy filters
          </button>
          <button className="primary" onClick={() => onApply(selected)}>
            Apply allergy filters
          </button>
        </>
      }
    >
      <div className="allergy-filter-options">
        <AllergyPicker value={selected} onChange={setSelected} />
      </div>
    </Modal>
  );
}
