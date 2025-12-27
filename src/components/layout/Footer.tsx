import { Heart, Mail, Phone, MapPin } from "lucide-react";
import { Stethoscope } from 'lucide-react';

const App = () => {
  return (
    <Stethoscope />
  );
};



const Footer = () => {
  const footerLinks = {
    quickLinks: [
      { label: "Home", href: "#" },
      { label: "Courses", href: "#courses" },
      { label: "Community", href: "#community" },
      { label: "About Us", href: "#about" },
    ],
    resources: [
      { label: "Study Guides", href: "#" },
      { label: "Practice Tests", href: "#" },
      { label: "Career Resources", href: "#" },
      { label: "FAQ", href: "#" },
    ],
    legal: [
      { label: "Privacy Policy", href: "#" },
      { label: "Terms of Service", href: "#" },
      { label: "Cookie Policy", href: "#" },
    ],
  };

  return (
    <footer className="bg-primary-dark text-primary-foreground pt-16 pb-8 mt-10">
      <div className="container">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-10">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 text-2xl font-bold mb-4">
              <Stethoscope className="w-7 h-7" />
              <span>Jay Nursing</span>
            </div>
            <p className="text-secondary opacity-90 mb-6">
              Empowering future nurses with quality education and a supportive community.
            </p>
            <div className="flex flex-col gap-3 text-secondary">
              <a href="mailto:hamedhussein001@gmail.com" className="flex items-center gap-2 hover:text-primary-foreground transition-colors" >
                <Mail className="w-4 h-4" />
                hamedhussein001@gmail.com
              </a>
              <a href="tel:+1234567890" className="flex items-center gap-2 hover:text-primary-foreground transition-colors">
                <Phone className="w-4 h-4" />
                (250) 795 203 726
              </a>
              <span className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Kigli,Gasabo
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-lg font-semibold mb-5">Quick Links</h4>
            <ul className="space-y-3">
              {footerLinks.quickLinks.map((link) => (
                <li key={link.label}>
                  <a href={link.href} className="text-secondary hover:text-primary-foreground transition-colors">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="text-lg font-semibold mb-5">Resources</h4>
            <ul className="space-y-3">
              {footerLinks.resources.map((link) => (
                <li key={link.label}>
                  <a href={link.href} className="text-secondary hover:text-primary-foreground transition-colors">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-lg font-semibold mb-5">Legal</h4>
            <ul className="space-y-3">
              {footerLinks.legal.map((link) => (
                <li key={link.label}>
                  <a href={link.href} className="text-secondary hover:text-primary-foreground transition-colors">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-primary-foreground/10 pt-8 text-center text-secondary">
          <p>&copy; {new Date().getFullYear()} Jay Nursing. by <a href="https://hahupro.vercel.app" style={{textDecoration:'underline'}} target="_blank">Hamed Hussein</a></p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
