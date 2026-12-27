import { Outlet } from "react-router-dom";
import NavbarCrossMark from "@/components/navbars/NavbarCrossMark";
import FooterGlowWordmark from "@/components/sections/footer/FooterGlowWordmark";

export default function Layout() {
  return (
    <div className="relative isolate min-h-svh flex flex-col bg-background text-foreground" data-button="default" data-card="glass" data-pattern="none">
      <header data-webild-section="Header">
        <NavbarCrossMark
          brand="$upplyYourDemand"
          navItems={[
            {
              name: "Home",
              href: "#home"
            },
            {
              name: "What's Inside",
              href: "#services"
            },
            {
              name: "Blueprint",
              href: "#pricing"
            },
            {
              name: "FAQ",
              href: "#faq"
            },
            {
              name: "Support",
              href: "#contact"
            }
          ]}
        />
      </header>
      <main className="flex-grow" data-button="default" data-card="glass" data-pattern="none">
        <Outlet />
      </main>
      <footer data-webild-section="Footer" data-section="footer">
        <FooterGlowWordmark
          brand="$upplyYourDemand"
          note="Master local reselling with the ultimate blueprint starting at $70 CAD. Results vary and earnings are not guaranteed."
          columns={[
            {
              title: "Blueprint",
              links: [
                {
                  text: "Get The Blueprint",
                  href: "https://payhip.com/b/PiYLk"
                },
                {
                  text: "What's Inside",
                  href: "#services"
                },
                {
                  text: "Pricing",
                  href: "#pricing"
                }
              ]
            },
            {
              title: "Navigation",
              links: [
                {
                  text: "Overview",
                  href: "#home"
                },
                {
                  text: "Blueprint Details",
                  href: "#shop"
                },
                {
                  text: "FAQ",
                  href: "#faq"
                }
              ]
            },
            {
              title: "Support",
              links: [
                {
                  text: "Personal Support",
                  href: "#contact"
                },
                {
                  text: "Terms of Service",
                  href: "#"
                }
              ]
            }
          ]}
          copyright="© 2026 $upplyYourDemand. Results vary and earnings are not guaranteed."
          wordmark={[
            "$UPPLY",
            "DEMAND"
          ]}
        />
      </footer>
    </div>
  );
}
