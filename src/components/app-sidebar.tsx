import * as React from "react"
import {
  AudioWaveform,
  Bookmark,
  Command,
  GalleryVerticalEnd,
  Settings2,
  KeyRound,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { TeamSwitcher } from "@/components/team-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar"

// This is sample data.
const data = {
  teams: [
    {
      name: "Acme Inc",
      logo: GalleryVerticalEnd,
      plan: "Enterprise",
    },
    {
      name: "Acme Corp.",
      logo: AudioWaveform,
      plan: "Startup",
    },
    {
      name: "Evil Corp.",
      logo: Command,
      plan: "Free",
    },
  ],
  navMain: [
    {
      title: "Bookmarks",
      url: "/bookmarks",
      icon: Bookmark,
      isActive: true,
    },
    {
      title: "Cloudflare",
      url: "/cloudflare",
      icon: GalleryVerticalEnd,
    },
    {
      title: "Music Player",
      url: "/music-player",
      icon: AudioWaveform,
    },
    {
      title: "API Key 检测",
      url: "/api-key-checker",
      icon: KeyRound,
    },
    {
      title: "Settings",
      url: "/settings",
      icon: Settings2,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={data.teams} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}
