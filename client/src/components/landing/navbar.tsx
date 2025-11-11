"use client";
import Link from "next/link";
import { SleekButton } from "../sleek-button";
import { MaxWidthWrapper } from "./max-width-wrapper";
import Image from "next/image";
import { NAVBAR_LINKS } from "@/constant";
import { usePathname, useRouter } from "next/navigation";
import { cn, getSession } from "@/lib/utils";
import { userStore } from "@/zustand/user.store";
import { useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { axiosInstance } from "@/lib/axios-instance";
import { AxiosError } from "axios";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { UserButton } from "../user-button";

export const Navbar = () => {
  const pathname = usePathname();
  const { setUser, user } = userStore();
  const { isSuccess, data } = getSession();
  useEffect(() => {
    if (isSuccess && data) {
      setUser(data);
    }
  }, [isSuccess, data]);

  return (
    <MaxWidthWrapper>
      <div className="relative flex flex-col w-full">
        <nav className="w-full flex items-center justify-between py-4">
          <Link href="/">
            <Image
              src="/logo.svg"
              alt="Logo"
              width={40}
              height={40}
              className="object-contain"
            />
          </Link>
          <div className="flex items-center gap-4 justify-center">
            {NAVBAR_LINKS.map((item) => {
              const isActive = item.href === pathname;
              const isDashboard = item.label === "Dashboard";
              if (isDashboard && user) {
                return (
                  <Link
                    key={item.id}
                    href={
                      user.role === "admin" ? item.href : `${item.href}/member`
                    }
                    className={cn(
                      "text-sm text-neutral-700",
                      isActive ? "text-neutral-900" : "text-neutral-700"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              }
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={cn(
                    "text-sm text-neutral-700",
                    isActive ? "text-neutral-900" : "text-neutral-700"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <UserButton />
        </nav>
        <div className="w-full h-[1px] bg-radial from-neutral-200 to-white" />
      </div>
    </MaxWidthWrapper>
  );
};
