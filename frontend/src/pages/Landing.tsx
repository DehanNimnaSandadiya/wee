import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users2,
  Waves,
  Mic2,
} from 'lucide-react';

const features = [
  {
    icon: MessageSquare,
    title: 'Real-time Messaging',
    description:
      'Ultra-fast delivery, live presence, typing indicators, and read receipts that feel instant.',
  },
  {
    icon: Users2,
    title: 'Groups Reimagined',
    description:
      'Powerful admin tools, participant insights, and collaborative controls tailored for modern teams.',
  },
  {
    icon: Mic2,
    title: 'Voice Moments',
    description:
      'High-fidelity voice notes with waveform previews, gesture controls, and seamless playback.',
  },
  {
    icon: ShieldCheck,
    title: 'Enterprise Security',
    description:
      'End-to-end best practices with token rotation, encrypted storage, and role-aware access.',
  },
];

const stats = [
  { label: 'Delivery latency', value: '< 80ms' },
  { label: 'Users online', value: '2+' },
  { label: 'Global uptime', value: '99.98%' },
];

const gradients = [
  'from-indigo-500/30 via-sky-500/20 to-emerald-400/10',
  'from-purple-500/20 via-fuchsia-500/10 to-blue-400/20',
];

export default function Landing() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 text-white">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-10 h-96 w-96 rounded-full bg-gradient-to-r from-sky-500/20 to-cyan-400/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[32rem] w-[32rem] rounded-full bg-gradient-to-br from-violet-600/20 to-indigo-500/10 blur-[120px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(148,163,184,0.2),_transparent_50%)]" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
          <Link to="/" className="flex items-center gap-3 text-lg font-semibold tracking-tight">
            <div className="rounded-2xl bg-white/10 p-2 shadow-2xl shadow-cyan-500/30 backdrop-blur">
              <Waves className="h-5 w-5 text-cyan-300" />
            </div>
            Wee
          </Link>
          <nav className="hidden items-center gap-10 text-sm text-slate-300 md:flex">
            <a href="#product" className="transition hover:text-white">
              Product
            </a>
            <a href="#features" className="transition hover:text-white">
              Features
            </a>
            <a href="#security" className="transition hover:text-white">
              Security
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-slate-100 transition hover:border-white/40 hover:bg-white/5"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="group rounded-full bg-white/90 px-5 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-400/30 transition hover:bg-white"
            >
              Get started
            </Link>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-24 px-6 pb-24 pt-10">
          <section id="product" className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div className="space-y-6">
              <motion.p
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1 text-xs font-medium uppercase tracking-[0.2em] text-slate-200"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <Sparkles className="h-3 w-3 text-cyan-300" />
                Messaging reinvented
              </motion.p>
              <motion.h1
                className="text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
              >
                A premium messaging platform built for the way teams feel.
              </motion.h1>
              <motion.p
                className="text-lg text-slate-300 sm:text-xl"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                Wee blends WhatsApp-level intimacy with enterprise discipline. Real-time threads,
                voice notes, media, and presence harmonize inside one delightful glass workspace.
              </motion.p>
              <motion.div
                className="flex flex-wrap items-center gap-4"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
              >
                <Link
                  to="/register"
                  className="group inline-flex items-center gap-2 rounded-full bg-cyan-400/90 px-6 py-3 text-base font-semibold text-slate-900 shadow-lg shadow-cyan-500/40 transition hover:bg-cyan-300"
                >
                  Launch workspace
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-base font-semibold text-white transition hover:text-cyan-200"
                >
                  Explore the app
                </Link>
              </motion.div>
              <div className="grid grid-cols-3 gap-6 pt-8">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/5 bg-white/5 p-4 shadow-inner shadow-black/20 backdrop-blur"
                  >
                    <p className="text-2xl font-semibold text-white">{stat.value}</p>
                    <p className="text-xs uppercase tracking-wide text-slate-400">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <motion.div
              className="relative"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="absolute inset-0 -translate-x-6 translate-y-6 rounded-3xl bg-gradient-to-br from-sky-500/40 via-cyan-400/20 to-emerald-300/30 blur-[120px]" />
              <div className="relative rounded-[32px] border border-white/10 bg-gradient-to-br from-slate-900/80 to-slate-900/30 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-300">Live conversation</p>
                    <p className="text-lg font-semibold text-white">Design Sync • 5 participants</p>
                  </div>
                  <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-medium text-emerald-200">
                    Online
                  </span>
                </div>
                <div className="mt-6 space-y-4">
                  {['Neha', 'Evan', 'You'].map((name, index) => (
                    <div
                      key={name}
                      className={`flex gap-3 rounded-2xl border border-white/5 p-4 ${
                        index === 2 ? 'bg-white/10' : 'bg-white/5'
                      } backdrop-blur`}
                    >
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500" />
                      <div>
                        <p className="text-sm font-semibold">{name}</p>
                        <p className="text-slate-300">
                          {index === 0 && 'Moodboard concept uploaded — thoughts?'}
                          {index === 1 && 'Love the waveform experience. Rolling out to beta now.'}
                          {index === 2 && 'On it. Sending a quick voice loop in 2.'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-8 rounded-2xl border border-white/5 bg-slate-900/40 p-5 backdrop-blur">
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Voice note</p>
                  <div className="mt-3 flex items-center gap-4">
                    <div className="flex flex-1 items-center gap-2">
                      <div className="h-3 w-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 blur-[0.5px]" />
                      <div className="h-3 w-3 rounded-full bg-cyan-200" />
                    </div>
                    <span className="text-sm text-slate-300">01:18</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </section>

          <section id="features" className="space-y-10">
            <div className="flex flex-col gap-4">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-200/80">
                Precision toolkit
              </p>
              <h2 className="text-3xl font-semibold text-white sm:text-4xl">
                Crafted interactions across every touchpoint.
              </h2>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              {features.map((feature, index) => {
                const Gradient = gradients[index % gradients.length];
                const Icon = feature.icon;
                return (
                  <motion.div
                    key={feature.title}
                    className="group relative overflow-hidden rounded-3xl border border-white/5 bg-white/5 p-6 shadow-xl shadow-black/30 backdrop-blur-xl"
                    whileHover={{ y: -4 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  >
                    <div className={`absolute inset-0 bg-gradient-to-br ${Gradient} opacity-0 transition duration-500 group-hover:opacity-60`} />
                    <div className="relative flex flex-col gap-4">
                      <div className="w-fit rounded-2xl bg-white/10 p-3 text-cyan-100">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-xl font-semibold text-white">{feature.title}</h3>
                      <p className="text-base text-slate-200">{feature.description}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>

          <section
            id="security"
            className="overflow-hidden rounded-[40px] border border-white/5 bg-gradient-to-br from-slate-900/70 to-slate-900/30 p-10 shadow-2xl shadow-black/40 backdrop-blur-xl"
          >
            <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-4">
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-200/70">
                  Trust first
                </p>
                <h3 className="text-3xl font-semibold text-white">
                  Hardened infrastructure with human warmth.
                </h3>
                <p className="text-slate-300">
                  Multi-layer auth, audit trails, and privacy-first storage. Designed for teams that
                  need to move fast and keep it secure.
                </p>
              </div>
              <div className="grid flex-1 gap-4 md:grid-cols-3">
                {[
                  'Adaptive tokens',
                  'Audited storage',
                  'Advanced encryption',
                  'Scoped webhooks',
                  'Contextual MFA',
                  'Realtime anomaly alerts',
                ].map((item) => (
                  <div
                    key={item}
                    className="rounded-2xl border border-white/5 bg-white/5 px-4 py-3 text-sm font-medium text-slate-100 shadow-inner shadow-black/20 backdrop-blur"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>

        <footer className="mx-auto w-full max-w-6xl px-6 pb-12 text-sm text-slate-400">
          <div className="flex flex-col gap-4 border-t border-white/5 pt-6 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
            <p>© {new Date().getFullYear()} Wee. Built for human conversations.</p>
            <div className="flex justify-center gap-6 text-slate-500 sm:justify-start">
              <a href="#product" className="transition hover:text-white">
                Product
              </a>
              <a href="#features" className="transition hover:text-white">
                Features
              </a>
              <a href="#security" className="transition hover:text-white">
                Security
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}


