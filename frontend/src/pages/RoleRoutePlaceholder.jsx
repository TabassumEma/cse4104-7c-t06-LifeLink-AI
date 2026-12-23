import { Link } from "react-router-dom";
import { Hammer } from "lucide-react";
import AppShell from "../components/layout/AppShell.jsx";
import Card from "../components/common/Card.jsx";
import Button from "../components/common/Button.jsx";
import { getDashboardPathByRole, useAuth } from "../context/AuthContext.jsx";

export default function RoleRoutePlaceholder({ title, description }) {
  const { user } = useAuth();

  return (
    <AppShell title={title} subtitle="Connected to shared AppShell and role guard">
      <Card className="max-w-xl mx-auto text-center py-10">
        <div className="mx-auto w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
          <Hammer size={22} />
        </div>
        <h2 className="mt-4 text-lg font-bold text-ink">{title}</h2>
        <p className="mt-1.5 text-sm text-slate-600">
          {description || "This screen is reserved for the next teammate module."}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link to={getDashboardPathByRole(user?.role)}>
            <Button variant="primary" size="sm">
              Back to Dashboard
            </Button>
          </Link>
          <Link to="/profile">
            <Button variant="secondary" size="sm">
              My Profile
            </Button>
          </Link>
        </div>
      </Card>
    </AppShell>
  );
}
