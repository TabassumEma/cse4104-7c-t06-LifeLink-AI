import { Link } from "react-router-dom";
import { Building2, Clock, MapPin } from "lucide-react";
import { BloodGroupBadge, StatusBadge, UrgencyBadge } from "../common/Badge.jsx";
import RequestProgress from "./RequestProgress.jsx";
import { formatDateTimeBD } from "../../utils/formatters.js";

export default function RequestCard({ request, to, showProgress = true, footer }) {
  const body = (
    <div className="bg-white border border-slate-200 rounded-xl p-4 hover:border-red-200 hover:shadow-sm transition">
      <div className="flex items-start gap-3">
        <BloodGroupBadge group={request.blood_group} size="lg" />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-ink truncate">{request.patient_name}</p>
            <UrgencyBadge urgency={request.urgency} />
            <StatusBadge status={request.status} />
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Building2 size={13} /> {request.hospital_name}
            </span>
            {request.hospital_district && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={13} /> {request.hospital_district}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock size={13} /> Needed by {formatDateTimeBD(request.needed_by)}
            </span>
          </div>
        </div>
      </div>
      {showProgress && (
        <RequestProgress committed={request.units_committed ?? 0} needed={request.units_needed} className="mt-3" />
      )}
      {footer && <div className="mt-3">{footer}</div>}
    </div>
  );
  return to ? (
    <Link to={to} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 rounded-xl">
      {body}
    </Link>
  ) : (
    body
  );
}
