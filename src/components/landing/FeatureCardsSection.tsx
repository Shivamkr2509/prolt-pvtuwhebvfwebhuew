import { motion, type Variants } from "framer-motion";
import { Zap, BarChart3, Eye, FileText, Headphones, Lock } from "lucide-react";

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } },
};

const cards = [
  {
    icon: Zap,
    heading: "Instant Calculations",
    content:
      "Upload your DISCOM and OA bills or enter ToD data manually to get instant savings insights. Prolt's AI engine analyzes your consumption patterns and recommends the most cost-efficient energy mix in seconds.",
  },
  {
    icon: BarChart3,
    heading: "Real-Time Analytics & Reports ",
    content:
      "Track your energy consumption, source mix (DISCOM vs OA), savings performance, and detailed billing insights through intelligent dashboards and automated reports. Prolt continuously analyzes trends to help you optimize procurement, improve decision-making, and reduce overall energy costs.",
  },
  {
    icon: Eye,
    heading: "Transparent Pricing",
    content:
      "See a complete breakdown of your energy charges, non-energy charges, and optimized cost projections. Prolt ensures full visibility into how your savings are calculated with clear analytics.",
  },
  {
    icon: FileText,
    heading: "Bill Comparison",
    content:
      "Compare your actual DISCOM bills with Prolt's optimized energy strategy side by side. Identify overspending and understand where you can save more.",
  },
  {
    icon: Headphones,
    heading: "24/7 Support",
    content:
      "From savings analysis to Open Access onboarding and smart meter installation, our experts guide you at every step of your energy optimization journey.",
  },
  {
    icon: Lock,
    heading: "Secure & Private",
    content:
      "Your DISCOM bills, OA reports, and consumption data are protected with enterprise-grade encryption and secure processing.",
  },
];

export function FeatureCardsSection() {
  return (
    <section className="py-10 bg-gradient-to-br from-secondary/5 via-background to-accent/5">
      <div className="container mx-auto px-6">
        <motion.div
          className="text-center mb-10"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          variants={fadeInUp}
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Choose Prolt</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Everything you need to optimize energy costs and maximize savings — in one platform.
          </p>
        </motion.div>

        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          variants={staggerContainer}
        >
          {cards.map(({ icon: Icon, heading, content }) => (
            <motion.div key={heading} variants={fadeInUp} className="h-full">
              <div className="h-full p-6 rounded-2xl bg-card/60 backdrop-blur-sm border border-border/40 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-secondary/10 hover:border-secondary/30">
                <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center mb-5">
                  <Icon className="w-5 h-5 text-secondary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{heading}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{content}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
