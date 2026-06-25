import { motion } from 'framer-motion';
import { 
  TrendingUp, 
  Users, 
  Zap, 
  BarChart3, 
  ArrowRight,
  PieChart,
  TrendingDown
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6 } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15 }
  }
};

export function SolutionSection() {
  const navigate = useNavigate();

  return (
    <section id="why-prolt" className="py-8 bg-muted/30 scroll-mt-24">
      <div className="container mx-auto px-6">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={staggerContainer}
          className="max-w-5xl mx-auto"
        >
          {/* Single Unified Card */}
          <motion.div 
            variants={fadeInUp}
            className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-8 md:p-12"
          >
            {/* Header */}
            <motion.div 
              variants={fadeInUp}
              className="text-center mb-10"
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                What Prolt Does To <span className="text-secondary">Optimize Your Power</span>
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Unlock optimized energy procurement — reduce costs as a consumer or maximize portfolio profits as a trader.
              </p>
            </motion.div>

            {/* Two Columns: Consumer & Trader */}
            <div className="grid md:grid-cols-2 gap-8">
              {/* Consumer Features */}
              <motion.div
                variants={fadeInUp}
                className="bg-secondary/5 rounded-xl border border-secondary/20 p-6 hover:border-secondary/40 transition-colors"
              >
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-lg bg-secondary/20 flex items-center justify-center">
                    <Users className="w-5 h-5 text-secondary" />
                  </div>
                  <div>
                    <h4 className="font-semibold">For Consumers</h4>
                    <p className="text-sm text-muted-foreground">Industrial & Commercial Units</p>
                  </div>
                </div>
                
                <ul className="space-y-3 mb-6">
                  <li className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Zap className="w-4 h-4 text-secondary flex-shrink-0" />
                    <span>Great energy value for your business</span>
                  </li>
                  <li className="flex items-center gap-3 text-sm text-muted-foreground">
                    <PieChart className="w-4 h-4 text-secondary flex-shrink-0" />
                    <span>Prediction & real time load that accurately matches on OA</span>
                  </li>
                  <li className="flex items-center gap-3 text-sm text-muted-foreground">
                    <BarChart3 className="w-4 h-4 text-secondary flex-shrink-0" />
                    <span>Unmatched Customer Service</span>
                  </li>
                </ul>

                <button 
                  onClick={() => navigate('/login?tab=signup')}
                  className="w-full py-2.5 rounded-lg bg-secondary/10 text-secondary font-medium hover:bg-secondary/20 transition-colors flex items-center justify-center gap-2"
                >
                  Start Saving Today
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>

              {/* Trader Features */}
              <motion.div
                variants={fadeInUp}
                className="bg-slate-100 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 p-6 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
              >
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-lg bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-slate-700 dark:text-slate-300" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">For Traders</h4>
                    <p className="text-sm text-muted-foreground">Portfolio & Energy Managers</p>
                  </div>
                </div>
                
                <ul className="space-y-3 mb-6">
                  <li className="flex items-center gap-3 text-sm text-muted-foreground">
                    <TrendingUp className="w-4 h-4 text-slate-600 dark:text-slate-400 flex-shrink-0" />
                    <span>AI enabled auto bid placement</span>
                  </li>
                  <li className="flex items-center gap-3 text-sm text-muted-foreground">
                    <TrendingDown className="w-4 h-4 text-slate-600 dark:text-slate-400 flex-shrink-0" />
                    <span>Guaranteed "0" opportunity losses</span>
                  </li>
                  <li className="flex items-center gap-3 text-sm text-muted-foreground">
                    <BarChart3 className="w-4 h-4 text-slate-600 dark:text-slate-400 flex-shrink-0" />
                    <span>Increased trading & higher revenue</span>
                  </li>
                </ul>

                <button 
                  onClick={() => navigate('/login?tab=signup&role=trader')}
                  className="w-full py-2.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors flex items-center justify-center gap-2"
                >
                  Grow Your Portfolio
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
