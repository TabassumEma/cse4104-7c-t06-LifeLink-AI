import { Droplet } from "lucide-react";

// Setup check page – real screens are built in Week 07 from design/ui-screens
export default function App() {
  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md text-center">
        <div className="mx-auto w-12 h-12 rounded-lg bg-brand text-white flex items-center justify-center">
          <Droplet size={24} />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-ink">LifeLink AI</h1>
        <p className="mt-2 text-slate-600">Frontend setup is working. Screens are built in Week 07.</p>
      </div>
    </main>
  );
}
