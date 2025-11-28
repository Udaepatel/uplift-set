import {
  Twitter,
  Linkedin,
  Facebook,
  Instagram,
} from "lucide-react";
import Link from "next/link";

const footerLinks = {
  "About Us": [
    { title: "Company", href: "#" },
    { title: "Team", href: "#" },
    { title: "Careers", href: "#" },
    { title: "Contact", href: "#" },
  ],
  Features: [
    { title: "SEO Tools", href: "#features" },
    { title: "Content Generation", href: "#features" },
    { title: "Analytics", href: "#features" },
    { title: "Integrations", href: "#features" },
  ],
  Legal: [
    { title: "Privacy Policy", href: "#" },
    { title: "Terms of Service", href: "#" },
    { title: "Cookie Policy", href: "#" },
    { title: "GDPR", href: "#" },
  ],
};

const socialLinks = [
  { icon: Twitter, href: "#" },
  { icon: Linkedin, href: "#" },
  { icon: Facebook, href: "#" },
  { icon: Instagram, href: "#" },
];

const Footer = () => {
  return (
    <footer className="w-full py-16 px-6 bg-dark-section text-white">
      <div className="max-w-6xl mx-auto">
        <div className="grid md:grid-cols-4 gap-8 mb-12">
          <div>
            <Link href={"/"} className="flex items-center gap-2 mb-4">
              <span className="text-xl font-bold tracking-tight">Uplift</span>
            </Link>
            <p className="text-gray-300 text-sm">
              Uplift helps you rank on Google, ChatGPT, and other search engines
              by automating your content creation and SEO.
            </p>
          </div>

          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h6 className="font-semibold mb-4">{category}</h6>
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link.title}>
                    <Link
                      href={link.href}
                      className="text-gray-300 hover:text-white text-sm transition-colors"
                    >
                      {link.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <span className="text-gray-300 text-sm text-center md:text-left">
            © 2024 Uplift. All rights reserved.
          </span>

          <div className="flex items-center gap-4">
            {socialLinks.map((social, index) => (
              <Link
                key={index}
                href={social.href}
                className="text-gray-300 hover:text-white transition-colors"
                target="_blank"
                rel="noopener noreferrer"
              >
                <social.icon className="h-5 w-5" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
