import { Menu } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { currentUser } from "@clerk/nextjs/server";
import Link from "next/link";
import ClientClerkButtons from "./ClerkClientButton";

interface MenuItem {
  title: string;
  url: string;
  description?: string;
  icon?: React.ReactNode;
  items?: MenuItem[];
}

interface Navbar1Props {
  logo?: {
    url: string;
    src: string;
    alt: string;
    title: string;
  };
  menu?: MenuItem[];
  authOptions?: {
    login: {
      title: string;
      url: string;
    };
    signup: {
      title: string;
      url: string;
    };
  };
}

const Navbar = async ({
  logo = {
    url: "/",
    src: "https://deifkwefumgah.cloudfront.net/shadcnblocks/block/logos/shadcnblockscom-icon.svg",
    alt: "logo",
    title: "Uplift",
  },
  menu = [
    { title: "About", url: "#about" },
    {
      title: "How it works",
      url: "#how-it-works",
    },
    {
      title: "Testimonials",
      url: "#testimonials",
    },
    {
      title: "Pricing",
      url: "#pricing",
    },
    {
      title: "Blog",
      url: "#blog",
    },
  ],
  authOptions = {
    login: { title: "Login", url: "/sign-in" },
    signup: { title: "Sign Up", url: "/sign-up" },
  },
}: Navbar1Props) => {
  const session = await currentUser();
  return (
    <section className="py-4 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Desktop Menu */}
        <nav className="hidden lg:grid grid-cols-3 items-center">
          {/* Left - Logo */}
          <div className="flex items-center">
            <Link href={logo.url} className="flex items-center gap-2">
              <div className="w-5 h-5 bg-gradient-to-r from-[#8B5CF6] to-[#FF8C42] transform rotate-45 rounded-sm shadow-sm"></div>
              <span className="text-xl font-bold tracking-tight text-[#1A1A2E]">
                {logo.title}
              </span>
            </Link>
          </div>
          
          {/* Center - Navigation Links */}
          <div className="flex items-center justify-center">
            <NavigationMenu>
              <NavigationMenuList className="gap-2">
                {menu.map((item) => renderMenuItem(item))}
              </NavigationMenuList>
            </NavigationMenu>
          </div>
          
          {/* Right - Auth Buttons */}
          <div className="flex items-center justify-end gap-6">
            {session?.id ? (
              <Button variant="outline" asChild>
                <Link href="/dashboard/home">Dashboard</Link>
              </Button>
            ) : (
              <>
                <Link
                  href={authOptions.login.url}
                  className="text-sm font-medium text-[#1A1A2E] hover:text-[#6B7280] transition-colors"
                >
                  {authOptions.login.title}
                </Link>
                <Button 
                  variant="gradient" 
                  size="default"
                  className="rounded-full shadow-lg px-6" 
                  asChild
                >
                  <Link href={authOptions.signup.url}>{authOptions.signup.title}</Link>
                </Button>
              </>
            )}
          </div>
        </nav>

        {/* Mobile Menu */}
        <div className="block lg:hidden">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <Link href={logo.url} className="flex items-center gap-2">
              <div className="w-5 h-5 bg-gradient-to-r from-[#8B5CF6] to-[#FF8C42] transform rotate-45 rounded-sm shadow-sm"></div>
              <span className="text-xl font-bold tracking-tight text-[#1A1A2E]">
                {logo.title}
              </span>
            </Link>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon">
                  <Menu className="size-4" />
                </Button>
              </SheetTrigger>
              <SheetContent className="overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>
                    <Link href={logo.url} className="flex items-center gap-2">
                      <div className="w-5 h-5 bg-gradient-to-r from-[#8B5CF6] to-[#FF8C42] transform rotate-45 rounded-sm shadow-sm"></div>
                      <span className="text-xl font-bold tracking-tight text-[#1A1A2E]">
                        {logo.title}
                      </span>
                    </Link>
                  </SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-6 p-4">
                  <Accordion
                    type="single"
                    collapsible
                    className="flex w-full flex-col gap-4"
                  >
                    {menu.map((item) => renderMobileMenuItem(item))}
                  </Accordion>

                  <div className="flex flex-col gap-3">
                    {session?.id ? (
                      <Button asChild variant="outline">
                        <Link href={"/dashboard"}>Dashboard</Link>
                      </Button>
                    ) : (
                      <>
                        <Link
                          href={authOptions.login.url}
                          className="text-sm font-medium text-[#1A1A2E] hover:text-[#6B7280] transition-colors"
                        >
                          {authOptions.login.title}
                        </Link>
                        <Button asChild variant="gradient" className="rounded-full shadow-lg">
                          <Link href={authOptions.signup.url}>
                            {authOptions.signup.title}
                          </Link>
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </section>
  );
};

const renderMenuItem = (item: MenuItem) => {
  if (item.items) {
    return (
      <NavigationMenuItem key={item.title}>
        <NavigationMenuTrigger>{item.title}</NavigationMenuTrigger>
        <NavigationMenuContent className="bg-popover text-popover-foreground">
          {item.items.map((subItem) => (
            <NavigationMenuLink
              asChild
              key={subItem.title}
              className="w-80 yoyo"
            >
              <SubMenuLink item={subItem} />
            </NavigationMenuLink>
          ))}
        </NavigationMenuContent>
      </NavigationMenuItem>
    );
  }

  return (
    <NavigationMenuItem key={item.title}>
      <NavigationMenuLink
        href={item.url}
        className="bg-transparent hover:bg-transparent hover:text-[#6B7280] group inline-flex h-10 w-max items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors text-[#1A1A2E]"
      >
        {item.title}
      </NavigationMenuLink>
    </NavigationMenuItem>
  );
};

const renderMobileMenuItem = (item: MenuItem) => {
  if (item.items) {
    return (
      <AccordionItem key={item.title} value={item.title} className="border-b-0">
        <AccordionTrigger className="text-md py-0 font-semibold hover:no-underline">
          {item.title}
        </AccordionTrigger>
        <AccordionContent className="mt-2">
          {item.items.map((subItem) => (
            <SubMenuLink key={subItem.title} item={subItem} />
          ))}
        </AccordionContent>
      </AccordionItem>
    );
  }

  return (
    <a key={item.title} href={item.url} className="text-md font-semibold">
      {item.title}
    </a>
  );
};

const SubMenuLink = ({ item }: { item: MenuItem }) => {
  return (
    <a
      className="hover:bg-muted hover:text-accent-foreground flex min-w-80 select-none flex-row gap-4 rounded-md p-3 leading-none no-underline outline-none transition-colors"
      href={item.url}
    >
      <div className="text-foreground">{item.icon}</div>
      <div>
        <div className="text-sm font-semibold">{item.title}</div>
        {item.description && (
          <p className="text-muted-foreground text-sm leading-snug">
            {item.description}
          </p>
        )}
      </div>
    </a>
  );
};

export { Navbar };
