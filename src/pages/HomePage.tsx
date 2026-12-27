import HeroGlassCube from "@/components/sections/hero/HeroGlassCube";
import GalleryGlassRail from "@/components/sections/gallery/GalleryGlassRail";
import TestimonialGlassQuotes from "@/components/sections/testimonial/TestimonialGlassQuotes";
import ContactGlassForm from "@/components/sections/contact/ContactGlassForm";
import ServicesGlassFacets from "@/components/sections/features/ServicesGlassFacets";
import PricingGlassColumns from "@/components/sections/pricing/PricingGlassColumns";
import FaqCrossAccordion from "@/components/sections/faq/FaqCrossAccordion";
import FacetGlowBackdrop from "@/components/kit/FacetGlowBackdrop";
import LoaderGlowRise from "@/components/loaders/LoaderGlowRise";
import { SHOPPING_BAG_SHAPE } from "@/components/kit/shoppingBagShape";

export default function HomePage() {
  return (
    <>
      <FacetGlowBackdrop

      />

      <LoaderGlowRise
        wordmark={[
          "$upplyYourDemand"
        ]}
        introDelay={1.3}
      />

      <div id="home" data-webild-section="HeroGlassCube" data-webild-section-id="HeroGlassCube-1" data-section="home">
        <HeroGlassCube
          titleLines={[
            {
              text: "From the 9-5"
            },
            {
              text: "to the 5-9."
            }
          ]}
          primaryButton={{
            text: "GET THE BLUEPRINT, $70",
            href: "https://payhip.com/b/PiYLk"
          }}
          tag="Local Reselling"
          statement="Learn to find, test and flip products locally."
          label="Reselling Blueprint"
          description="Learn to find, test and flip real products locally, starting small."
          shapeDef={SHOPPING_BAG_SHAPE}
          introDelay={1.3}
        />
      </div>

      <div id="shop" data-webild-section="GalleryGlassRail" data-webild-section-id="GalleryGlassRail-1" data-section="shop">
        <GalleryGlassRail
          variant="showcase"
          tag="Inbox Demand"
          title="This Can Be You."
          description="One listing, back-to-back buyer messages. Learn the exact local reselling process behind steady demand. Results vary."
          caption={
            <>
              This one product got me all these texts. Imagine all the other hitters.{" "}
              <strong className="font-black text-foreground">This can be you</strong>
            </>
          }
          items={[
            {
              title: "Buyer inquiries rolling in",
              meta: "8:28 AM",
              imageSrc: "https://storage.googleapis.com/webild/users/user_3N1qSyLOXzxsWj69X808jDeWpSI/uploaded-1798408308455-1ytaw1aj.png",
              imageAlt: "Marketplace inbox screenshot showing multiple buyer messages for a Coach Tabby 26 listing at 8:28 am"
            },
            {
              title: "Back-to-back messages",
              meta: "8:29 AM",
              imageSrc: "https://storage.googleapis.com/webild/users/user_3N1qSyLOXzxsWj69X808jDeWpSI/uploaded-1798408308452-prbi7sq1.png",
              imageAlt: "Marketplace inbox screenshot showing back-to-back buyer messages for a Coach Tabby 26 listing at 8:29 am"
            },
            {
              title: "Still coming through",
              meta: "8:31 AM",
              imageSrc: "https://storage.googleapis.com/webild/users/user_3N1qSyLOXzxsWj69X808jDeWpSI/uploaded-1798408308454-dfuuv8qr.png",
              imageAlt: "Marketplace inbox screenshot showing continued buyer messages for a Coach Tabby 26 listing at 8:31 am"
            }
          ]}
        />
      </div>

      <div id="testimonial" data-webild-section="TestimonialGlassQuotes" data-webild-section-id="TestimonialGlassQuotes-1" data-section="testimonial">
        <TestimonialGlassQuotes
          tag="Student Feedback"
          title="Real Feedback On The Blueprint"
          items={[
            {
              quote: "The supplier message templates saved me hours of drafting. I landed my first local deal within three days of reading the blueprint.",
              name: "Jessica Webb",
              role: "Local Reseller"
            },
            {
              quote: "Following the 30-day launch plan gave me a clear step-by-step structure. The local demand testing method prevented me from buying bad inventory.",
              name: "Caleb Price",
              role: "Beginner Reseller"
            },
            {
              quote: "The product research framework made it simple to spot profitable items in my city. Starting with just $70 CAD was the best decision.",
              name: "Katie Walsh",
              role: "Side Hustler"
            },
            {
              quote: "Having the safety checklist and listing tips gave me full confidence when meeting local buyers. The PDF guide is straightforward and practical.",
              name: "Callum Hayes",
              role: "Reselling Student"
            }
          ]}
        />
      </div>

      <div id="contact" data-webild-section="ContactGlassForm" data-webild-section-id="ContactGlassForm-1" data-section="contact">
        <ContactGlassForm
          title="You're Not Doing This Alone."
          notes={[
            {
              label: "01 · Inside the PDF",
              title: "Contact info included",
              description: "My contact info is on the PDF in case you get stuck or need any help."
            },
            {
              label: "02 · Direct Support",
              title: "Lifetime access directly to me",
              description: "Reach out anytime you have a question as you build your reselling side hustle."
            }
          ]}
          imageSrc="https://img.b2bpic.net/free-photo/books-imagination-still-life_23-2149082144.jpg"
          imageAlt="Books and imagination still life"
        />
      </div>

      <div id="services" data-webild-section="ServicesGlassFacets" data-webild-section-id="ServicesGlassFacets-1" data-section="services">
        <ServicesGlassFacets
          tag="What's Inside"
          title="Everything You Need to Get Started."
          description="A step-by-step framework to find, test, and flip products locally."
          items={[
            {
              title: "Product Research",
              description: "Proven methods to discover high-demand items in your local market.",
              imageSrc: "https://img.b2bpic.net/free-photo/office-table-background-with-coffee-cup-pencils-computer-keyboard-business-workplace-workspace-concept_93675-129427.jpg",
              imageAlt: "Office table background with coffee cup, pencils and computer keyboard. Business workplace or workspace concept.",
              href: "#pricing",
              linkText: "View module"
            },
            {
              title: "Demand Testing",
              description: "Verify real buyer interest before spending a single dollar on inventory.",
              imageSrc: "https://img.b2bpic.net/free-photo/close-up-view-agenda-hourglass_23-2148459702.jpg",
              imageAlt: "Close-up view of agenda and hourglass",
              href: "#pricing",
              linkText: "View module"
            },
            {
              title: "Supplier Scripts",
              description: "Professional message templates to negotiate prices and secure quality products.",
              imageSrc: "https://img.b2bpic.net/free-photo/books-imagination-still-life_23-2149082214.jpg",
              imageAlt: "Books and imagination still life",
              href: "#pricing",
              linkText: "View module"
            },
            {
              title: "Pricing & Launch",
              description: "Strategic pricing rules and a 30-day plan to secure your first profit.",
              imageSrc: "https://img.b2bpic.net/free-photo/stack-books-black-wooden-table_93675-135343.jpg",
              imageAlt: "Stack of books on black wooden table",
              href: "#pricing",
              linkText: "View module"
            }
          ]}
        />
      </div>

      <div id="pricing" data-webild-section="PricingGlassColumns" data-webild-section-id="PricingGlassColumns-1" data-section="pricing">
        <PricingGlassColumns
          tag="Investment"
          title="Your Next Move Starts Here."
          description="Unlock the full reselling blueprint for a one-time payment with lifetime access."
          items={[
            {
              title: "Digital Blueprint",
              price: "$70 CAD",
              period: "",
              description: "Master local reselling with our step-by-step digital guide.",
              features: [
                "Instant PDF access",
                "Yours to keep forever",
                "Personal help included",
                "Beginner-friendly roadmap"
              ],
              button: {
                text: "GET THE BLUEPRINT",
                href: "https://payhip.com/b/PiYLk"
              }
            }
          ]}
        />
      </div>

      <div id="faq" data-webild-section="FaqCrossAccordion" data-webild-section-id="FaqCrossAccordion-1" data-section="faq">
        <FaqCrossAccordion
          tag="Common Questions"
          title="Need More Info?"
          description="Clear answers to help you get started with confidence."
          items={[
            {
              title: "How do I get it?",
              description: "Payhip emails your download link after payment."
            },
            {
              title: "Is it physical?",
              description: "No, it's a digital PDF."
            },
            {
              title: "Is it beginner-friendly?",
              description: "Yes."
            },
            {
              title: "What support is included?",
              description: "Your purchase includes personal help directly from me if you get stuck along the way."
            },
            {
              title: "Is this a one-time payment?",
              description: "Yes, it is a one-time payment of $70 CAD with no subscription or hidden fees."
            }
          ]}
        />
      </div>
    </>
  );
}
