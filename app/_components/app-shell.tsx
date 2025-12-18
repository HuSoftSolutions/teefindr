"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Building2Icon, ChevronsUpDownIcon, LogOutIcon, UserIcon } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { setActiveBusinessAction } from "@/app/actions/management";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type NavItem = {
  label: string;
  href: string;
  icon: React.ReactNode;
};

type BusinessOption = {
  id: string;
  name: string;
  subtitle?: string | null;
  logoUrl?: string | null;
  logoBg?: "LIGHT" | "DARK" | null;
};

type UserSummary = {
  fullName: string | null;
  email: string | null;
  primaryRole: string | null;
};

type AppShellProps = {
  navItems: NavItem[];
  user: UserSummary;
  businesses?: BusinessOption[];
  activeBusinessId?: string | null;
  children: React.ReactNode;
};

export function AppShell({ navItems, user, businesses, activeBusinessId, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const availableBusinesses = businesses ?? [];
  const activeBusiness = availableBusinesses.find((b) => b.id === activeBusinessId) ?? availableBusinesses[0] ?? null;
  const bgClassFor = (bg: BusinessOption["logoBg"]) => (bg === "DARK" ? "bg-neutral-900" : "bg-white");

  return (
    <SidebarProvider defaultOpen>
      <Sidebar collapsible="icon" variant="inset">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              {activeBusiness ? (
                <DropdownMenu>
                <DropdownMenuTrigger asChild disabled={availableBusinesses.length <= 1}>
                  <SidebarMenuButton
                    size="lg"
                    className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground disabled:opacity-100 group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:p-0!"
                  >
                    <div
                      className={[
                        "flex aspect-square size-9 shrink-0 items-center justify-center overflow-hidden rounded-md p-1",
                        "group-data-[collapsible=icon]:size-9",
                        activeBusiness.logoUrl
                          ? bgClassFor(activeBusiness.logoBg ?? "LIGHT")
                          : "bg-sidebar-primary text-sidebar-primary-foreground",
                      ].join(" ")}
                    >
                      {activeBusiness.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={activeBusiness.logoUrl} alt="" className="h-full w-full object-contain" />
                      ) : (
                        <Building2Icon className="size-4" />
                      )}
                    </div>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">{activeBusiness.name}</span>
                      <span className="truncate text-xs text-sidebar-foreground/70">
                        {activeBusiness.subtitle || user.primaryRole || "Business"}
                        </span>
                      </div>
                      {availableBusinesses.length > 1 ? <ChevronsUpDownIcon className="ml-auto size-4" /> : null}
                    </SidebarMenuButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className="w-[--radix-popper-anchor-width] min-w-56"
                    align="start"
                    side="bottom"
                    sideOffset={6}
                  >
                    <DropdownMenuLabel>Businesses</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {availableBusinesses.map((b) => (
                      <DropdownMenuItem
                        key={b.id}
                        onSelect={async () => {
                          const formData = new FormData();
                          formData.set("businessId", b.id);
                          await setActiveBusinessAction(formData);
                          const next = new URLSearchParams(searchParams.toString());
                          next.set("businessId", b.id);
                          router.push(`${pathname}?${next.toString()}`);
                          router.refresh();
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className={[
                              "flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border p-1",
                              b.logoUrl ? bgClassFor(b.logoBg ?? "LIGHT") : "bg-background",
                            ].join(" ")}
                          >
                            {b.logoUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={b.logoUrl} alt="" className="h-full w-full object-contain" />
                            ) : (
                              <Building2Icon className="size-4 text-muted-foreground" />
                            )}
                          </div>
                        <span className="truncate">{b.name}</span>
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <SidebarMenuButton asChild tooltip="Home" size="lg">
                  <Link href="/" className="flex items-center gap-2">
                    <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground font-semibold">
                      ~
                    </div>
                    <span className="truncate font-semibold">TeeFindr</span>
                  </Link>
                </SidebarMenuButton>
              )}
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Platform</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {navItems.map((item) => {
                  const active = pathname.startsWith(item.href);
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton asChild isActive={active} tooltip={item.label}>
                        <Link href={item.href}>
                          {item.icon}
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground">
                    <div className="flex aspect-square size-8 items-center justify-center rounded-full bg-sidebar-accent text-sidebar-accent-foreground text-xs font-semibold">
                      {user.fullName?.[0]?.toUpperCase() ?? user.email?.[0]?.toUpperCase() ?? "U"}
                    </div>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">{user.fullName || user.email || "Signed in"}</span>
                      <span className="truncate text-xs text-sidebar-foreground/70">{user.primaryRole || "Account"}</span>
                    </div>
                    <ChevronsUpDownIcon className="ml-auto size-4" />
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  className="w-[--radix-popper-anchor-width] min-w-56"
                  side="top"
                  align="start"
                  sideOffset={6}
                >
                  <DropdownMenuLabel>Account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {user.primaryRole === "SUPERADMIN" ? (
                    <>
                      <DropdownMenuItem asChild>
                        <Link href="/admin/businesses" className="flex items-center gap-2">
                          <Building2Icon className="size-4" />
                          <span>Superadmin</span>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  ) : null}
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="flex items-center gap-2">
                      <UserIcon className="size-4" />
                      <span>Profile</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <form action={signOutAction} className="w-full">
                      <button type="submit" className="flex w-full items-center gap-2">
                        <LogOutIcon className="size-4" />
                        <span>Sign out</span>
                      </button>
                    </form>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset>
        <header className="flex h-14 items-center gap-2 border-b border-border bg-background px-4 md:px-6">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="h-4" />
          <p className="text-sm font-medium text-foreground">{user.primaryRole || "Account"}</p>
        </header>
        <div className="flex-1 px-4 py-6 md:px-8 md:py-10">
          <div className="min-h-[calc(100vh-6rem)] rounded-xl border border-border bg-card p-4 shadow-sm">
            {children}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
