import { Link } from "react-router-dom";
import { CheckCircle2, Droplets } from "lucide-react";

export default function AuthSplitLayout({
  headline,
  subtitle,
  benefits = [],
  children,
}) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white">
      <section className="lg:w-[44%] bg-brand text-white p-8 sm:p-12 flex flex-col justify-between shrink-0">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-white text-brand flex items-center justify-center">
              <Droplets size={18} />
            </span>
            <span className="text-lg font-bold tracking-tight">LifeLink AI</span>
          </Link>

          <div className="mt-10 lg:mt-20 max-w-md">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{headline}</h1>
            <p className="mt-3 text-sm sm:text-base text-red-100 leading-relaxed">{subtitle}</p>

            {benefits.length > 0 && (
              <ul className="mt-8 space-y-3.5">
                {benefits.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-white/95">
                    <CheckCircle2 size={18} className="text-red-200 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <p className="mt-10 text-xs text-red-200">
          &ldquo;One donation can save up to three lives.&rdquo;
        </p>
      </section>

      <main className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-white">
        <div className="w-full max-w-xl">{children}</div>
      </main>
    </div>
  );
}
