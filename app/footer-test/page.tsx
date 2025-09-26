import { Footer } from "@/components/ui/footer-demo";
import TestimonialsDemo from "@/components/ui/testimonials-demo-simple";

export default function FooterTestPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-16">
        <h1 className="text-4xl font-bold text-center mb-8">Components Test Page</h1>
        <p className="text-lg text-center text-muted-foreground mb-16">
          This page demonstrates the footer and testimonials components with shadcn/ui.
        </p>

        <div className="h-96 flex items-center justify-center bg-muted/20 rounded-lg mb-8">
          <p className="text-lg text-muted-foreground">Sample content area</p>
        </div>
      </div>

      {/* Testimonials Section */}
      <TestimonialsDemo />

      <Footer />
    </div>
  );
}