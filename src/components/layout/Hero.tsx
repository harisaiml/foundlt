import { motion } from "framer-motion";
import { ArrowRight, Search, ShieldCheck, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.2 },
  },
};

const itemVariant = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Subtle decorative background */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] bg-brand-500/10 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-15%] right-[-10%] w-[500px] h-[500px] bg-lost-500/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: "2s" }} />
        <div className="absolute top-[40%] left-[55%] w-[300px] h-[300px] bg-found-500/10 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: "4s" }} />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 sm:pt-32 sm:pb-32">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeUp as any}
          className="text-center"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold mb-6 border border-brand-100">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-600"></span>
            </span>
            Free to use · No account required
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-slate-900 sm:text-balance">
            Reunite lost items with{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-brand-900">
              the people who found them.
            </span>
          </h1>

          <p className="mt-6 text-lg text-slate-600 max-w-2xl mx-auto">
            FoundIt is a focused lost-and-found platform. Report an item you lost
            or an item you found, browse recent reports, and get AI-assisted
            possible-match suggestions — without exposing private contact
            details.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/create?type=lost">
              <button className="flex items-center justify-center gap-2 px-6 py-3 text-lg font-semibold bg-lost-600 text-white rounded-xl hover:bg-lost-700 shadow-lg hover:shadow-xl transition-all">
                I lost something <ArrowRight className="h-5 w-5" />
              </button>
            </Link>
            <Link to="/create?type=found">
              <button className="flex items-center justify-center gap-2 px-6 py-3 text-lg font-semibold bg-found-600 text-white rounded-xl hover:bg-found-700 shadow-lg hover:shadow-xl transition-all">
                I found something <ArrowRight className="h-5 w-5" />
              </button>
            </Link>
          </div>
        </motion.div>

        {/* How it works */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeUp as any}
          className="mt-20 border-t border-slate-200 pt-16"
        >
          <h2 className="text-center text-xl font-semibold text-slate-900 mb-10">How it works</h2>
          <motion.div className="grid md:grid-cols-3 gap-8" variants={staggerContainer as any} initial="hidden" animate="visible">
            {[
              {
                icon: <Search className="h-6 w-6" />,
                title: "Report an item",
                body: "Share what was lost or found, where, and when — plus an optional photo.",
              },
              {
                icon: <RefreshCw className="h-6 w-6" />,
                title: "Find possible matches",
                body: "AI compares lost and found reports and suggests likely matches with a confidence band.",
              },
              {
                icon: <ShieldCheck className="h-6 w-6" />,
                title: "Connect safely",
                body: "Request contact through the platform. Personal details stay private until both sides agree.",
              },
            ].map((step, idx) => (
              <motion.div
                key={step.title}
                variants={itemVariant as any}
                initial="hidden"
                animate="visible"
                custom={idx}
                className="p-6 rounded-xl border border-slate-100 bg-white/50 hover:bg-white transition-colors"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-brand-600 mb-4">
                  {step.icon}
                </div>
                <h3 className="text-sm font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm text-slate-500 leading-relaxed">{step.body}</p>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
