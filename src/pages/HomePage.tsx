import HeroGlassCube from "@/components/sections/hero/HeroGlassCube";
import GalleryGlassRail from "@/components/sections/gallery/GalleryGlassRail";
import TestimonialGlassQuotes from "@/components/sections/testimonial/TestimonialGlassQuotes";
import ContactGlassForm from "@/components/sections/contact/ContactGlassForm";
import ServicesGlassFacets from "@/components/sections/features/ServicesGlassFacets";
import PricingGlassColumns from "@/components/sections/pricing/PricingGlassColumns";
import FaqCrossAccordion from "@/components/sections/faq/FaqCrossAccordion";
import FacetGlowBackdrop from "@/components/kit/FacetGlowBackdrop";
import LoaderGlowRise from "@/components/loaders/LoaderGlowRise";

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
          shape="cube"
          introDelay={1.3}
        />
      </div>

      <div id="shop" data-webild-section="GalleryGlassRail" data-webild-section-id="GalleryGlassRail-1" data-section="shop">
        <GalleryGlassRail
          tag="The Blueprint"
          title="Master Local Reselling Step By Step"
          description="Unpack the exact framework to find, test, and flip products locally starting with a one-time $70 CAD investment."
          items={[
            {
              title: "Product Research Method",
              meta: "Module 01",
              imageSrc: "https://img.b2bpic.net/free-photo/top-view-school-supplies-dark-surface_179666-46983.jpg",
              imageAlt: "Top view of school supplies on dark surface",
              href: "https://payhip.com/b/PiYLk"
            },
            {
              title: "Demand Testing System",
              meta: "Module 02",
              imageSrc: "https://img.b2bpic.net/free-photo/high-angle-bullet-journal-keyboard_23-2149740042.jpg",
              imageAlt: "High angle bullet journal and keyboard",
              href: "https://payhip.com/b/PiYLk"
            },
            {
              title: "Supplier Message Scripts",
              meta: "Module 03",
              imageSrc: "https://img.b2bpic.net/free-photo/bible-laptop-online-bible-study-concept-religion-concept_169016-66743.jpg",
              imageAlt: "Bible and laptop Online Bible study concept Religion concept",
              href: "https://payhip.com/b/PiYLk"
            },
            {
              title: "Listing & Pricing Guide",
              meta: "Module 04",
              imageSrc: "https://img.b2bpic.net/free-photo/physical-paper-book-background-closeup_58702-6782.jpg",
              imageAlt: "Physical paper book over background closeup",
              href: "https://payhip.com/b/PiYLk"
            },
            {
              title: "Local Safety Checklist",
              meta: "Module 05",
              imageSrc: "https://img.b2bpic.net/free-photo/books-stack-with-copy-space_23-2148898280.jpg",
              imageAlt: "stack of old books",
              href: "https://payhip.com/b/PiYLk"
            },
            {
              title: "30-Day Launch Roadmap",
              meta: "Module 06",
              imageSrc: "https://img.b2bpic.net/free-photo/marker-pens-near-notebook-with-sticky-note_23-2147846322.jpg",
              imageAlt: "Marker pens near notebook with sticky note",
              href: "https://payhip.com/b/PiYLk"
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
              role: "Local Reseller",
              imageSrc: "https://img.b2bpic.net/free-photo/smiling-young-woman-denim-jacket-sitting-living-room-sofa_1308-189086.jpg",
              imageAlt: "Smiling young woman in denim jacket sitting on a living room sofa"
            },
            {
              quote: "Following the 30-day launch plan gave me a clear step-by-step structure. The local demand testing method prevented me from buying bad inventory.",
              name: "Caleb Price",
              role: "Beginner Reseller",
              imageSrc: "https://img.b2bpic.net/free-photo/arab-man-with-beard-standing-bricks-wall-background-with-happy-cool-smile-face-lucky-person_839833-31933.jpg",
              imageAlt: "Arab man with beard standing over bricks wall background with a happy and cool smile on face lucky person"
            },
            {
              quote: "The product research framework made it simple to spot profitable items in my city. Starting with just $70 CAD was the best decision.",
              name: "Katie Walsh",
              role: "Side Hustler",
              imageSrc: "https://img.b2bpic.net/free-photo/pretty-smiling-redhead-female-student-girl-leaning-bookshelf_197531-22952.jpg",
              imageAlt: "Pretty smiling redhead female student, girl leaning on a bookshelf."
            },
            {
              quote: "Having the safety checklist and listing tips gave me full confidence when meeting local buyers. The PDF guide is straightforward and practical.",
              name: "Callum Hayes",
              role: "Reselling Student",
              imageSrc: "https://img.b2bpic.net/free-photo/man-standing-smiling_1187-3162.jpg",
              imageAlt: "Man standing smiling"
            }
          ]}
        />
      </div>

      <div id="contact" data-webild-section="ContactGlassForm" data-webild-section-id="ContactGlassForm-1" data-section="contact">
        <ContactGlassForm
          title="You're Not Doing This Alone."
          fields={[
            {
              name: "name",
              label: "Your Name",
              type: "text",
              placeholder: "Enter your full name"
            },
            {
              name: "email",
              label: "Email Address",
              type: "email",
              placeholder: "hello@example.com"
            },
            {
              name: "message",
              label: "Your Question",
              type: "textarea",
              placeholder: "Ask me anything about reselling"
            }
          ]}
          buttonText="Get Personal Help"
          successText="Message sent! I will reply to your reselling question within 24 hours."
          imageSrc="https://img.b2bpic.net/free-photo/books-imagination-still-life_23-2149082144.jpg"
          imageAlt="Books and imagination still life"
          sendingText="Sending message..."
          errorText="Could not send message. Please try again."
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
