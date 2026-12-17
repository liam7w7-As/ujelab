import { Info } from "lucide-react";
import { districtDataMessage } from "../content/distritos";

export default function DistrictDataNotice({ names }: { names: string[] }) {
  if (!names.length) return null;
  return (
    <div className="district-data-notice" role="note">
      <Info size={23} aria-hidden="true" />
      <div>
        <strong>{names.join(" · ")} · Sin información recibida</strong>
        <p>{districtDataMessage}</p>
      </div>
    </div>
  );
}
