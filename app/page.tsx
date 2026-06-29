"use client";

import Link from "next/link";
import { motion,Variants } from "framer-motion";
import { ArrowRight, Target, Bot, Zap, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  // Fade-up animation variants
  const fadeUp: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
  };

  const staggerContainer: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 font-sans selection:bg-violet-500/30">
      {/* Navigation */}
      <nav className="container mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="w-7 h-7 text-violet-500" />
          <span className="text-xl font-bold tracking-tight">JobHunter</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-sm font-medium text-zinc-400 hover:text-white transition-colors">
            Sign In
          </Link>
          <Link href="/setup">
            <Button className="bg-violet-600 hover:bg-violet-700 text-white border-0">
              Get Started
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="container mx-auto px-6 pt-20 pb-32 flex flex-col items-center text-center">
        <motion.div 
          initial="hidden" 
          animate="visible" 
          variants={staggerContainer}
          className="max-w-4xl mx-auto flex flex-col items-center"
        >
          <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-sm text-zinc-300 mb-8">
            <span className="flex h-2 w-2 rounded-full bg-violet-500"></span>
            v2.0 Matching Algorithm Now Live
          </motion.div>

          <motion.h1 variants={fadeUp} className="text-5xl md:text-7xl font-bold tracking-tighter mb-6 leading-tight">
            Stop searching. <br className="hidden md:block" />
            Let the <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-violet-600">right jobs</span> find you.
          </motion.h1>

          <motion.p variants={fadeUp} className="text-lg md:text-xl text-zinc-400 max-w-2xl mb-10 leading-relaxed">
            Upload your resume, set your threshold, and let our AI continuously scan the market. Whether you&apos;re targeting backend roles in Bangalore, Noida, or remote opportunities worldwide, we only alert you when it&apos;s a high-probability match.
          </motion.p>

          <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            <Link href="/setup" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto h-14 px-8 bg-violet-600 hover:bg-violet-700 hover:scale-[1.02] text-white transition-all rounded-lg text-lg font-medium group border-0">
                Start Hunting
                <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link href="/how-it-works" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full sm:w-auto h-14 px-8 bg-transparent border-zinc-700 text-white hover:bg-zinc-900 transition-all rounded-lg text-lg font-medium">
                View Architecture
              </Button>
            </Link>
          </motion.div>
        </motion.div>

        {/* Feature Grid */}
        <motion.div 
          initial="hidden" 
          whileInView="visible" 
          viewport={{ once: true, margin: "-100px" }}
          variants={staggerContainer}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-32 max-w-5xl mx-auto w-full text-left"
        >
          {/* Feature 1 */}
          <motion.div variants={fadeUp} className="p-8 rounded-2xl bg-zinc-900/50 border border-zinc-800/50 hover:bg-zinc-900 transition-colors">
            <div className="w-12 h-12 bg-violet-600/20 rounded-xl flex items-center justify-center mb-6">
              <Bot className="w-6 h-6 text-violet-400" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">Contextual AI Matching</h3>
            <p className="text-zinc-400 leading-relaxed">
              We parse your resume&apos;s raw text to understand your actual tech stack and project depth, bypassing keyword-stuffed HR filters.
            </p>
          </motion.div>

          {/* Feature 2 */}
          <motion.div variants={fadeUp} className="p-8 rounded-2xl bg-zinc-900/50 border border-zinc-800/50 hover:bg-zinc-900 transition-colors">
            <div className="w-12 h-12 bg-violet-600/20 rounded-xl flex items-center justify-center mb-6">
              <Zap className="w-6 h-6 text-violet-400" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">Real-time Webhooks</h3>
            <p className="text-zinc-400 leading-relaxed">
              Our background workers poll job boards continuously. The second a high-scoring job drops, our API fires an alert straight to your inbox.
            </p>
          </motion.div>

          {/* Feature 3 */}
          <motion.div variants={fadeUp} className="p-8 rounded-2xl bg-zinc-900/50 border border-zinc-800/50 hover:bg-zinc-900 transition-colors">
            <div className="w-12 h-12 bg-violet-600/20 rounded-xl flex items-center justify-center mb-6">
              <ShieldCheck className="w-6 h-6 text-violet-400" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">Strict Thresholds</h3>
            <p className="text-zinc-400 leading-relaxed">
              You control the noise. Set your acceptance score from 50 to 90 to ensure you only get notified for roles that truly align with your goals.
            </p>
          </motion.div>
        </motion.div>
      </main>

      {/* Footer Minimal */}
      <footer className="border-t border-zinc-900 py-8 text-center">
        <p className="text-sm text-zinc-600">
          © {new Date().getFullYear()} JobHunter. Built for precise job matching.
        </p>
      </footer>
    </div>
  );
}