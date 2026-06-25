import { Card, CardContent } from "@/components/ui/card";

const TermsOfService = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Top Banner Section with geometric pattern overlay */}
      <div className="relative w-full bg-gradient-to-r from-primary/25 via-primary/20 to-primary/15 border-b border-border/40 overflow-hidden">
        {/* Abstract geometric energy-line pattern overlay */}
        <div className="absolute inset-0 opacity-20">
          <svg className="w-full h-full" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.3" />
                <stop offset="50%" stopColor="hsl(var(--primary))" stopOpacity="0.6" />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.3" />
              </linearGradient>
            </defs>
            {/* Horizontal energy lines */}
            <line x1="0" y1="40" x2="400" y2="40" stroke="url(#lineGradient)" strokeWidth="1" />
            <line x1="300" y1="60" x2="800" y2="60" stroke="url(#lineGradient)" strokeWidth="1.5" />
            <line x1="100" y1="80" x2="600" y2="80" stroke="url(#lineGradient)" strokeWidth="1" />
            <line x1="500" y1="100" x2="1100" y2="100" stroke="url(#lineGradient)" strokeWidth="2" />
            <line x1="200" y1="120" x2="900" y2="120" stroke="url(#lineGradient)" strokeWidth="1" />
            <line x1="600" y1="140" x2="1200" y2="140" stroke="url(#lineGradient)" strokeWidth="1.5" />
            <line x1="0" y1="160" x2="500" y2="160" stroke="url(#lineGradient)" strokeWidth="1" />
            {/* Diagonal energy lines */}
            <line x1="100" y1="0" x2="300" y2="200" stroke="url(#lineGradient)" strokeWidth="1" opacity="0.5" />
            <line x1="400" y1="0" x2="600" y2="200" stroke="url(#lineGradient)" strokeWidth="1" opacity="0.4" />
            <line x1="700" y1="0" x2="900" y2="200" stroke="url(#lineGradient)" strokeWidth="1" opacity="0.5" />
            <line x1="1000" y1="0" x2="1200" y2="200" stroke="url(#lineGradient)" strokeWidth="1" opacity="0.4" />
            {/* Geometric nodes */}
            <circle cx="200" cy="60" r="3" fill="hsl(var(--primary))" opacity="0.4" />
            <circle cx="500" cy="100" r="4" fill="hsl(var(--primary))" opacity="0.5" />
            <circle cx="800" cy="80" r="3" fill="hsl(var(--primary))" opacity="0.4" />
            <circle cx="1000" cy="120" r="4" fill="hsl(var(--primary))" opacity="0.5" />
          </svg>
        </div>
        
        <div className="container mx-auto px-4 py-16 md:py-20 relative z-10">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-center text-foreground">
            Terms of Service
          </h1>
        </div>
      </div>

      {/* Main Content Section with gradient background */}
      <div className="w-full bg-gradient-to-b from-background via-background to-primary/5">
        <div className="container mx-auto px-4 py-10 md:py-16 max-w-4xl">
          <Card className="bg-card/95 border-border/50 shadow-xl">
            <CardContent className="p-6 md:p-10 lg:p-12">
              {/* Bold intro line */}
              <p className="text-primary font-bold text-lg md:text-xl mb-8">
                Please read through these Terms carefully.
              </p>

              {/* Terms of Service content */}
              <div className="space-y-6 text-muted-foreground leading-relaxed text-sm md:text-base">
                <p>
                  Please read these Terms of Service carefully. By accessing or using the Prolt platform ("Website"), including its dashboards, analytics tools, energy monitoring services, and recommendation systems, you ("the User") agree to be bound by these Terms of Service. If you do not agree, you must not access or use the Website. Prolt provides digital tools and services for real-time energy monitoring, market insights, open access management, and energy cost optimization, and reserves the right to modify, suspend, or discontinue any service or feature at any time without prior notice.
                </p>

                <p>
                  To access certain services, you may be required to register an account. You agree to provide accurate, complete, and current information during registration and are responsible for maintaining the confidentiality of your account credentials. You accept full responsibility for all activities that occur under your account.
                </p>

                <p>
                  The data provided through Prolt services may originate from smart meters, DISCOM systems, energy exchanges, and third-party integrations. While Prolt strives to ensure accuracy and availability of data, it does not guarantee uninterrupted service or error-free data delivery, and Prolt shall not be liable for any losses arising from data unavailability, delays, or inaccuracies.
                </p>

                <p>
                  Prolt's analytics, forecasts, and savings recommendations are generated using automated models and historical data. These outputs are advisory in nature and do not guarantee actual financial or energy cost outcomes, and users must exercise independent judgment before making operational or commercial decisions.
                </p>

                <p>
                  You agree not to misuse the platform, attempt unauthorized access, interfere with system operations, or use Prolt services for any unlawful or prohibited activities. All intellectual property, software, algorithms, dashboards, designs, and content on the Website remain the exclusive property of Prolt and its licensors, and no rights are granted to you except for limited use of the services in accordance with these Terms.
                </p>

                <p>
                  Prolt may temporarily restrict or terminate access to services if the User violates these Terms, engages in suspicious activity, or fails to comply with applicable regulations.
                </p>

                <p>
                  Prolt shall not be liable for any direct, indirect, incidental, or consequential losses arising from the use of its services, including but not limited to business losses, trading losses, data loss, or service interruptions.
                </p>

                <p>
                  Prolt may suspend or terminate your account or service access at any time if these Terms are violated or if required by law. These Terms of Service shall be governed by and interpreted in accordance with the laws of India, and any disputes shall be subject to the jurisdiction of courts in India. Prolt may revise these Terms of Service periodically, and continued use of the platform signifies acceptance of updated Terms. For any queries regarding these Terms of Service, please contact{" "}
                  <a 
                    href="mailto:support@prolt.in" 
                    className="text-primary hover:text-primary/80 transition-colors underline"
                  >
                    support@prolt.in
                  </a>.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;
