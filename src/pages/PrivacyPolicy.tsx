import { Card, CardContent } from "@/components/ui/card";

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Banner Section */}
      <div className="w-full bg-gradient-to-r from-primary/20 via-primary/15 to-primary/10 border-b border-border/40">
        <div className="container mx-auto px-4 py-16 md:py-20">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-center text-foreground">
            Privacy Policy
          </h1>
        </div>
      </div>

      {/* Content Section */}
      <div className="container mx-auto px-4 py-10 md:py-16 max-w-4xl">
        <Card className="bg-card/80 border-border/50 shadow-lg">
          <CardContent className="p-6 md:p-10 lg:p-12">
            <h2 className="text-xl md:text-2xl font-bold text-foreground mb-6">
              Privacy Policy Statement:
            </h2>

            <div className="space-y-6 text-muted-foreground leading-relaxed text-sm md:text-base">
              <p>
                Prolt is committed to protecting the privacy and personal information of its users. This Privacy Policy outlines how Prolt collects, uses, stores, and safeguards information provided by users while accessing or using the Prolt website and application ("Platform").
              </p>

              <p>
                Users may access certain content on the Platform without providing personal information. However, when you choose to register on the Platform or use specific services, we may collect personal and organizational details including your name, company name, email address, phone number, factory address, meter details, billing information, and energy consumption data.
              </p>

              <p>
                Personal and operational information is collected through registration forms, onboarding processes, meter integrations, billing uploads, and platform interactions. This data is used to provide energy monitoring services, savings insights, market recommendations, billing analysis, alerts, and other platform features.
              </p>

              <p>
                Prolt does not sell, trade, or rent your personal or operational data to third parties. Information may be shared with trusted service partners, regulatory bodies, or energy exchanges only when required for providing platform services, regulatory compliance, or upon your explicit consent.
              </p>

              <p>
                We implement appropriate technical and organizational measures to protect your data against unauthorized access, alteration, disclosure, or destruction. All meter and consumption data retrieved through integrated systems are securely stored and processed.
              </p>

              <p>
                Third-party websites linked from the Prolt Platform may have their own privacy policies. Prolt is not responsible for the privacy practices of external websites, and users are encouraged to review those policies separately.
              </p>

              <p>
                Prolt may update this Privacy Policy from time to time to reflect changes in legal requirements, technology, or platform enhancements. Any updates will be posted on this page, and continued use of the Platform signifies acceptance of the updated policy.
              </p>

              <p>
                If you have questions or concerns regarding this Privacy Policy or your data, you may contact us through the support section available on the Platform.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
