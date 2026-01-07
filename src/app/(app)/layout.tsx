'use client';
import { Home, Users, Contact, CalendarIcon, Smile, FileText, Pencil, History, Settings2, LogOut, PanelLeft, Church, Loader2 } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarTrigger,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
} from "@/components/ui/sidebar";
import { useAuth, useUser } from "@/firebase";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <div className="bg-primary p-2 rounded-lg">
        <Church className="h-6 w-6 text-primary-foreground" />
      </div>
      <div>
        <h1 className="text-lg font-bold text-foreground">COP SMS</h1>
        <p className="text-xs text-muted-foreground">Anaji English Assembly</p>
      </div>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [isUserLoading, user, router]);

  const handleLogout = () => {
    auth.signOut();
    router.push('/login');
  };

  const userInitial = user?.displayName?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'A';
  
  const navItems = [
    { href: "/dashboard", icon: <Home />, label: "Dashboard" },
    { href: "/dashboard/groups", icon: <Users />, label: "Groups" },
    { href: "/dashboard/members", icon: <Contact />, label: "Members" },
    { href: "/dashboard/attendance", icon: <CalendarIcon />, label: "Attendance" },
    { href: "/dashboard/birthday", icon: <Smile />, label: "Birthday" },
    { href: "/dashboard/templates", icon: <FileText />, label: "Templates" },
    { href: "/dashboard/compose", icon: <Pencil />, label: "Compose" },
    { href: "/dashboard/history", icon: <History />, label: "History" },
    { href: "/dashboard/settings", icon: <Settings2 />, label: "Settings" },
  ];

  if (isUserLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-16 w-16 animate-spin" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" className="bg-sidebar">
        <SidebarHeader>
          <div className="p-2">
             <Logo />
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton asChild isActive={pathname === item.href}>
                  <Link href={item.href}>
                    {item.icon}
                    {item.label}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          {/* Footer content can be added here if needed */}
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-16 items-center gap-4 border-b bg-background px-4 lg:px-6">
          <SidebarTrigger className="md:hidden" />
          <div className="flex w-full justify-between items-center">
            <div>
              <h1 className="text-lg font-semibold">Church Of Pentecost</h1>
              <p className="text-sm text-muted-foreground">Anaji English Assembly</p>
            </div>
            <Button variant="link" onClick={handleLogout}>Sign Out</Button>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6 bg-background overflow-auto">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
