"use client";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  Book,
  Compass,
  LayoutDashboard,
  Lock,
  Sparkles,
  UserCircle2Icon,
  WalletCards,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { useLoginPrompt } from "@/contexts/LoginPrompt";
import AddNewCourseDialog from "./AddNewCourseDialog";

const LearnOptions = [
  { title: "Dashboard", icon: LayoutDashboard, path: "/workspace" },
  {
    title: "My Learning",
    icon: Book,
    path: "/workspace/my-learning",
    loginReason: "My Learning keeps every course you've joined in one place.",
  },
  { title: "Explore Courses", icon: Compass, path: "/workspace/explore" },
];

const AccountOptions = [
  {
    title: "Billing",
    icon: WalletCards,
    path: "/workspace/billings",
    loginReason: "Billing belongs to an account.",
  },
  {
    title: "Profile",
    icon: UserCircle2Icon,
    path: "/workspace/profile",
    loginReason: "Your profile belongs to an account.",
  },
];

export function AppSidebar() {
  const path = usePathname();
  const { isLoaded, isSignedIn } = useUser();
  const { promptLogin } = useLoginPrompt();
  const isGuest = isLoaded && !isSignedIn;

  // "/workspace" prefixes every other route, so it only matches exactly.
  const isActive = (optionPath) =>
    optionPath === "/workspace" ? path === optionPath : path.startsWith(optionPath);

  const renderMenu = (options) => (
    <SidebarMenu>
      {options.map((option) => {
        const active = isActive(option.path);

        // Visitors see what an account adds, and are asked to log in for it.
        if (isGuest && option.loginReason) {
          return (
            <SidebarMenuItem key={option.path}>
              <SidebarMenuButton
                onClick={() =>
                  promptLogin({
                    title: `Log in to open ${option.title}`,
                    description: option.loginReason,
                    redirectUrl: option.path,
                  })
                }
              >
                <option.icon />
                <span>{option.title}</span>
                <Lock className="ml-auto text-muted-foreground" aria-label="Needs login" />
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        }

        return (
          <SidebarMenuItem key={option.path}>
            <SidebarMenuButton asChild isActive={active}>
              <Link href={option.path} aria-current={active ? "page" : undefined}>
                <option.icon />
                <span>{option.title}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );

  return (
    <Sidebar>
      <SidebarHeader className="px-4 py-3">
        <Link href="/" aria-label="PromptEdu home">
          <Image src="/logo.svg" alt="PromptEdu" width={130} height={40} priority />
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <AddNewCourseDialog>
            <Button className="w-full">
              <Sparkles aria-hidden />
              Create New Course
            </Button>
          </AddNewCourseDialog>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Learn</SidebarGroupLabel>
          <SidebarGroupContent>{renderMenu(LearnOptions)}</SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Account</SidebarGroupLabel>
          <SidebarGroupContent>{renderMenu(AccountOptions)}</SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter />
    </Sidebar>
  );
}
