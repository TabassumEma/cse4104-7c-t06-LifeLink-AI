import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  Droplets,
  UserPlus,
  CheckCircle2,
  Lock,
  Clock,
  FileText,
  HeartHandshake,
  ShieldCheck,
} from "lucide-react";
import { PublicNavbar } from "../../components/layout/Navbar.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import { AiBadge, BloodGroupBadge, UrgencyBadge } from "../../components/common/Badge.jsx";
import { BLOOD_GROUPS } from "../../utils/blood.js";
import { getPublicStats } from "../../services/publicService.js";

const SAMPLE_RANKED_DONORS = [
  {
    rank: 1,
    name: "Rahim K.",
    group: "B+",
    distance: "3.2 km",
    score: 92,
    reason: "Exact match, close by, responds to most requests.",
  },
  {
    rank: 2,
    name: "Sadia R.",
    group: "O+",
    distance: "1.1 km",
    score: 84,
    reason: "Closest donor; O+ is compatible with B+.",
  },
  {
    rank: 3,
    name: "Tanvir H.",
    group: "B+",
    distance: "6.8 km",
    score: 77,
    reason: "Exact match, verified, eligible for 40 days.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "1. Post a request",
    desc: "Fill the form or paste your message — AI fills it for you.",
    icon: FileText,
    tint: "bg-red-50 text-brand",
  },
  {
    step: "2. AI finds donors",
    desc: "Only eligible donors nearby, ranked by Gemini AI with a reason.",
    icon: Sparkles,
    tint: "bg-violet-50 text-ai",
  },
  {
    step: "3. Donors respond",
    desc: 'Donors tap "I\'m Going". The request closes when enough commit.',
    icon: HeartHandshake,
    tint: "bg-red-50 text-brand",
  },
];

const WHY_FEATURES = [
  {
    title: "AI donor matching",
    desc: "Ranks eligible donors by match, distance and reliability.",
    icon: Sparkles,
    tint: "bg-violet-50 text-ai",
  },
  {
    title: "Privacy first",
    desc: "Phone numbers are shared only after a donor accepts.",
    icon: Lock,
    tint: "bg-blue-50 text-info",
  },
  {
    title: "Automatic cooldown",
    desc: "Donors are hidden for 90 / 120 days and reminded later.",
    icon: Clock,
    tint: "bg-green-50 text-success",
  },
  {
    title: "Smart completion",
    desc: "No over-response — requests close when units are covered.",
    icon: CheckCircle2,
    tint: "bg-amber-50 text-warning",
  },
];

export default function LandingPage() {
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    let active = true;
    getPublicStats()
      .then((data) => {
        if (active) setStats(data);
      })
      .catch(() => {
        if (active) setStats(null);
      })
      .finally(() => {
        if (active) setLoadingStats(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const groupCounts = BLOOD_GROUPS.map((group) => {
    const found = stats?.blood_groups?.find((g) => g.blood_group === group);
    return {
      blood_group: group,
      eligible_donors: found ? Number(found.eligible_donors) : 0,
    };
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      {/* Hero */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <AiBadge label="AI-powered donor matching" />

            <h1 className="mt-4 text-3xl sm:text-[42px] lg:text-[46px] font-extrabold text-ink leading-[1.12] tracking-tight">
              Find the right blood donor{" "}
              <span className="text-brand">in minutes, not hours.</span>
            </h1>

            <p className="mt-4 text-base text-slate-600 max-w-xl leading-relaxed">
              LifeLink AI connects patients with eligible, nearby voluntary donors across
              Bangladesh — ranked by AI, with privacy protected.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/register?role=requester">
                <Button variant="primary" size="lg" leftIcon={<Droplets size={17} />}>
                  Request Blood
                </Button>
              </Link>
              <Link to="/register?role=donor">
                <Button variant="secondary" size="lg" leftIcon={<UserPlus size={17} />}>
                  Become a Donor
                </Button>
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-slate-400" /> Verified donors
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock size={15} className="text-slate-400" /> Phone shared only after accept
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={15} className="text-slate-400" /> Cooldown tracked
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <Card className="shadow-sm border-slate-200">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">
                    Sample Request · Khulna Medical College Hospital
                  </p>
                  <p className="text-sm font-bold text-ink mt-0.5">2 bags B+ needed tonight</p>
                </div>
                <UrgencyBadge urgency="critical" />
              </div>

              <div className="mt-3 rounded-lg bg-violet-50 border border-violet-200 px-3 py-2 flex items-center gap-2 text-xs font-semibold text-ai">
                <Sparkles size={14} />
                <span>Gemini AI ranked 8 eligible donors within 25 km</span>
              </div>

              <div className="mt-3 space-y-2.5">
                {SAMPLE_RANKED_DONORS.map((d) => (
                  <div
                    key={d.rank}
                    className="rounded-lg border border-slate-200 p-3 flex items-start justify-between gap-3 bg-white"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          d.rank === 1 ? "bg-brand text-white" : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {d.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-ink">{d.name}</span>
                          <BloodGroupBadge group={d.group} size="sm" />
                          <span className="text-xs text-slate-500">{d.distance}</span>
                        </div>
                        <p className="text-xs text-ai mt-1 flex items-center gap-1">
                          <Sparkles size={11} className="shrink-0" />
                          <span>{d.reason}</span>
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-ai shrink-0">{d.score}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Live Blood Availability */}
      <section id="availability" className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-bold text-ink">Available donors right now</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live count by blood group · no personal data shown
            </p>
          </div>
          <p className="text-xs font-semibold text-brand">
            {loadingStats
              ? "Loading live statistics..."
              : `${stats?.fulfilled_requests ?? 0} requests fulfilled`}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {groupCounts.map((item) => (
            <Card key={item.blood_group} padding="p-4" className="text-center">
              <BloodGroupBadge group={item.blood_group} />
              <p className="mt-3 text-2xl font-bold text-ink">
                {loadingStats ? "—" : item.eligible_donors}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">available</p>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <h2 className="text-lg font-bold text-ink mb-4">How it works</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step}>
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${item.tint}`}>
                  <Icon size={18} />
                </div>
                <h3 className="mt-3.5 text-[15px] font-bold text-ink">{item.step}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Why LifeLink AI */}
      <section id="why-donate" className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h2 className="text-lg font-bold text-ink mb-4">Why LifeLink AI</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WHY_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Card key={feat.title}>
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${feat.tint}`}>
                  <Icon size={18} />
                </div>
                <h3 className="mt-3.5 text-[15px] font-bold text-ink">{feat.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer id="about" className="mt-auto bg-ink text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-medium text-white">
            <Droplets size={14} className="text-brand" />
            <span>LifeLink AI · CSE4104-7C-T06 · NUBTK</span>
          </div>
          <p className="text-slate-400 text-center sm:text-right">
            AI supports recommendations only — final medical checks are done by hospital staff.
          </p>
        </div>
      </footer>
    </div>
  );
}
