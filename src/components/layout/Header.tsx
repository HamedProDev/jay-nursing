import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Menu, X, Heart } from "lucide-react";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navLinks = [
    { label: "Home", href: "#", active: true },
    { label: "Courses", href: "#courses" },
    { label: "Community", href: "#community" },
    { label: "About", href: "#about" },
  ];

  return (
    <header className="bg-card shadow-card sticky top-0 z-50">
      <div className="container">
        <nav className="flex justify-between items-center py-5">
          {/* Logo */}
          <a href="#" className="flex items-center gap-2 text-2xl font-bold text-primary">
            <Heart className="w-8 h-8 text-primary-light" />
            <span>Jay Nursing</span>
          </a>

          {/* Desktop Navigation */}
          <ul className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  className={`font-medium transition-colors duration-300 hover:text-primary ${
                    link.active ? "text-primary font-semibold" : "text-foreground"
                  }`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          {/* Auth Buttons */}
          <div className="hidden md:flex items-center gap-4">
            <Button variant="outline">Login</Button>
            <Button>Sign Up</Button>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-primary p-2"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </nav>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden pb-5 animate-fade-in">
            <ul className="flex flex-col gap-4 mb-4">
              {navLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className={`block py-2 font-medium transition-colors duration-300 hover:text-primary ${
                      link.active ? "text-primary font-semibold" : "text-foreground"
                    }`}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-3">
              <Button variant="outline" className="w-full">Login</Button>
              <Button className="w-full">Sign Up</Button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
